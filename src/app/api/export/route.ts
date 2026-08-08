import { NextRequest, NextResponse } from "next/server";
import { chromium, type Browser } from "playwright";

// 服务端导出：用 Playwright 无头 Chromium 真实渲染卡片并截图，质量最高
// POST /api/export?name=<文件名>&scale=<1|2|3>  body: MerchantData JSON
// 返回 image/png（880×1320 @scale=2）

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// 复用浏览器实例，避免每次请求都启动 Chromium（首次启动约 1-2s）
let browserPromise: Promise<Browser> | null = null;

function getBrowser(): Promise<Browser> {
  if (!browserPromise) {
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
    browserPromise.then((b) =>
      b.on("disconnected", () => {
        browserPromise = null;
      })
    );
    browserPromise.catch(() => {
      browserPromise = null;
    });
  }
  return browserPromise;
}

function getBaseUrl(req: NextRequest): string {
  if (process.env.EXPORT_BASE_URL) return process.env.EXPORT_BASE_URL;
  const host = req.headers.get("host") || `127.0.0.1:${process.env.PORT || 3000}`;
  return `http://${host}`;
}

export async function POST(req: NextRequest) {
  let page = null;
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

    // 注入用户数据并等待渲染完成
    await page.evaluate((d) => window.__setCardData?.(d), data);
    await page.waitForFunction(() => window.__CARD_READY === true, null, {
      timeout: 15_000,
    });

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
