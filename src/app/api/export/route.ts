import { NextRequest, NextResponse } from "next/server";
import { chromium, type Browser, type Page } from "playwright";

// 服务端导出：用 Playwright 无头 Chromium 真实渲染卡片并截图，质量最高
// POST /api/export?name=<文件名>&scale=<1|2|3>  body: MerchantData JSON
// 返回 image/png（880×1320 @scale=2）

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// 复用浏览器实例，避免每次请求都启动 Chromium（首次启动约 1-2s）
let browserPromise: Promise<Browser> | null = null;
// 空闲自动关闭：避免单例 Browser 长期驻留导致的内存泄漏
const BROWSER_IDLE_MS = 5 * 60 * 1000; // 5 分钟无请求则关闭
let idleTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleBrowserIdleClose(browser: Browser) {
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = setTimeout(async () => {
    idleTimer = null;
    if (browserPromise && browser.isConnected()) {
      console.log("[/api/export] 浏览器空闲超时，关闭实例以释放资源");
      await browser.close().catch(() => {});
    }
    browserPromise = null;
  }, BROWSER_IDLE_MS);
}

function getBrowser(): Promise<Browser> {
  if (!browserPromise) {
    // 优先使用 Browserless 远端浏览器（Vercel serverless 无法起本地 Chromium）
    // 连接远端真实 Chromium，截图质量与本地一致。未配置 token 时回退到本地 launch。
    const token = process.env.BROWSERLESS_TOKEN;
    if (token) {
      console.log("[/api/export] 使用 Browserless 远端浏览器");
      browserPromise = chromium.connectOverCDP(
        `wss://chrome.browserless.io?token=${token}`
      );
      // Browserless 是远端服务，不需要本地空闲关闭
      browserPromise.then((b) => {
        b.on("disconnected", () => { browserPromise = null; });
      });
      browserPromise.catch(() => { browserPromise = null; });
    } else {
      console.log("[/api/export] 使用本地 Chromium");
      browserPromise = chromium.launch({
        headless: true,
        args: [
          "--no-sandbox",
          "--disable-dev-shm-usage",
          "--force-color-profile=srgb",
          "--font-render-hinting=none",
        ],
      });
      // 浏览器进程意外退出时允许下次重建
      browserPromise.then((b) => {
        scheduleBrowserIdleClose(b);
        b.on("disconnected", () => {
          browserPromise = null;
        });
      });
      browserPromise.catch(() => {
        browserPromise = null;
      });
    }
  }
  // 每次调用都顺延空闲计时器（仅本地浏览器需要）
  if (!process.env.BROWSERLESS_TOKEN) {
    browserPromise.then((b) => {
      if (b.isConnected()) scheduleBrowserIdleClose(b);
    });
  }
  return browserPromise;
}

/**
 * 生成 Playwright 访问渲染页的 Base URL。
 * 安全策略：
 *  1. 优先使用显式配置的 EXPORT_BASE_URL（部署方白名单，可信）；
 *  2. 其次允许本服务可信域名/本机回环地址（Host 头白名单）；
 *  3. 其余一律回退到本机回环地址，避免被恶意 Host 头用来探测内网（SSRF）。
 */
const ALLOWED_EXPORT_HOSTS = [
  /^localhost(?::\d+)?$/i,
  /^127\.0\.0\.1(?::\d+)?$/,
  /^[a-z0-9.-]+\.cnb\.cool(?::\d+)?$/i,
  /^[a-z0-9.-]+\.vercel\.app(?::\d+)?$/i,
];

function isAllowedHost(host: string): boolean {
  return ALLOWED_EXPORT_HOSTS.some((re) => re.test(host));
}

function getBaseUrl(req: NextRequest): string {
  if (process.env.EXPORT_BASE_URL) {
    // 校验显式配置必须是 http(s) 地址，避免被写成 file:// 等危险协议
    try {
      const u = new URL(process.env.EXPORT_BASE_URL);
      if (u.protocol === "http:" || u.protocol === "https:") {
        return u.origin;
      }
    } catch {
      /* fallthrough */
    }
    console.warn(
      "[/api/export] EXPORT_BASE_URL 配置无效，回退到本机回环地址:",
      process.env.EXPORT_BASE_URL
    );
  }
  // Vercel 自动注入的部署 URL（Browserless 远端浏览器需要公网可达地址）
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  const port = process.env.PORT || 3000;
  const host = req.headers.get("host") || "";
  if (host && isAllowedHost(host)) {
    return `http://${host}`;
  }
  return `http://127.0.0.1:${port}`;
}

export async function POST(req: NextRequest) {
  let page: Page | null = null;
  try {
    const data = await req.json();
    if (!data || !Array.isArray(data.resources)) {
      return NextResponse.json({ error: "无效的卡片数据" }, { status: 400 });
    }

    const scaleParam = Number(req.nextUrl.searchParams.get("scale") || "2");
    const scale = [1, 2, 3].includes(scaleParam) ? scaleParam : 2;

    const browser = await getBrowser();
    page = await browser.newPage({
      viewport: { width: 440, height: 660 },
      deviceScaleFactor: scale,
    });

    const base = getBaseUrl(req);
    await page.goto(`${base}/export/render`, {
      waitUntil: "load",
      timeout: 60_000, // dev 模式首次编译较慢
    });
    await page.waitForSelector(".merchant-card", { timeout: 60_000 });

    // 注入用户数据：等待注入接口就绪后调用，并校验注入结果，避免竞态导致导出默认卡片
    await page.waitForFunction(
      () => typeof window.__setCardData === "function",
      null,
      { timeout: 15_000 }
    );
    await page.evaluate((d) => window.__setCardData!(d), data);
    await page.waitForFunction(() => window.__CARD_READY === true, null, {
      timeout: 15_000,
    });
    // 二次校验：注入后页面确实收到了数据（防止静默失败仍导出默认卡片）
    const injected = await page.evaluate(() => window.__CARD_DATA_SNAPSHOT);
    if (injected && injected !== JSON.stringify(data)) {
      throw new Error("数据注入校验不一致，已中止导出以避免输出错误卡片");
    }

    const card = page.locator(".merchant-card");
    const buffer = await card.screenshot({ type: "png" });

    // 文件名（RFC 5987 编码支持中文）
    const rawName =
      req.nextUrl.searchParams.get("name") ||
      `远行商人_${(data.dateLabel || "").replace(/[\\/:*?"<>|]/g, "_").slice(0, 40)}`;
    const filename = rawName.endsWith(".png") ? rawName : `${rawName}.png`;
    const encoded = encodeURIComponent(filename);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `attachment; filename="merchant.png"; filename*=UTF-8''${encoded}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e: any) {
    console.error("[/api/export] 服务端导出失败:", e);
    return NextResponse.json(
      { error: `服务端导出失败：${e?.message || "未知错误"}` },
      { status: 500 }
    );
  } finally {
    if (page) await page.close().catch(() => {});
  }
}
