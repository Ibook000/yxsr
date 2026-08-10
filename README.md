# 洛克王国 · 远行商人今日资源生成器

一个复古魔法风格的「洛克王国 · 远行商人今日资源」卡片图片生成器。在左侧编辑器中自定义日期、时间段、标题、反馈语和资源列表，右侧实时预览商人资源卡片，支持一键导出高清 PNG 与复制到剪贴板，方便分享到社区。

![网站截图](./public/screenshot.png)

## ✨ 功能特性

### 🎨 可视化编辑器

- 📝 **基础信息编辑**：自定义品牌名、主标题、面板标题、日期文本、开始/结束时间、反馈区提示语
- 📦 **资源列表管理**：分类 / 物品名 / 数量 / 单位 / 图标，支持增删改、上下移动、复制资源项、清空全部
- 🖼️ **自定义图标上传**：每个资源图标支持上传本地图片（≤2MB，base64 存储），也可随时切回 emoji；上传后自动等图片加载完成再导出，保证截图完整

### 🎴 资源模板与快捷操作

- 🎁 **6 套资源模板预设**：日常资源 / 周末特惠 / 节日限定 / 战斗补给 / 魔法材料 / 空白模板，一键加载
- 🔍 **5 档卡片缩放**：紧凑 0.8 / 小 0.9 / 标准 1.0 / 大 1.1 / 超大 1.2（仅影响预览，导出尺寸恒定）

### 🌐 在线数据同步

- ⚡ **一键同步在线商品**：从罗科工具箱数据源拉取最新商品，实时填充资源列表
- 🤖 **首次访问自动同步**：无本地存档时自动拉取一次在线数据
- 🔒 **自动同步不覆盖自定义**：仅覆盖资源列表，保留用户自定义的品牌 / 标题 / 日期等字段
- 🕐 **30 分钟自动刷新**：服务端内存缓存（10 分钟 TTL）+ 定时刷新，保证商品数据及时更新

### 💾 持久化与导出

- 💾 **localStorage 自动持久化**：编辑内容（含上传图标、缩放档位）防抖 500ms 自动保存，刷新不丢失
- 🖼️ **一键导出高清 PNG**：2x 缩放输出 880×1320 RGBA
  - **纯前端导出（默认主路径）**：离屏 iframe + html-to-image，SVG 矢量序列化，动画已冻结画面确定，字体 / emoji / 渐变由浏览器原生渲染，**不依赖服务器**，质量与 Playwright 服务端截图高度一致
  - **自动多卡拆分**：资源过多时自动拆分为多个 PNG 文件，每张完整独立，续页标记「续」徽标
  - **服务端导出（兜底）**：前端失败时自动回退 `POST /api/export`，Playwright 无头 Chromium 真实渲染截图，支持 `?scale=1|2|3` 与自定义文件名
- 📋 **复制到剪贴板**：直接粘贴到聊天 / 社区

> 🎯 **导出策略**：默认纯前端导出（离线可用、零服务器开销）；仅在浏览器不支持 SVG 序列化等极端情况回退到 Playwright。

### 🎇 复古魔法视觉

- 🌌 **夜空背景**：星夜渐变、星云光晕、新月、闪烁星星（确定性分布）
- ✨ **金色魔法尘** + 飘浮魔法光球（6 个彩色光球，缓浮动效）
- 🎀 **顶部金色缎带**、四角金色花纹 SVG、羊皮纸纹理面板
- 🪙 **资源项细节**：左侧金色色条、闪光扫过动效、图标高光点
- 📱 **响应式布局**：移动端自动缩放卡片

## 🛠 技术栈

- **框架**：Next.js 16（App Router）+ React 19 + TypeScript
- **样式**：Tailwind CSS 4 + shadcn/ui（Radix UI）
- **纯前端导出**：html-to-image（SVG 矢量序列化，离屏 iframe 渲染，动画冻结）
- **服务端导出**：Playwright（无头 Chromium 截图，单例浏览器 + 5 分钟空闲自动关闭，作为前端导出的兜底）
- **数据库**：Prisma + SQLite（可选，当前页面为纯前端工具）
- **包管理**：Bun

## 🚀 快速开始

> 📖 完整部署说明见 **[DEPLOYMENT.md](./DEPLOYMENT.md)**（本地 / 服务器 / Docker / CNB FC）。

```bash
# 安装依赖
bun install

# 安装 Playwright Chromium（服务端导出需要）
bunx playwright install chromium --with-deps

# Linux 服务器建议安装中文字体与 emoji 字体（否则服务端截图中文/emoji 会异常）
# Debian/Ubuntu: apt-get install fonts-noto-cjk fonts-noto-color-emoji

# 初始化数据库（可选）
bun run db:push

# 启动开发服务器（端口 3000）
bun run dev
```

打开浏览器访问 http://localhost:3000

## 📜 常用命令

| 命令 | 说明 |
| --- | --- |
| `bun run dev` | 启动开发服务器（3000 端口） |
| `bun run build` | 构建生产版本（standalone 输出） |
| `bun run start` | 启动生产服务器 |
| `bun run lint` | ESLint 代码检查 |
| `bun run db:push` | 推送 Prisma schema 到数据库 |
| `bun run db:generate` | 生成 Prisma Client |

## 📁 项目结构

```
├── src/
│   ├── app/                  # Next.js App Router 页面
│   │   ├── page.tsx          # 主页面（编辑器 + 预览双栏布局）
│   │   ├── layout.tsx        # 根布局
│   │   ├── globals.css       # 全局样式 + 商人卡片样式
│   │   ├── api/export/       # 服务端导出 API（Playwright 截图）
│   │   ├── api/merchant/     # 在线商品数据同步 API（罗科工具箱数据源）
│   │   └── export/render/    # 导出专用渲染页（仅卡片，供截图）
│   ├── components/
│   │   ├── merchant/         # 业务组件
│   │   │   ├── merchant-card.tsx   # 卡片预览组件
│   │   │   └── editor-panel.tsx    # 编辑器面板
│   │   └── ui/               # shadcn/ui 基础组件
│   ├── lib/
│   │   ├── merchant-data.ts  # 类型定义 / 默认数据 / 预设 / 主题 / 持久化
│   │   └── ...
│   └── hooks/                # 自定义 Hooks
├── public/
│   ├── merchant.png          # 商人角色素材（透明背景）
│   └── logo.svg              # 站点图标
├── scripts/
│   ├── process_merchant.py      # 素材处理脚本 v1（绿幕抠图）
│   └── process_merchant_v2.py   # 素材处理脚本 v2（despill 增强）
├── prisma/                   # Prisma schema
├── Caddyfile                 # Caddy 反向代理配置（:81 → :3000）
└── worklog.md                # 开发工作记录
```

## ⚙️ 环境变量

```bash
DATABASE_URL="file:./db/custom.db"   # Prisma 数据库连接（可选）
EXPORT_BASE_URL="https://your-domain.com"  # 服务端导出时 Playwright 访问的本服务公网地址（可选）
PLAYWRIGHT_BROWSERS_PATH="/app/ms-playwright"  # Playwright 浏览器目录（部署脚本已自动处理，可选）
PORT=3000                            # 服务端口（默认 3000）
```

> 🔒 **SSRF 防护**：`/api/export` 对 Host 头做了白名单校验（`localhost` / `127.0.0.1` / `*.cnb.cool`），其余情况自动回退到本机回环地址，防止被恶意 Host 头探测内网。部署在自有域名下时，建议显式配置 `EXPORT_BASE_URL` 为你的公网地址。

## 📝 实现要点

- **纯前端导出（默认）**：`src/lib/export-card.ts` 在离屏 iframe 中克隆卡片 → 注入全量样式 → 冻结动画 → 用 html-to-image 序列化为 SVG（矢量，含内嵌图片）→ 浏览器原生栅格化到 Canvas → PNG；导出过程不触碰页面真实 DOM，用户无感知，且支持失败自动重试 + 透明像素校验
- **服务端导出（兜底）**：`/api/export` 复用单例 Chromium 实例（5 分钟空闲自动关闭），访问 `/export/render` 渲染页，通过 `window.__setCardData()` 注入数据、`window.__CARD_READY` 信号确认图片加载完成后，对 `.merchant-card` 元素截图；注入前后通过 `__CARD_DATA_SNAPSHOT` 二次校验，杜绝"导出默认卡片"竞态
- **渲染页**：禁用所有动画/过渡，保证截图画面确定；与主页共用确定性的星星/魔法尘生成器
- **卡片导出**：使用真实 `border` + `inset box-shadow`（而非外层 box-shadow），确保导出时金边不被裁剪；星星 / 魔法尘位置使用确定性伪随机生成，保证每次导出分布一致美观
- **hydration 稳定性**：星星/光球/魔法尘位置用 `toFixed(2)` 预格式化字符串，彻底规避 SSR/CSR 浮点序列化不一致；`hydrated` 守卫避免用默认值覆盖 localStorage 存档
- **导出尺寸**：始终为 440×660 卡片 ×2 缩放 = 880×1320，与预览缩放档位无关

## 🔌 导出 API

```bash
curl -X POST 'http://localhost:3000/api/export?scale=2&name=我的资源卡片' \
  -H 'Content-Type: application/json' \
  -d '{"brand":"洛克王国","title":"远行商人今日资源","dateLabel":"2026年8月9日",...,"resources":[...]}' \
  -o card.png
```

| 参数 | 说明 |
| --- | --- |
| `scale` | 导出倍率：`1` / `2`（默认）/ `3` |
| `name` | 下载文件名（可选，默认按日期生成） |
| body | `MerchantData` JSON（见 `src/lib/merchant-data.ts`） |

## 🔌 在线数据 API

```bash
curl 'http://localhost:3000/api/merchant'
```

返回 `items`（商品名 + 时间戳 + 北京时间）、`generated`（可直接用于卡片渲染的 `MerchantData`）、`source` / `settledDate` / `settledHour` / `updateTimeBeijing` / `cached`（是否命中缓存）等字段。

## 🗺 后续规划

- [ ] 历史记录管理
- [ ] 卡片尺寸 / 比例可调（方形 / 竖版 / 横版）
- [ ] 更多商人角色素材可选
- [ ] 资源项拖拽排序（@dnd-kit 已安装）
- [ ] 撤销 / 重做（Undo/Redo 历史栈）
- [ ] 引入 Web 字体（思源宋体）保证跨设备渲染一致
