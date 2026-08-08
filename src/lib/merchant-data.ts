// 远行商人资源生成器 —— 数据模型与默认值

export type ResourceItem = {
  id: string;
  category: string;   // 资源一 / 资源二 ...
  name: string;       // 物品名称
  quantity: string;   // 数量
  unit: string;       // 单位 个/颗/轮/本
  icon: string;       // emoji（当 iconType === 'emoji' 时使用）
  iconType: "emoji" | "image";  // 图标类型
  iconImage?: string; // base64 图片（当 iconType === 'image' 时使用）
};

export type MerchantData = {
  brand: string;       // 洛克王国
  title: string;       // 远行商人今日资源
  dateLabel: string;   // 日期文本
  timeStart: string;   // 08:00
  timeEnd: string;     // 20:00
  panelTitle: string;  // 今日资源
  feedbackText: string;
  resources: ResourceItem[];
};

// 复古魔法风格的图标库
export const EMOJI_OPTIONS = [
  "🍎", "💎", "📜", "🔮", "🧪", "⚔️", "🛡️", "👑",
  "🪙", "🗝️", "🧭", "🏹", "🍄", "🌟", "🌿", "🪄",
  "⚗️", "📕", "🪞", "🐲", "🦉", "🌙", "⚡", "🔥",
];

const uid = () => Math.random().toString(36).slice(2, 9);

export const DEFAULT_DATA: MerchantData = {
  brand: "洛克王国",
  title: "远行商人今日资源",
  dateLabel: "2026年8月8日 · 周六",
  timeStart: "08:00",
  timeEnd: "20:00",
  panelTitle: "今日资源",
  feedbackText: "写下你的建议，提交后将帮助我们优化体验",
  resources: [
    { id: uid(), category: "资源一", name: "魔力果", quantity: "6000", unit: "个", icon: "🍎", iconType: "emoji" },
    { id: uid(), category: "资源二", name: "蓝晶碧玺", quantity: "1000", unit: "颗", icon: "💎", iconType: "emoji" },
    { id: uid(), category: "资源三", name: "残缺卷轴", quantity: "3/4", unit: "轮", icon: "📜", iconType: "emoji" },
    { id: uid(), category: "资源四", name: "星辰碎片", quantity: "120", unit: "枚", icon: "🌟", iconType: "emoji" },
  ],
};

// ===== 资源模板预设 =====
export type Preset = {
  id: string;
  name: string;
  desc: string;
  emoji: string;
  build: () => ResourceItem[];
};

export const PRESETS: Preset[] = [
  {
    id: "daily",
    name: "日常资源",
    desc: "常规刷新的四件基础物资",
    emoji: "📦",
    build: () => [
      { id: uid(), category: "资源一", name: "魔力果", quantity: "6000", unit: "个", icon: "🍎", iconType: "emoji" },
      { id: uid(), category: "资源二", name: "蓝晶碧玺", quantity: "1000", unit: "颗", icon: "💎", iconType: "emoji" },
      { id: uid(), category: "资源三", name: "残缺卷轴", quantity: "3/4", unit: "轮", icon: "📜", iconType: "emoji" },
      { id: uid(), category: "资源四", name: "星辰碎片", quantity: "120", unit: "枚", icon: "🌟", iconType: "emoji" },
    ],
  },
  {
    id: "weekend",
    name: "周末特惠",
    desc: "周末限定的稀有材料大礼包",
    emoji: "🎉",
    build: () => [
      { id: uid(), category: "资源一", name: "魔力果", quantity: "12000", unit: "个", icon: "🍎", iconType: "emoji" },
      { id: uid(), category: "资源二", name: "蓝晶碧玺", quantity: "3000", unit: "颗", icon: "💎", iconType: "emoji" },
      { id: uid(), category: "资源三", name: "龙鳞碎片", quantity: "50", unit: "片", icon: "🐲", iconType: "emoji" },
      { id: uid(), category: "资源四", name: "凤凰羽毛", quantity: "30", unit: "根", icon: "🔥", iconType: "emoji" },
      { id: uid(), category: "资源五", name: "神秘宝箱", quantity: "5", unit: "个", icon: "🗝️", iconType: "emoji" },
    ],
  },
  {
    id: "festival",
    name: "节日限定",
    desc: "节日活动专属兑换物资",
    emoji: "🎇",
    build: () => [
      { id: uid(), category: "资源一", name: "节日糖果", quantity: "999", unit: "颗", icon: "🍄", iconType: "emoji" },
      { id: uid(), category: "资源二", name: "烟花礼盒", quantity: "88", unit: "盒", icon: "⚡", iconType: "emoji" },
      { id: uid(), category: "资源三", name: "祝福卷轴", quantity: "10", unit: "本", icon: "📜", iconType: "emoji" },
      { id: uid(), category: "资源四", name: "庆典徽章", quantity: "200", unit: "枚", icon: "👑", iconType: "emoji" },
    ],
  },
  {
    id: "combat",
    name: "战斗补给",
    desc: "PVP/PVE 战斗专用补给包",
    emoji: "⚔️",
    build: () => [
      { id: uid(), category: "资源一", name: "高级药水", quantity: "500", unit: "瓶", icon: "🧪", iconType: "emoji" },
      { id: uid(), category: "资源二", name: "强化符文", quantity: "80", unit: "枚", icon: "🔮", iconType: "emoji" },
      { id: uid(), category: "资源三", name: "玄铁矿石", quantity: "2000", unit: "块", icon: "🛡️", iconType: "emoji" },
      { id: uid(), category: "资源四", name: "技能书页", quantity: "45", unit: "页", icon: "📕", iconType: "emoji" },
    ],
  },
  {
    id: "magic",
    name: "魔法材料",
    desc: "炼金与魔法研究专用材料",
    emoji: "🔮",
    build: () => [
      { id: uid(), category: "资源一", name: "月光草", quantity: "300", unit: "株", icon: "🌿", iconType: "emoji" },
      { id: uid(), category: "资源二", name: "魔力水晶", quantity: "1500", unit: "颗", icon: "💎", iconType: "emoji" },
      { id: uid(), category: "资源三", name: "巫师之书", quantity: "12", unit: "本", icon: "📕", iconType: "emoji" },
      { id: uid(), category: "资源四", name: "魔杖核心", quantity: "25", unit: "根", icon: "🪄", iconType: "emoji" },
    ],
  },
  {
    id: "empty",
    name: "空白模板",
    desc: "从零开始自定义你的资源",
    emoji: "📝",
    build: () => [
      { id: uid(), category: "资源一", name: "新物品", quantity: "100", unit: "个", icon: "🪙", iconType: "emoji" },
    ],
  },
];

// ===== 卡片缩放档位 =====
export type ScaleOption = "0.8" | "0.9" | "1" | "1.1" | "1.2";
export const SCALE_OPTIONS: { value: ScaleOption; label: string }[] = [
  { value: "0.8", label: "紧凑" },
  { value: "0.9", label: "小" },
  { value: "1", label: "标准" },
  { value: "1.1", label: "大" },
  { value: "1.2", label: "超大" },
];

// ===== 多主题 =====
export type ThemeId = "night" | "dawn" | "crimson" | "forest";
export type Theme = {
  id: ThemeId;
  name: string;
  emoji: string;
  desc: string;
  // 背景渐变色
  sky: string;
  // 星云光晕覆盖色
  nebula: string;
  // 面板边框色
  border: string;
  borderDeep: string;
  // 面板背景
  panel: string;
  // 标题色
  titleColor: string;
  // 月亮色
  moonColor: string;
  // 主金色（装饰/缎带/图标）
  gold: string;
  goldLight: string;
  goldDeep: string;
  // 品牌小字色
  brandColor: string;
};

export const THEMES: Theme[] = [
  {
    id: "night",
    name: "星夜秘境",
    emoji: "🌙",
    desc: "深蓝紫夜空 + 金色魔法",
    sky: "linear-gradient(180deg,#0a0e2e 0%,#13164a 22%,#241a52 45%,#3a1f63 68%,#5b2a83 88%,#7a2f8f 100%)",
    nebula:
      "radial-gradient(circle at 78% 30%, rgba(180,140,255,0.28), transparent 38%),radial-gradient(circle at 18% 70%, rgba(255,180,120,0.14), transparent 42%),radial-gradient(circle at 50% 100%, rgba(255,210,140,0.18), transparent 55%)",
    border: "#d4af37",
    borderDeep: "#8b6914",
    panel: "linear-gradient(180deg, rgba(252,245,224,0.97) 0%, rgba(238,224,192,0.94) 100%)",
    titleColor: "#fff6d8",
    moonColor: "#fdf3c4",
    gold: "#d4af37",
    goldLight: "#f4d676",
    goldDeep: "#a8842f",
    brandColor: "#f4d676",
  },
  {
    id: "dawn",
    name: "晨曦圣殿",
    emoji: "🌅",
    desc: "粉橙晨光 + 玫瑰金",
    sky: "linear-gradient(180deg,#3a1f4a 0%,#7a3a5e 22%,#c46a6a 45%,#e89a6a 68%,#f5c98a 88%,#fbe3b0 100%)",
    nebula:
      "radial-gradient(circle at 75% 25%, rgba(255,200,160,0.35), transparent 40%),radial-gradient(circle at 20% 75%, rgba(255,150,180,0.20), transparent 45%),radial-gradient(circle at 50% 100%, rgba(255,220,150,0.25), transparent 55%)",
    border: "#e8a87c",
    borderDeep: "#a85c3a",
    panel: "linear-gradient(180deg, rgba(255,248,238,0.97) 0%, rgba(250,232,214,0.95) 100%)",
    titleColor: "#fff5e6",
    moonColor: "#fff0d4",
    gold: "#e8a87c",
    goldLight: "#f5c98a",
    goldDeep: "#a85c3a",
    brandColor: "#ffd9b8",
  },
  {
    id: "crimson",
    name: "血月魔渊",
    emoji: "🩸",
    desc: "暗红血月 + 古铜金",
    sky: "linear-gradient(180deg,#1a0508 0%,#3a0a10 22%,#5a1018 45%,#7a1a20 68%,#9a2a22 88%,#b03a28 100%)",
    nebula:
      "radial-gradient(circle at 80% 28%, rgba(255,80,60,0.30), transparent 38%),radial-gradient(circle at 18% 70%, rgba(200,40,40,0.18), transparent 42%),radial-gradient(circle at 50% 100%, rgba(255,140,60,0.16), transparent 55%)",
    border: "#c9a04a",
    borderDeep: "#6b4a1a",
    panel: "linear-gradient(180deg, rgba(248,235,210,0.97) 0%, rgba(232,212,180,0.94) 100%)",
    titleColor: "#ffe8c4",
    moonColor: "#ff8a6a",
    gold: "#c9a04a",
    goldLight: "#e8c474",
    goldDeep: "#8b6a1f",
    brandColor: "#e8a45a",
  },
  {
    id: "forest",
    name: "翡翠林语",
    emoji: "🌿",
    desc: "深绿森林 + 翡翠金",
    sky: "linear-gradient(180deg,#061a12 0%,#0a2a1c 22%,#14402c 45%,#1e5a3e 68%,#2a7a52 88%,#3a9a6a 100%)",
    nebula:
      "radial-gradient(circle at 78% 30%, rgba(120,255,180,0.22), transparent 38%),radial-gradient(circle at 18% 70%, rgba(180,220,140,0.16), transparent 42%),radial-gradient(circle at 50% 100%, rgba(220,255,160,0.16), transparent 55%)",
    border: "#d4b048",
    borderDeep: "#7a5a1a",
    panel: "linear-gradient(180deg, rgba(248,245,228,0.97) 0%, rgba(232,224,196,0.94) 100%)",
    titleColor: "#f0ffe0",
    moonColor: "#e8ffd0",
    gold: "#d4b048",
    goldLight: "#ead088",
    goldDeep: "#8a6a20",
    brandColor: "#c8e89a",
  },
];

export function getTheme(id: ThemeId): Theme {
  return THEMES.find((t) => t.id === id) || THEMES[0];
}

// ===== localStorage 持久化 =====
const STORAGE_KEY = "luoke-merchant-data-v1";
const STORAGE_SCALE = "luoke-merchant-scale-v1";
const STORAGE_THEME = "luoke-merchant-theme-v1";

export function saveData(data: MerchantData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    // 容量满或隐私模式，静默失败
    console.warn("保存配置失败", e);
  }
}

export function loadData(): MerchantData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MerchantData;
    // 简单校验
    if (!parsed || !Array.isArray(parsed.resources)) return null;
    // 确保每个 resource 有 id 和 iconType（兼容旧存档）
    parsed.resources = parsed.resources.map((r) => ({
      ...r,
      id: r.id || uid(),
      iconType: r.iconType || "emoji",
    }));
    return parsed;
  } catch {
    return null;
  }
}

export function clearData(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function saveScale(scale: ScaleOption): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_SCALE, scale);
  } catch {
    /* ignore */
  }
}

export function loadScale(): ScaleOption {
  if (typeof window === "undefined") return "1";
  try {
    const raw = window.localStorage.getItem(STORAGE_SCALE) as ScaleOption | null;
    return raw || "1";
  } catch {
    return "1";
  }
}

export function saveTheme(theme: ThemeId): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_THEME, theme);
  } catch {
    /* ignore */
  }
}

export function loadTheme(): ThemeId {
  if (typeof window === "undefined") return "night";
  try {
    const raw = window.localStorage.getItem(STORAGE_THEME) as ThemeId | null;
    return raw || "night";
  } catch {
    return "night";
  }
}

// 确定性星星位置（保证导出时分布美观）
// 注意：x/y/size/delay 用字符串预先格式化（toFixed），避免 SSR/CSR 浮点序列化精度差异导致 hydration mismatch
export type Star = { x: string; y: string; size: string; twinkle: boolean; delay: string };

function seededRand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export function buildStars(count = 46): Star[] {
  const stars: Star[] = [];
  const rand = seededRand(7);
  for (let i = 0; i < count; i++) {
    stars.push({
      x: (rand() * 100).toFixed(2),
      y: (rand() * 100).toFixed(2),
      size: (rand() * 2 + 1).toFixed(2),
      twinkle: rand() > 0.4,
      delay: (rand() * 3).toFixed(2),
    });
  }
  return stars;
}

// 金色魔法尘位置
export function buildDust(count = 18): Star[] {
  const dust: Star[] = [];
  const rand = seededRand(31);
  for (let i = 0; i < count; i++) {
    dust.push({
      x: (55 + rand() * 42).toFixed(2),
      y: (30 + rand() * 65).toFixed(2),
      size: (rand() * 2 + 1.5).toFixed(2),
      twinkle: true,
      delay: (rand() * 3).toFixed(2),
    });
  }
  return dust;
}

// 飘浮魔法光球位置（更大、带颜色变化）
export type Orb = { x: string; y: string; size: string; delay: string; hue: string };

export function buildOrbs(count = 6): Orb[] {
  const orbs: Orb[] = [];
  const rand = seededRand(53);
  const hues = ["#f4d676", "#b48cff", "#ff9ecb", "#7be0ff", "#ffd28a"];
  for (let i = 0; i < count; i++) {
    orbs.push({
      x: (rand() * 100).toFixed(2),
      y: (rand() * 100).toFixed(2),
      size: (rand() * 4 + 4).toFixed(2),
      delay: (rand() * 4).toFixed(2),
      hue: hues[i % hues.length],
    });
  }
  return orbs;
}

export { uid };
