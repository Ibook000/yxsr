"use client";

// 服务端导出专用渲染页：仅渲染卡片本身（440×660），供 Playwright 截图
// 通过 window.__setCardData(data) 注入数据，window.__CARD_READY 标记渲染完成

import { useEffect, useMemo, useState } from "react";
import { MerchantCard } from "@/components/merchant/merchant-card";
import {
  DEFAULT_DATA,
  buildStars,
  buildDust,
  buildOrbs,
  type MerchantData,
} from "@/lib/merchant-data";

declare global {
  interface Window {
    __setCardData?: (d: MerchantData) => void;
    __CARD_READY?: boolean;
  }
}

export default function ExportRenderPage() {
  const [data, setData] = useState<MerchantData>(DEFAULT_DATA);

  // 与主页保持一致的确定性装饰元素
  const stars = useMemo(() => buildStars(48), []);
  const dust = useMemo(() => buildDust(20), []);
  const orbs = useMemo(() => buildOrbs(6), []);

  // 禁用所有动画/过渡，保证截图画面确定；暴露数据注入接口
  useEffect(() => {
    const style = document.createElement("style");
    style.textContent =
      "*, *::before, *::after { animation: none !important; transition: none !important; }";
    document.head.appendChild(style);

    window.__setCardData = (d: MerchantData) => {
      window.__CARD_READY = false;
      setData(d);
    };
    return () => {
      document.head.removeChild(style);
      delete window.__setCardData;
    };
  }, []);

  // 等待卡片内所有图片加载完成后标记 ready
  useEffect(() => {
    let cancelled = false;
    const imgs = Array.from(document.querySelectorAll<HTMLImageElement>(".merchant-card img"));
    const pending = imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete && img.naturalWidth > 0) return resolve();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          setTimeout(resolve, 5000); // 兜底
        })
    );
    Promise.all(pending).then(() => {
      if (cancelled) return;
      // 再等一帧，确保样式/布局稳定
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          window.__CARD_READY = true;
        });
      });
    });
    return () => {
      cancelled = true;
    };
  }, [data]);

  return (
    <div
      style={{
        width: 440,
        height: 660,
        margin: 0,
        padding: 0,
        overflow: "hidden",
        background: "transparent",
      }}
    >
      <MerchantCard data={data} stars={stars} dust={dust} orbs={orbs} />
    </div>
  );
}
