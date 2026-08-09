import { NextResponse } from "next/server";

// 罗科工具箱远行商人数据源
const URL =
  "https://roco-toolkit-img.oss-cn-shenzhen.aliyuncs.com/merchant_data.json";

const HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) " +
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 " +
    "Safari/537.36 MicroMessenger/7.0.20.1781(0x6700143B)",
  Referer:
    "https://servicewechat.com/wx38b0bed275763e1b/91/page-frame.html",
  Accept: "*/*",
  "xweb_xhr": "1",
};

// ===== 内存缓存（避免高频请求外部接口） =====
type Cached = {
  data: MerchantApiResponse;
  fetchedAt: number;
};
let cache: Cached | null = null;
const CACHE_TTL = 10 * 60 * 1000; // 10 分钟缓存

// 商品的默认 emoji 映射（按关键词匹配）
// 注意：长关键词/更具体的规则必须放在前面，避免被短关键词抢先匹配（如“碧玺”含“晶”）
const EMOJI_RULES: { match: string; emoji: string }[] = [
  { match: "碧玺", emoji: "💎" },
  { match: "水晶", emoji: "💎" },
  { match: "晶", emoji: "💎" },
  { match: "卷轴", emoji: "📜" },
  { match: "魔镜", emoji: "🪞" },
  { match: "钥匙", emoji: "🗝️" },
  { match: "药水", emoji: "🧪" },
  { match: "矿石", emoji: "🛡️" },
  { match: "羽毛", emoji: "🔥" },
  { match: "碎片", emoji: "🌟" },
  { match: "符文", emoji: "🔮" },
  { match: "宝箱", emoji: "🗝️" },
  { match: "徽章", emoji: "👑" },
  { match: "糖果", emoji: "🍄" },
  { match: "烟花", emoji: "⚡" },
  { match: "果", emoji: "🍎" },
  { match: "蛋", emoji: "🥚" },
  { match: "球", emoji: "🔮" },
  { match: "书", emoji: "📕" },
  { match: "草", emoji: "🌿" },
  { match: "鳞", emoji: "🐲" },
];

function pickEmoji(name: string): string {
  for (const rule of EMOJI_RULES) {
    if (name.includes(rule.match)) return rule.emoji;
  }
  return "🪙";
}

const CAT_EMOJI = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];

function msToBeijing(ms: number): string {
  // 转北京时间 YYYY-MM-DD HH:mm
  const d = new Date(ms + 8 * 3600 * 1000);
  const y = d.getUTCFullYear();
  const mo = String(d.getUTCMonth() + 1).padStart(2, "0");
  const da = String(d.getUTCDate()).padStart(2, "0");
  const h = String(d.getUTCHours()).padStart(2, "0");
  const mi = String(d.getUTCMinutes()).padStart(2, "0");
  return `${y}-${mo}-${da} ${h}:${mi}`;
}

function weekdayCN(ms: number): string {
  const d = new Date(ms + 8 * 3600 * 1000);
  const w = d.getUTCDay();
  return ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][w];
}

type MerchantApiResponse = {
  source: "roco-toolkit";
  settledDate: string;
  settledHour: number;
  updateTime: number;
  updateTimeBeijing: string;
  items: { name: string; ts: number; tsBeijing: string }[];
  // 转换为生成器可用的 MerchantData 格式
  generated: {
    brand: string;
    title: string;
    dateLabel: string;
    timeStart: string;
    timeEnd: string;
    panelTitle: string;
    feedbackText: string;
    resources: {
      id: string;
      category: string;
      name: string;
      quantity: string;
      unit: string;
      icon: string;
      iconType: "emoji";
    }[];
  };
  fetchedAt: number;
};

/**
 * 解析上游 "名称|时间戳" 键。
 * 对缺失/非法的时间戳做兜底，避免生成 NaN-NaN-NaN 之类脏数据。
 */
function parseItemKey(key: string, idx: number): { name: string; ts: number; validTs: boolean } {
  const [name, ts] = String(key || "").split("|");
  const tsNum = Number(ts);
  if (Number.isFinite(tsNum) && tsNum > 0) {
    return { name: (name || "未知物品").trim() || "未知物品", ts: tsNum, validTs: true };
  }
  // 时间戳缺失或非法：退回“当前时间 + idx 分钟”，保证展示层不会出现 NaN
  return {
    name: (name || "未知物品").trim() || "未知物品",
    ts: Date.now() + idx * 60_000,
    validTs: false,
  };
}

function buildGenerated(raw: any): MerchantApiResponse["generated"] {
  const itemKeys: string[] = raw.itemKeys || [];
  const resources = itemKeys.map((key, idx) => {
    const { name, ts, validTs } = parseItemKey(key, idx);
    const qty = validTs ? msToBeijing(ts).slice(5, 10) : "--"; // MM-DD
    const unit = validTs ? weekdayCN(ts).slice(1) : "--"; // 一/二/三...
    return {
      id: `roco-${idx}-${validTs ? ts : "fallback"}`,
      category: `资源${CAT_EMOJI[idx] || String(idx + 1)}`,
      name,
      quantity: qty,
      unit,
      icon: pickEmoji(name || ""),
      iconType: "emoji" as const,
    };
  });

  // 结算时间作为时间段
  const settledHour = raw.settledHour || 12;
  const timeStart = `${String(settledHour).padStart(2, "0")}:00`;
  const timeEnd = `${String((settledHour + 12) % 24).padStart(2, "0")}:00`;

  // 日期标签：用结算日期
  const settledDateStr: string = raw.settledDate || "";
  let dateLabel = settledDateStr;
  // 尝试转换为中文格式
  if (settledDateStr) {
    const d = new Date(settledDateStr);
    if (!isNaN(d.getTime())) {
      const beijing = new Date(d.getTime() + 8 * 3600 * 1000);
      const y = beijing.getUTCFullYear();
      const mo = beijing.getUTCMonth() + 1;
      const da = beijing.getUTCDate();
      const w = beijing.getUTCDay();
      const wcn = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][w];
      dateLabel = `${y}年${mo}月${da}日 · ${wcn}`;
    }
  }

  return {
    brand: "洛克王国",
    title: "远行商人今日资源",
    dateLabel,
    timeStart,
    timeEnd,
    panelTitle: "今日资源",
    feedbackText: "写下你的建议，提交后将帮助我们优化体验",
    resources,
  };
}

export async function GET() {
  const now = Date.now();

  // 命中缓存
  if (cache && now - cache.fetchedAt < CACHE_TTL) {
    return NextResponse.json({ ...cache.data, cached: true });
  }

  try {
    const res = await fetch(`${URL}?t=${now}`, {
      headers: HEADERS,
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`上游返回 ${res.status}`);
    }
    const raw = await res.json();

    const items = (raw.itemKeys || []).map((key: string, idx: number) => {
      const { name, ts, validTs } = parseItemKey(key, idx);
      return {
        name,
        ts,
        tsBeijing: validTs ? msToBeijing(ts) : "--",
      };
    });

    const data: MerchantApiResponse = {
      source: "roco-toolkit",
      settledDate: raw.settledDate || "",
      settledHour: raw.settledHour || 0,
      updateTime: raw.updateTime || 0,
      updateTimeBeijing: msToBeijing(raw.updateTime || 0),
      items,
      generated: buildGenerated(raw),
      fetchedAt: now,
    };

    cache = { data, fetchedAt: now };
    return NextResponse.json({ ...data, cached: false });
  } catch (e: any) {
    // 失败时返回缓存（如果有）
    if (cache) {
      return NextResponse.json({ ...cache.data, cached: true, error: e.message });
    }
    return NextResponse.json(
      { error: e.message || "抓取失败", fetchedAt: now },
      { status: 502 }
    );
  }
}
