"use client";

import { memo } from "react";
import type { MerchantData, Star, Orb } from "@/lib/merchant-data";

type Props = { data: MerchantData; stars: Star[]; dust: Star[]; orbs: Orb[] };

// 四角金色花纹 SVG
function CornerOrnament() {
  return (
    <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M2 2 L2 16 M2 2 L16 2" stroke="#d4af37" strokeWidth="2" strokeLinecap="round" />
      <path d="M2 8 C 8 8, 8 8, 8 2" stroke="#f4d676" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      <circle cx="8" cy="8" r="2.4" fill="#f4d676" stroke="#8b6914" strokeWidth="0.8" />
      <path d="M12 2 C 12 6, 12 6, 16 6" stroke="#d4af37" strokeWidth="1.2" strokeLinecap="round" fill="none" />
      <path d="M2 12 C 6 12, 6 12, 6 16" stroke="#d4af37" strokeWidth="1.2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function MerchantCardBase({ data, stars, dust, orbs }: Props) {
  return (
    <div
      className="merchant-card"
      style={{ fontFamily: '"Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", "SimSun", serif' }}
    >
      {/* 背景层 */}
      <div className="mc-sky" />
      <div className="mc-nebula" />

      {/* 飘浮魔法光球 */}
      {orbs.map((o, i) => (
        <span
          key={`o-${i}`}
          className="mc-orb"
          style={{
            left: `${o.x}%`,
            top: `${o.y}%`,
            width: `${o.size}px`,
            height: `${o.size}px`,
            background: `radial-gradient(circle, ${o.hue}, transparent 70%)`,
            animationDelay: `${o.delay}s`,
          }}
        />
      ))}

      {/* 星星 */}
      <div className="mc-stars">
        {stars.map((s, i) => (
          <span
            key={`s-${i}`}
            className={`mc-star${s.twinkle ? " twinkle" : ""}`}
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: `${s.size}px`,
              height: `${s.size}px`,
              animationDelay: `${s.delay}s`,
            }}
          />
        ))}
      </div>

      {/* 新月 */}
      <div className="mc-moon" />

      {/* 金色魔法尘 */}
      {dust.map((d, i) => (
        <span
          key={`d-${i}`}
          className="mc-dust twinkle"
          style={{
            left: `${d.x}%`,
            top: `${d.y}%`,
            width: `${d.size}px`,
            height: `${d.size}px`,
            animationDelay: `${d.delay}s`,
          }}
        />
      ))}

      {/* 顶部缎带装饰 */}
      <div className="mc-ribbon" />

      {/* 四角花纹 */}
      <div className="mc-corner tl"><CornerOrnament /></div>
      <div className="mc-corner tr"><CornerOrnament /></div>
      <div className="mc-corner bl"><CornerOrnament /></div>
      <div className="mc-corner br"><CornerOrnament /></div>

      {/* 内容网格 */}
      <div className="mc-content">
        {/* 顶部标题 */}
        <div className="mc-header">
          <div className="mc-title-block">
            <div className="mc-brand">{data.brand}</div>
            <div className="mc-title">{data.title}</div>
          </div>
          <div className="mc-time-badge">
            <span>🌙</span>
            今日时间 {data.timeStart}-{data.timeEnd}
          </div>
        </div>

        {/* 日期行 */}
        <div className="mc-date-row">
          <span className="mc-date-pill">✦ {data.dateLabel} ✦</span>
        </div>

        {/* 资源面板 */}
        <div className="mc-panel">
          {/* 羊皮纸纹理 */}
          <div className="mc-parchment-texture" />
          <div className="mc-panel-head">
            <div className="mc-panel-line left" />
            <div className="mc-panel-title">{data.panelTitle}</div>
            <div className="mc-panel-line right" />
          </div>
          <div className="mc-res-list">
            {data.resources.map((r) => (
              <div className="mc-res-item" key={r.id}>
                <div className="mc-res-icon">
                  {r.iconType === "image" && r.iconImage ? (
                    <img
                      src={r.iconImage}
                      alt={r.name}
                      className="mc-res-icon-img"
                    />
                  ) : (
                    <span className="mc-res-emoji">{r.icon}</span>
                  )}
                </div>
                <div className="mc-res-info">
                  <div className="mc-res-cat">{r.category}</div>
                  <div className="mc-res-name">{r.name}</div>
                </div>
                <div className="mc-res-qty-wrap">
                  <span className="mc-res-qty">{r.quantity}</span>
                  <span className="mc-res-unit">{r.unit}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 商人光环 + 商人角色（卡片级定位，位于右下角空白区，不遮挡资源数量） */}
        <div className="mc-merchant-glow" />
        <div className="mc-merchant">
          <img src="/merchant.png" alt="远行商人" />
        </div>

        {/* 底部反馈区 */}
        <div className="mc-footer">
          <div className="mc-footer-text">
            <div style={{ fontWeight: 700, color: "#f4d676", marginBottom: 1 }}>建议反馈</div>
            {data.feedbackText}
          </div>
          <div className="mc-footer-btn">提 交</div>
        </div>
      </div>
    </div>
  );
}

export const MerchantCard = memo(function MerchantCard(props: Props) {
  return <MerchantCardBase {...props} />;
});
