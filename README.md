<div align="center">

# 洛克王国 · 远行商人今日资源生成器

### Roco Kingdom · Traveling Merchant Daily Resource Card Generator

[![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000?logo=vercel)](https://yxsr.vercel.app)
[![GitHub](https://img.shields.io/github/last-commit/Ibook000/yxsr)](https://github.com/Ibook000/yxsr)
[![Next.js](https://img.shields.io/badge/Next.js-16.1-000?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss)](https://tailwindcss.com)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

**✨ 在线体验 → [yxsr.vercel.app](https://yxsr.vercel.app) ✨**

</div>

---

一个复古魔法风格的「洛克王国 · 远行商人今日资源」卡片图片生成器。在左侧编辑器中自定义日期、资源列表和主题，右侧实时预览卡片效果，支持一键导出高清 PNG 分享到社区。

## 📸 效果展示

| 网站界面 | 导出卡片效果 |
|:---:|:---:|
| ![网站界面](./public/screenshot-ui.png) | ![导出卡片](./public/export-card-demo.png) |

## ✨ 功能特性

### 🎨 可视化编辑器
- **基础信息编辑**：品牌名、主标题、日期、时间段、面板标题、反馈语
- **资源列表管理**：增删改、上下移动、复制、批量清空
- **自定义图标上传**：支持 emoji 或本地图片（≤2MB，base64 存储）
- **6 套资源模板**：日常资源 / 周末特惠 / 节日限定 / 战斗补给 / 魔法材料 / 空白模板
- **5 档卡片缩放**：预览缩放（导出尺寸恒定 880×1320）
- **4 套魔法主题**：星夜秘境 / 晨曦圣殿 / 血月魔渊 / 翡翠林语

### 💾 导出与持久化
- **高清 PNG 导出**：880×1320（2x 缩放），纯前端 SVG 渲染，不依赖服务器
- **自动多卡拆分**：资源过多时自动拆分为多张 PNG，续页标记「续」徽标
- **复制到剪贴板**：直接粘贴到聊天 / 社区
- **localStorage 自动保存**：防抖 500ms 自动持久化，刷新不丢失

### 🌐 在线数据同步
- 一键从罗科工具箱数据源拉取最新商品，仅覆盖资源列表，保留自定义字段
- 首次访问自动同步一次，服务端内存缓存 10 分钟

### 🎇 复古魔法视觉
- 星空渐变背景、星云光晕、新月、闪烁星星（确定性分布）
- 金色魔法尘 + 飘浮魔法光球 + 顶部金色缎带
- 四角金色花纹 SVG、羊皮纸纹理面板、资源项金色色条
- 响应式布局：移动端自动缩放

## 🛠 技术栈

| 类别 | 技术 |
| --- | --- |
| **框架** | Next.js 16 (App Router) + React 19 + TypeScript |
| **样式** | Tailwind CSS 4 + shadcn/ui (Radix UI) |
| **导出引擎** | html-to-image (SVG 矢量序列化，离屏 iframe 渲染) |
| **服务端导出** | Playwright (Chromium 截图，Browserless 远端浏览器兜底) |
| **包管理** | Bun |
| **部署** | Vercel (生产环境) |

## 🚀 快速开始

```bash
# 克隆仓库
git clone https://github.com/Ibook000/yxsr.git
cd yxsr

# 安装依赖
bun install

# 启动开发服务器
bun run dev
```

浏览器访问 http://localhost:3000

## 📜 常用命令

| 命令 | 说明 |
| --- | --- |
| `bun run dev` | 启动开发服务器（3000 端口） |
| `bun run build` | 构建生产版本 |
| `bun run lint` | ESLint 代码检查 |
| `bun run db:push` | 推送 Prisma schema 到 SQLite（可选，UI 不依赖数据库） |

## 📁 项目结构

```
src/
├── app/                    # Next.js App Router
│   ├── page.tsx            # 主页面（编辑器 + 预览双栏）
│   ├── layout.tsx          # 根布局
│   ├── globals.css         # 全局样式 + 卡片样式
│   ├── api/export/         # 服务端导出 API（Playwright 兜底）
│   ├── api/merchant/       # 在线商品数据同步 API
│   └── export/render/      # 导出专用渲染页
├── components/
│   ├── merchant/           # 业务组件
│   │   ├── merchant-card.tsx   # 卡片预览
│   │   └── editor-panel.tsx    # 编辑器面板
│   └── ui/                 # shadcn/ui 基础组件
├── lib/
│   ├── export-card.ts      # 纯前端导出引擎（多卡拆分）
│   └── merchant-data.ts    # 类型 / 默认数据 / 预设 / 主题
├── hooks/                  # 自定义 Hooks
└── ...
```

## 🔌 API

### 导出 API
```bash
curl -X POST 'https://yxsr.vercel.app/api/export?scale=2&name=资源卡片' \
  -H 'Content-Type: application/json' \
  -d '{"brand":"洛克王国","title":"远行商人今日资源","dateLabel":"2026年8月10日 · 周一","resources":[...]}' \
  -o card.png
```

### 在线数据 API
```bash
curl 'https://yxsr.vercel.app/api/merchant'
```

返回：商品列表、`generated`（可直接用于卡片渲染的完整 `MerchantData`）、缓存状态等。

## 🌐 部署

本项目已预配 Vercel 部署。Fork 后自动部署：

[![Deploy to Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FIbook000%2Fyxsr)

环境变量（可选）：
| 变量 | 说明 |
| --- | --- |
| `BROWSERLESS_TOKEN` | Browserless 远端浏览器 Token（服务端导出兜底） |
| `EXPORT_BASE_URL` | 服务端导出时 Playwright 访问的公网域名 |

---

<div align="center">
  <sub>洛克王国远行商人资源生成器 · 仅供学习分享</sub>
</div>