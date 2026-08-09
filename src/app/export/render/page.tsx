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
    // 注入数据的 JSON 快照，供服务端二次校验注入结果
    __CARD_DATA_SNAPSHOT?: string;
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
      window.__CARD_DATA_SNAPSHOT = JSON.stringify(d);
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
    const timers: ReturnType<typeof setTimeout>[] = [];
    const imgs = Array.from(document.querySelectorAll<HTMLImageElement>(".merchant-card img"));
    const pending = imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete && img.naturalWidth > 0) return resolve();
          // 每个图片维护自己的超时定时器，加载完成时清理，避免泄漏
          let timer: ReturnType<typeof setTimeout> | undefined;
          const done = () => {
            if (timer) clearTimeout(timer);
            resolve();
          };
          img.onload = done;
          img.onerror = done;
          // 兜底超时：5s 后仍未加载完成也继续渲染
          timer = setTimeout(done, 5000);
          timers.push(timer);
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
      timers.forEach((t) => clearTimeout(t));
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
