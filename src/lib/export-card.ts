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

import { toSvg } from "html-to-image";

export type ExportCardOptions = {
  pixelRatio?: number; // 导出倍率，默认 2（440×660 → 880×1320）
  maxRetry?: number; // 生成 PNG Blob 失败时的重试次数
};

// 冻结动画/过渡：让所有元素回到无动画的静态帧（与导出渲染页一致，画面确定）
const ANIM_FREEZE_SELECTOR =
  "*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }";

function wait(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms));
}

// 统计卡片的非透明像素面积比例（排除纯透明边框后的内容占比）
function computeOpaqueRatio(
  data: Uint8ClampedArray,
  width: number,
  height: number
): number {
  let opaque = 0;
  // 采样 64×64 个点，避免大图全量遍历过慢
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

/**
 * 以离屏 iframe + html-to-image 的方式导出卡片 PNG Blob。
 * 导出的像素尺寸 = 卡片实际像素尺寸(440×660) × pixelRatio。
 */
export async function exportCardAsBlob(options: ExportCardOptions = {}): Promise<Blob> {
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

    // 克隆页面上的卡片节点（连带伪元素内容）
    const source = document.querySelector<HTMLElement>(".merchant-card");
    if (!source) throw new Error("未找到卡片元素");
    const clone = source.cloneNode(true) as HTMLElement;
    clone.style.cssText = "position:absolute;top:0;left:0;margin:0;";
    host.appendChild(clone);

    // 冻结动画/过渡：让所有元素回到无动画的静态帧，保证快照画面确定
    const freezeStyle = d.createElement("style");
    freezeStyle.textContent = ANIM_FREEZE_SELECTOR;
    d.head.appendChild(freezeStyle);
    await wait(30);

    // 等待卡片内图片加载完成
    const imgs = Array.from(d.querySelectorAll<HTMLImageElement>(".merchant-card img"));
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

    // 统计离屏 iframe 中卡片的真实像素尺寸（440×660）
    const cardEl = d.querySelector<HTMLElement>(".merchant-card");
    if (!cardEl) throw new Error("卡片元素不存在");
    const width = cardEl.offsetWidth;
    const height = cardEl.offsetHeight;

    // 序列化 SVG（含内嵌图片），由浏览器原生栅格化
    const svg = await toSvg(clone, {
      width,
      height,
      pixelRatio: 1,
      skipFonts: true, // 字体由 iframe 原生渲染，无需内嵌
      cacheBust: false,
      fetchRequestInit: { credentials: "omit" },
      onImageErrorHandler: (img) => {
        // 图片加载失败时使用透明占位，避免整张导出失败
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

    // 绘制透明底 + 卡片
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
        if (!blob) throw new Error("生成 PNG 失败");
        return blob;
      } catch (e) {
        lastError = e;
        await wait(50);
      }
    }
    throw lastError ?? new Error("导出失败");
  } finally {
    document.body.removeChild(frame);
  }
}
