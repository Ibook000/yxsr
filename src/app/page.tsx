"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import html2canvas from "html2canvas-pro";
import { toast } from "sonner";
import { MerchantCard } from "@/components/merchant/merchant-card";
import { EditorPanel } from "@/components/merchant/editor-panel";
import {
  DEFAULT_DATA,
  buildStars,
  buildDust,
  buildOrbs,
  saveData,
  loadData,
  saveScale,
  loadScale,
  clearData,
  type MerchantData,
  type ScaleOption,
} from "@/lib/merchant-data";
import { Button } from "@/components/ui/button";
import {
  Download,
  RotateCcw,
  ImageDown,
  Sparkles,
  Wand2,
  RefreshCw,
} from "lucide-react";

// 等待容器内所有 img 加载完成，确保 html2canvas 截图时图片已就绪
function waitForImages(root: HTMLElement): Promise<void> {
  const imgs = Array.from(root.querySelectorAll("img"));
  if (imgs.length === 0) return Promise.resolve();
  return Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete && img.naturalWidth > 0) return resolve();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          // 兜底超时 3s
          setTimeout(resolve, 3000);
        })
    )
  ).then(() => undefined);
}

export default function Home() {
  // 初始值始终用 DEFAULT_DATA（保证 SSR 与客户端首次渲染一致，避免 hydration mismatch）
  const [data, setData] = useState<MerchantData>(DEFAULT_DATA);
  const [scale, setScale] = useState<ScaleOption>("1");
  const [exporting, setExporting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const stars = useMemo(() => buildStars(48), []);
  const dust = useMemo(() => buildDust(20), []);
  const orbs = useMemo(() => buildOrbs(6), []);

  // 客户端挂载后：从 localStorage 读取已保存的配置覆盖默认值
  useEffect(() => {
    const savedData = loadData();
    if (savedData) setData(savedData);
    setScale(loadScale());
    setHydrated(true);
  }, []);

  // 自动持久化（防抖）——仅在 hydration 完成后才保存，避免用默认值覆盖存档
  useEffect(() => {
    if (!hydrated) return;
    const t = setTimeout(() => {
      saveData(data);
      setSaved(true);
    }, 500);
    return () => clearTimeout(t);
  }, [data, hydrated]);

  // 持久化缩放——仅在 hydration 完成后才保存
  useEffect(() => {
    if (!hydrated) return;
    saveScale(scale);
  }, [scale, hydrated]);

  // saved 标记 1.5s 后淡出
  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 1500);
    return () => clearTimeout(t);
  }, [saved, data]);

  const handleChange = useCallback((next: MerchantData) => {
    setData(next);
  }, []);

  const handleScaleChange = useCallback((s: ScaleOption) => {
    setScale(s);
  }, []);

  // 从罗科工具箱同步在线商品数据
  const handleSyncOnline = async () => {
    if (syncing) return;
    setSyncing(true);
    const tid = toast.loading("正在从罗科工具箱拉取最新商品…");
    try {
      const res = await fetch("/api/merchant", { cache: "no-store" });
      if (!res.ok) throw new Error(`接口返回 ${res.status}`);
      const json = await res.json();
      if (json.error) throw new Error(json.error);
      if (!json.generated) throw new Error("数据格式异常");

      // 合并：保留用户自定义的 brand/title/dateLabel 等字段，仅用在线资源列表覆盖
      setData((prev) => ({
        ...prev,
        resources: json.generated.resources,
      }));
      toast.success(
        `已同步 ${json.generated.resources.length} 件商品`,
        { id: tid }
      );
    } catch (e: any) {
      console.error(e);
      toast.error(`同步失败：${e.message || "未知错误"}`, { id: tid });
    } finally {
      setSyncing(false);
    }
  };

  // 挂载后自动同步一次在线数据（如果用户没有自定义配置）
  useEffect(() => {
    if (!hydrated) return;
    const hadSaved = localStorage.getItem("luoke-merchant-data-v1");
    // 没有本地存档时自动拉取一次在线数据
    if (!hadSaved) {
      handleSyncOnline();
    }
    // handleSyncOnline 依赖 syncing/data 等，仅作初始化用，不放入依赖
  }, [hydrated]);

  // 服务端导出：POST 数据给 /api/export，由 Playwright 无头浏览器渲染截图
  const exportViaServer = async (): Promise<Blob> => {
    const res = await fetch("/api/export?scale=2", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => null);
      throw new Error(json?.error || `服务端返回 ${res.status}`);
    }
    return res.blob();
  };

  // 前端导出（兜底）：html2canvas-pro 截图
  const exportViaClient = async (): Promise<Blob> => {
    if (!cardRef.current) throw new Error("卡片未就绪");
    await waitForImages(cardRef.current);
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    const canvas = await html2canvas(cardRef.current, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: null,
      logging: false,
      width: 440,
      height: 660,
      windowWidth: 440,
      windowHeight: 660,
    });
    return new Promise((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("生成图片失败"))),
        "image/png"
      )
    );
  };

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    const tid = toast.loading("正在施法生成图片…");
    try {
      let blob: Blob;
      try {
        // 优先服务端导出（真实浏览器渲染，质量最高）
        blob = await exportViaServer();
      } catch (serverErr) {
        console.warn("服务端导出不可用，回退到前端导出:", serverErr);
        toast.loading("服务端导出不可用，使用前端导出…", { id: tid });
        blob = await exportViaClient();
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const safeName = data.dateLabel.replace(/[\\/:*?"<>|]/g, "_").slice(0, 40) || "远行商人";
      link.download = `远行商人_${safeName}.png`;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success("导出成功！图片已保存到下载文件夹", { id: tid });
    } catch (e) {
      console.error(e);
      toast.error("导出失败，请重试", { id: tid });
    } finally {
      setExporting(false);
    }
  };

  const handleReset = () => {
    setData(DEFAULT_DATA);
    clearData();
    toast.info("已重置为默认资源并清除本地存档");
  };

  const handleCopy = async () => {
    if (exporting) return;
    setExporting(true);
    const tid = toast.loading("正在复制到剪贴板…");
    try {
      let blob: Blob;
      try {
        blob = await exportViaServer();
      } catch (serverErr) {
        console.warn("服务端导出不可用，回退到前端导出:", serverErr);
        blob = await exportViaClient();
      }
      try {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);
        toast.success("已复制到剪贴板，可直接粘贴到社区", { id: tid });
      } catch {
        toast.error("浏览器不支持复制图片，请使用下载按钮", { id: tid });
      }
    } catch (e) {
      console.error(e);
      toast.error("复制失败，请重试", { id: tid });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="mc-app-bg min-h-screen flex flex-col">
      {/* 顶部头部 */}
      <header className="border-b border-[#d8c79a]/60 bg-[#fdf8ec]/70 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 md:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#d4af37] to-[#8b6914] grid place-items-center shadow-md border border-[#6b5219]">
              <Wand2 className="w-5 h-5 text-[#fdf8ec]" />
            </div>
            <div>
              <h1 className="text-lg md:text-xl font-black text-[#3a2a1a] tracking-wide leading-tight">
                远行商人 · 今日资源生成器
              </h1>
              <p className="text-[11px] md:text-xs text-[#8b6914] tracking-wider">
                洛克王国复古魔法风 · 自定义日期资源 · 一键导出分享
              </p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <span className="mc-save-badge">
              <span className="w-1.5 h-1.5 rounded-full bg-[#6b8e23]" />
              配置自动保存
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSyncOnline}
              disabled={syncing}
              className="border-[#d4af37] text-[#6b3f12] hover:bg-[#fbe9a8] bg-gradient-to-b from-[#fdf8ec] to-[#fbe9a8] font-bold"
              title="从罗科工具箱拉取最新商品数据"
            >
              {syncing ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-[#6b3f12] border-t-transparent rounded-full animate-spin mr-1" />
                  同步中…
                </>
              ) : (
                <>
                  <RefreshCw className="w-3.5 h-3.5 mr-1" />
                  同步在线商品
                </>
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="border-[#d8c79a] text-[#6b3f12] hover:bg-[#fbe9a8] bg-white/60"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" /> 重置
            </Button>
          </div>
        </div>
      </header>

      {/* 主体：CSS Grid 双栏 */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 md:px-8 py-6 md:py-10">
        <div
          className="grid gap-6 lg:gap-8"
          style={{
            gridTemplateColumns: "minmax(0, 1fr)",
          }}
        >
          {/* 编辑器列 */}
          <div className="lg:order-1 order-2">
            <EditorPanel
              data={data}
              onChange={handleChange}
              scale={scale}
              onScaleChange={handleScaleChange}
              saved={saved}
            />
          </div>

          {/* 预览列 */}
          <div className="lg:order-2 order-1 lg:sticky lg:top-6 lg:self-start">
            <div className="grid gap-4 justify-items-center">
              <div className="flex items-center justify-between gap-2 text-[#6b3f12] w-full max-w-md">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  <span className="text-sm font-bold tracking-wider">实时预览</span>
                  <span className="text-xs text-[#a8842f]">· 所见即所得</span>
                </div>
                {/* 移动端同步按钮 */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSyncOnline}
                  disabled={syncing}
                  className="sm:hidden h-7 text-xs border-[#d4af37] text-[#6b3f12] bg-[#fbe9a8]"
                >
                  {syncing ? "…" : <RefreshCw className="w-3 h-3" />}
                </Button>
              </div>

              {/* 卡片预览容器（响应式缩放 + 用户缩放） */}
              <div
                className="origin-top mc-scale-wrapper"
                style={{
                  transform: `scale(calc(var(--card-scale, 1) * ${scale}))`,
                  transformOrigin: "top center",
                }}
              >
                <div ref={cardRef} style={{ display: "inline-block" }}>
                  <MerchantCard data={data} stars={stars} dust={dust} orbs={orbs} />
                </div>
              </div>

              {/* 操作按钮 */}
              <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-md">
                <Button
                  onClick={handleExport}
                  disabled={exporting}
                  className="flex-1 min-w-[140px] bg-gradient-to-b from-[#f4d676] to-[#d4af37] text-[#3a2a1a] border border-[#6b5219] hover:from-[#fbe9a8] hover:to-[#d4af37] shadow-md font-bold tracking-wider"
                >
                  {exporting ? (
                    <>
                      <span className="w-4 h-4 border-2 border-[#3a2a1a] border-t-transparent rounded-full animate-spin mr-2" />
                      生成中…
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 mr-2" />
                      一键导出图片
                    </>
                  )}
                </Button>
                <Button
                  onClick={handleCopy}
                  disabled={exporting}
                  variant="outline"
                  className="border-[#d8c79a] text-[#6b3f12] hover:bg-[#fbe9a8] bg-white/70 font-bold tracking-wider"
                >
                  <ImageDown className="w-4 h-4 mr-2" />
                  复制到剪贴板
                </Button>
              </div>

              <p className="text-[11px] text-[#8b6914] text-center max-w-md leading-relaxed">
                导出为 880×1320 高清 PNG，可直接分享到洛克王国社区、贴吧、QQ群等平台。配置已自动保存到本地，刷新不丢失。
              </p>
            </div>
          </div>
        </div>

        {/* 桌面端双栏布局覆盖 */}
        <style>{`
          @media (min-width: 1024px) {
            main > div:first-child {
              grid-template-columns: minmax(320px, 420px) 1fr !important;
            }
          }
          @media (max-width: 520px) {
            :root { --card-scale: 0.82; }
          }
          @media (max-width: 400px) {
            :root { --card-scale: 0.7; }
          }
        `}</style>
      </main>

      {/* 页脚（sticky 到底） */}
      <footer className="mt-auto border-t border-[#d8c79a]/60 bg-[#fdf8ec]/70 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 md:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#8b6914]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>CSS Grid 布局 · html2canvas-pro 导出 · localStorage 持久化 · 复古魔法风</span>
          </div>
          <div className="tracking-wider">© 洛克王国远行商人资源生成器 · 仅供学习分享</div>
        </div>
      </footer>
    </div>
  );
}
