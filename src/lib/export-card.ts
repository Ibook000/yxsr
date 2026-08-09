// 纯前端高保真卡片导出工具
//
// 思路：把 DOM 的「序列化 SVG → 栅格化」放到离屏 iframe 中执行，
// 从而让 html-to-image 在快照时读取到的是「动画已冻结」的确定性快照，
// 同时避免在页面真实 DOM 上临时改样式造成的闪烁。
//
// 相比 html2canvas 的改进：
//  1. 先冻结所有动画/过渡（animation: none），再对「动画已冻结」的快照截图，保证导出画面确定；
//  2. SVG 路径序列化，四角花纹/背景渐变/内阴影/发光等以矢量方式呈现，不依赖 Canvas 重绘算法；
//  3. 字体由 iframe 内浏览器原生渲染（复用页面系统 CJK 字体），不重算排版、不回退系统字体，与预览所见一致；
//  4. 在离屏 iframe 中执行，不触碰页面真实 DOM，导出过程对用户无感。
//
// 多卡拆分：资源过多溢出时，自动拆成多张 PNG 下载。
//   检测溢出 → 二分/顺序确定每张能装几条 → 裁剪 DOM 克隆出多份 → 分别截图

import { toSvg } from "html-to-image";

export type ExportCardOptions = {
  pixelRatio?: number; // 导出倍率，默认 2（440×660 → 880×1320）
  maxRetry?: number; // 生成 PNG Blob 失败时的重试次数
};

// 冻结动画/过渡：让所有元素回到无动画的静态帧（与导出渲染页一致，画面确定）
const ANIM_FREEZE_SELECTOR =
  "*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }";

async function wait(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms));
}

// 统计卡片的非透明像素面积比例（排除纯透明边框后的内容占比）
function computeOpaqueRatio(
  data: Uint8ClampedArray,
  width: number,
  height: number
): number {
  let opaque = 0;
  const stepX = Math.max(1, Math.floor(width / 64));
  const stepY = Math.max(1, Math.floor(height / 64));
  for (let y = 0; y < height; y += stepY) {
    for (let x = 0; x < width; x += stepX) {
      const idx = (y * width + x) * 4;
      if (data[idx + 3] > 24) opaque++;
    }
  }
  const sampled = Math.ceil(height / stepY) * Math.ceil(width / stepX);
  return sampled > 0 ? opaque / sampled : 0;
}

/** 在 iframe 中测量卡片内容是否溢出（资源列表超出面板可见区） */
function checkOverflow(cardEl: HTMLElement): boolean {
  const list = cardEl.querySelector<HTMLElement>(".mc-res-list");
  const panel = cardEl.querySelector<HTMLElement>(".mc-panel");
  if (!list || !panel) return false;
  // 测量资源列表是否超出父面板的可见区域
  const listRect = list.getBoundingClientRect();
  const panelRect = panel.getBoundingClientRect();
  // 若列表底部超出了面板底部，说明有资源被裁剪
  return listRect.bottom > panelRect.bottom + 1; // +1px 浮点容差
}

/** 在 iframe 中通过移除末尾 item 探测一张卡片能容纳的最大资源条数 */
function findMaxItems(cardEl: HTMLElement): number {
  const list = cardEl.querySelector<HTMLElement>(".mc-res-list");
  if (!list) return 0;
  const items = Array.from(list.querySelectorAll<HTMLElement>(".mc-res-item"));
  if (items.length === 0) return 0;
  if (!checkOverflow(cardEl)) return items.length;

  // 从末尾逐一移除，直到卡片不溢出（至少保留 1 条）
  for (let i = items.length - 1; i >= 1; i--) {
    items[i].remove();
    if (!checkOverflow(cardEl)) return i;
  }
  return 1;
}

/** 在卡片克隆 DOM 上：删除资源项，仅保留 [start, end) 区间 */
function sliceCardItems(cardEl: HTMLElement, start: number, end: number): void {
  const list = cardEl.querySelector<HTMLElement>(".mc-res-list");
  if (!list) return;
  Array.from(list.querySelectorAll<HTMLElement>(".mc-res-item")).forEach(
    (item, i) => {
      if (i < start || i >= end) item.remove();
    }
  );
}

/** 注入「续」徽标——在面板标题后追加标记 */
function injectContinuationBadge(cardEl: HTMLElement): void {
  const panelTitle = cardEl.querySelector<HTMLElement>(".mc-panel-title");
  if (!panelTitle) return;
  const badge = document.createElement("span");
  badge.textContent = "· 续";
  badge.style.cssText =
    "font-size:13px;font-weight:700;color:#a8842f;margin-left:4px;letter-spacing:1px;";
  panelTitle.appendChild(badge);
}

/** 等待元素内所有图片加载完成 */
async function waitForImages(root: ParentNode): Promise<void> {
  const imgs = Array.from(root.querySelectorAll<HTMLImageElement>("img"));
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete && img.naturalWidth > 0) return resolve();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          setTimeout(resolve, 3000);
        })
    )
  );
}

/** 将 iframe 中的单个卡片元素截图为一个 PNG Blob */
async function renderCardToBlob(
  d: Document,
  cardEl: HTMLElement,
  pixelRatio: number,
  maxRetry: number
): Promise<Blob> {
  const width = cardEl.offsetWidth;
  const height = cardEl.offsetHeight;

  const svg = await toSvg(cardEl, {
    width,
    height,
    pixelRatio: 1,
    skipFonts: true,
    cacheBust: false,
    fetchRequestInit: { credentials: "omit" },
    onImageErrorHandler: (img) => {
      const { src, alt } = img as unknown as { src?: string; alt?: string };
      console.warn("[export-card] 图片加载失败，已跳过:", alt || src);
    },
  });

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("SVG 栅格化失败"));
    img.src = svg;
  });

  const canvas = document.createElement("canvas");
  canvas.width = width * pixelRatio;
  canvas.height = height * pixelRatio;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("无法创建 Canvas 上下文");

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(pixelRatio, pixelRatio);
  ctx.drawImage(image, 0, 0);

  // 截图像素校验：排除纯透明（导出前页面缩放为 0 等极端情况）
  const snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const opaqueRatio = computeOpaqueRatio(
    snapshot.data,
    canvas.width,
    canvas.height
  );
  if (opaqueRatio < 0.5) {
    throw new Error(
      `截图像素校验未通过（不透明区域占比 ${(opaqueRatio * 100).toFixed(1)}%），疑似导出空白`
    );
  }

  // 生成 PNG Blob，失败重试
  let lastError: unknown;
  for (let i = 0; i < maxRetry; i++) {
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png")
      );
      if (blob) return blob;
    } catch (e) {
      lastError = e;
      await wait(50);
    }
  }
  throw lastError ?? new Error("导出失败");
}

/**
 * 以离屏 iframe + html-to-image 的方式导出卡片 PNG Blob 数组。
 * 资源过多溢出时，自动拆分为多张（每张 440×660 完整卡片），非首页标记「续」。
 * 不溢出时返回单张 Blob 数组（行为与旧版一致）。
 */
export async function exportCardAsBlobs(options: ExportCardOptions = {}): Promise<Blob[]> {
  const pixelRatio = options.pixelRatio ?? 2;
  const maxRetry = options.maxRetry ?? 3;
  const frame = document.createElement("iframe");
  frame.style.cssText =
    "position:fixed;top:0;left:0;width:440px;height:660px;border:0;opacity:0;pointer-events:none;z-index:-1;";
  document.body.appendChild(frame);

  try {
    const d = frame.contentDocument!;
    // 引入全量页面样式（Tailwind + 卡片样式），iframe 内与页面渲染一致
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        const href = (sheet as CSSStyleSheet).href;
        if (href) {
          const link = d.createElement("link");
          link.rel = "stylesheet";
          link.href = href;
          d.head.appendChild(link);
        } else if (sheet.ownerNode) {
          d.head.appendChild(d.importNode(sheet.ownerNode, true));
        }
      } catch {
        /* 跨域样式表忽略 */
      }
    }

    const host = d.createElement("div");
    host.style.cssText = "position:absolute;top:0;left:0;width:440px;height:660px;margin:0;padding:0;";
    d.body.appendChild(host);

    // 克隆页面上的完整卡片节点（作为切片的原始模板）
    const source = document.querySelector<HTMLElement>(".merchant-card");
    if (!source) throw new Error("未找到卡片元素");

    // 冻结动画
    const freezeStyle = d.createElement("style");
    freezeStyle.textContent = ANIM_FREEZE_SELECTOR;
    d.head.appendChild(freezeStyle);

    // 先克隆一份全量卡片做测量，判断是否溢出
    const measureCard = source.cloneNode(true) as HTMLElement;
    measureCard.style.cssText = "position:absolute;top:0;left:0;margin:0;";
    host.appendChild(measureCard);
    await waitForImages(measureCard);
    await wait(30);

    const totalItems = measureCard.querySelectorAll(".mc-res-item").length;
    const overflow = totalItems > 0 && checkOverflow(measureCard);

    // 不溢出：直接对全量卡片截图
    if (!overflow) {
      return [await renderCardToBlob(d, measureCard, pixelRatio, maxRetry)];
    }

    // 溢出：依次切片导出
    host.removeChild(measureCard);
    const blobs: Blob[] = [];
    let sliceStart = 0;
    let sliceIndex = 0;

    while (sliceStart < totalItems) {
      // 每次从原始模板新建克隆，裁剪出 [sliceStart, end)
      const card = source.cloneNode(true) as HTMLElement;
      card.style.cssText = "position:absolute;top:0;left:0;margin:0;";
      host.appendChild(card);

      // 先裁剪到从 sliceStart 开始的剩余
      sliceCardItems(card, sliceStart, totalItems);
      await waitForImages(card);
      await wait(20);

      // 探测本张能容纳多少
      const fitCount = findMaxItems(card);
      const sliceEnd = sliceStart + Math.max(fitCount, 1);

      // 重新裁剪到精确区间
      sliceCardItems(card, sliceStart, sliceEnd);

      // 续页加「续」徽标
      if (sliceIndex > 0) {
        injectContinuationBadge(card);
      }

      await waitForImages(card);
      blobs.push(await renderCardToBlob(d, card, pixelRatio, maxRetry));

      host.removeChild(card);
      sliceStart = sliceEnd;
      sliceIndex++;
    }

    return blobs;
  } finally {
    document.body.removeChild(frame);
  }
}