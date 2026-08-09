# 部署文档

本文档介绍「洛克王国 · 远行商人今日资源生成器」的部署方式，覆盖 **本地开发**、**生产环境（容器 / 服务器）** 与 **CNB 云原生部署** 三种场景，并说明服务端导出（Playwright）的注意事项。

---

## 目录

1. [环境要求](#1-环境要求)
2. [本地开发](#2-本地开发)
3. [生产构建与部署（服务器 / Docker）](#3-生产构建与部署服务器--docker)
4. [CNB 云原生部署（FC 函数计算）](#4-cnb-云原生部署fc-函数计算)
5. [服务端导出（Playwright）说明](#5-服务端导出playwright说明)
6. [环境变量一览](#6-环境变量一览)
7. [Caddy 反向代理](#7-caddy-反向代理)
8. [常见问题排查](#8-常见问题排查)

---

## 1. 环境要求

| 依赖 | 版本 | 说明 |
| --- | --- | --- |
| [Bun](https://bun.sh) | ≥ 1.x | 包管理与运行时（项目使用 Bun，不用 npm/yarn） |
| Node.js | ≥ 20 | Next.js 16 需要 |
| 系统依赖 | - | Playwright Chromium 运行所需（见 [第 5 节](#5-服务端导出playwright说明)） |

> 项目本身是一个 **纯前端工具 + 一个导出 API**，数据库（Prisma/SQLite）为可选，当前页面不依赖数据库。

---

## 2. 本地开发

```bash
# 1. 安装依赖
bun install

# 2. 安装 Playwright Chromium（服务端导出需要；本地开发可跳过，前端会自动回退）
bunx playwright install chromium --with-deps

# 3. （可选）安装中文字体 / emoji 字体，避免服务端截图中文或 emoji 异常
#    Debian/Ubuntu:
#      apt-get install -y fonts-noto-cjk fonts-noto-color-emoji
#    CentOS/RHEL:
#      yum install -y google-noto-sans-cjk-fonts google-noto-emoji-color-fonts

# 4. 启动开发服务器（默认端口 3000）
bun run dev
```

浏览器访问 <http://localhost:3000> 即可。

> 开发模式首次访问 `/api/export` 时，Next.js 会现场编译渲染页，耗时可能较长（< 60s），属正常现象。

---

## 3. 生产构建与部署（服务器 / Docker）

### 3.1 构建

项目使用 `next.config.ts` 中的 `output: "standalone"` 产出独立部署产物：

```bash
# 一键构建（等价于下方手动步骤）
bash .zscripts/build.sh

# —— 或手动执行 ——
bun install
bun run build                       # 产出 .next/standalone + .next/static
cp -r .next/static .next/standalone/.next/
cp -r public .next/standalone/
bunx playwright install chromium    # 安装服务端导出所需的 Chromium
```

`.zscripts/build.sh` 会额外完成：

- ✅ 自动安装 **Playwright Chromium** 到部署包 `ms-playwright/` 目录
- ✅ 动态推导项目路径（不再硬编码 `/home/z/my-project`）
- ✅ 校验 standalone 产物完整性，缺失时自动注入配置并重建
- ✅ 打包 `db/`（若存在）与 Caddyfile、start.sh

### 3.2 运行

```bash
# 将构建产物目录（或 tar.gz 解压后）放到服务器，然后：
bash start.sh
```

`start.sh` 会依次：

1. 检查并设置 `PLAYWRIGHT_BROWSERS_PATH`（默认 `/app/ms-playwright`）
2. 启动 Next.js standalone 服务（默认 `0.0.0.0:3000`）
3. 启动 mini-services（如有）
4. 以 **Caddy 作为主进程** 启动反向代理（`Caddyfile` 默认监听 `:81`）

### 3.3 Docker 部署示例

```dockerfile
FROM oven/bun:1 AS builder
WORKDIR /app
COPY . .
RUN bun install
RUN bash .zscripts/build.sh

FROM oven/bun:1-slim
WORKDIR /app
# 安装 Playwright 浏览器系统依赖 + 中文字体
RUN apt-get update && apt-get install -y --no-install-recommends \
    libnss3 libnspr4 libatk1.0-0 libatk-bridge2.0-0 libcups2 \
    libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 \
    libxrandr2 libgbm1 libasound2 libpango-1.0-0 libcairo2 \
    fonts-noto-cjk fonts-noto-color-emoji \
    && rm -rf /var/lib/apt/lists/*
# 复制构建产物（含 next-service-dist、ms-playwright、db、Caddyfile、start.sh）
COPY --from=builder /tmp/build_fullstack_* /app/
EXPOSE 81 3000
CMD ["bash", "start.sh"]
```

> 生产容器内浏览器目录路径为 `/app/ms-playwright`，`start.sh` 会自动设置 `PLAYWRIGHT_BROWSERS_PATH`。若你的容器根目录不同，请通过环境变量覆盖。

---

## 4. CNB 云原生部署（FC 函数计算）

项目已配置 `.zscripts/*` 部署脚本，适配 CNB 的 FC（函数计算）部署沙箱。

### 4.1 触发方式

- **默认流水线**：向 `main` 分支推送代码会自动触发构建（`.cnb.yml` 由平台流水线提供）。
- 构建脚本：`.zscripts/build.sh`（安装依赖 → Next 构建 → Playwright 浏览器 → 打包产物）。
- 启动脚本：`.zscripts/start.sh`（Next.js + Caddy :81 前台运行）。

### 4.2 访问方式

- 部署后通过平台分配的域名访问，`Caddyfile` 监听 `:81` 并反向代理到内部 `:3000`。
- 若平台健康检查指向 3000 以外的端口，请按平台指引调整。

### 4.3 服务端导出在 FC 上的注意事项

- 构建阶段已将 Chromium 安装进产物（`ms-playwright/`），运行时通过 `PLAYWRIGHT_BROWSERS_PATH` 引用。
- FC 沙箱如缺少系统库，可在构建脚本中（`build.sh` 的 `--with-deps` 段）或运行时镜像中补齐。
- 若 FC 环境无法运行 Chromium，**前端会自动回退 html2canvas 导出**，功能不会完全不可用（见 [第 5 节](#5-服务端导出playwright说明)）。

---

## 5. 服务端导出（Playwright）说明

应用提供两种导出方式：

| 方式 | 说明 | 依赖 |
| --- | --- | --- |
| **服务端导出（默认）** | `POST /api/export`，Playwright 无头 Chromium 真实渲染并截图，质量最高 | 需安装 Chromium + 系统库 + 中文字体 |
| **前端导出（兜底）** | html2canvas-pro 在浏览器内截图 | 无需额外依赖 |

前端调用逻辑：优先服务端导出，失败自动回退前端导出，用户无感知。

### 5.1 安装 Chromium

```bash
bunx playwright install chromium --with-deps
```

### 5.2 中文字体 / emoji

服务端截图中文/emoji 依赖系统字体，建议在部署镜像中安装：

```bash
# Debian/Ubuntu
apt-get install -y fonts-noto-cjk fonts-noto-color-emoji
# 或使用思源黑体等
```

### 5.3 验证导出 API

```bash
curl -X POST 'http://localhost:3000/api/export?scale=2&name=测试卡片' \
  -H 'Content-Type: application/json' \
  -d '{
    "brand":"洛克王国",
    "title":"远行商人今日资源",
    "dateLabel":"2026年8月9日 · 周日",
    "timeStart":"08:00",
    "timeEnd":"20:00",
    "panelTitle":"今日资源",
    "feedbackText":"写下你的建议",
    "resources":[{"id":"1","category":"资源一","name":"魔力果","quantity":"6000","unit":"个","icon":"🍎","iconType":"emoji"}]
  }' \
  -o card.png
```

成功则得到 880×1320 的 PNG。

---

## 6. 环境变量一览

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `3000` | Next.js 监听端口 |
| `HOSTNAME` | `0.0.0.0` | 服务监听地址 |
| `DATABASE_URL` | `file:/app/db/custom.db` | Prisma 数据库连接（可选） |
| `EXPORT_BASE_URL` | 无 | 服务端导出时 Playwright 访问的本服务地址。**部署在自有域名下建议配置**（如 `https://your-domain.com`） |
| `PLAYWRIGHT_BROWSERS_PATH` | `/app/ms-playwright` | Playwright 浏览器目录（部署脚本已处理，一般无需设置） |
| `NEXT_TELEMETRY_DISABLED` | `1` | 关闭 Next 遥测 |

> 🔒 **安全说明（SSRF 防护）**：`/api/export` 对请求 `Host` 头做白名单校验（`localhost` / `127.0.0.1` / `*.cnb.cool`），其余一律回退到 `127.0.0.1:PORT` 的本地地址，防止恶意 Host 头被用来探测内网。自有域名部署时请配置 `EXPORT_BASE_URL`，否则 Playwright 会通过 `127.0.0.1` 访问本服务（功能正常，但请确保本服务监听在 127.0.0.1 可达的地址上）。

---

## 7. Caddy 反向代理

默认 `Caddyfile` 监听 `:81`：

```caddyfile
:81 {
    @transform_port_3000 {
        query XTransformPort=3000
    }
    handle @transform_port_3000 {
        reverse_proxy localhost:3000 { ... }
    }
    handle {
        reverse_proxy localhost:3000 { ... }
    }
}
```

- 默认将请求代理到内部 `localhost:3000`。
- 支持 `?XTransformPort=3000` 显式指定端口（**仅限白名单端口**，已限制为 3000，防止开放内网任意端口）。

如需修改监听端口或代理目标，直接编辑 `Caddyfile` 后重启即可。

---

## 8. 常见问题排查

### Q1：导出图片是默认卡片 / 内容没变

- 可能原因：数据注入竞态（旧版本 Bug）。
- 本版本已修复：服务端会先 `waitForFunction` 等待注入接口就绪，再注入并校验 `__CARD_DATA_SNAPSHOT` 与请求数据一致，不一致会中止导出并报错。
- 若仍异常，请查看服务端日志中 `[/api/export]` 相关报错。

### Q2：服务端导出报错 `browserType.launch: Executable doesn't exist`

- 原因：没有安装 Playwright Chromium。
- 解决：
  ```bash
  bunx playwright install chromium --with-deps
  ```
  或确认运行时 `PLAYWRIGHT_BROWSERS_PATH` 指向正确的浏览器目录。

### Q3：服务端导出图片中文变「方块」

- 原因：运行环境缺少中文字体。
- 解决：安装 `fonts-noto-cjk`（及 `fonts-noto-color-emoji`），详见 [第 5.2 节](#52-中文字体--emoji)。

### Q4：前端能打开，但导出走的是前端回退

- 说明服务端 `/api/export` 不可用（未装浏览器 / 系统依赖缺失 / 端口不通）。
- 前端会自动回退 html2canvas，功能不受影响；如需服务端高清导出，按上述方法补齐环境。

### Q5：`/api/export` 报 500 `服务端导出失败：...`

- 查看服务端日志确认具体原因（浏览器缺失 / 超时 / 数据注入失败等）。
- 常见：首次请求超时（开发模式编译慢）——重试一次即可。

### Q6：部署在自有域名，导出时 Playwright 访问不到页面

- 配置 `EXPORT_BASE_URL=https://你的域名`，让 Playwright 从公网可达的地址访问渲染页；或确保服务监听地址对 `127.0.0.1` 可达。

---

## 附：构建产物结构

```
部署包（tar.gz 解压后）
├── next-service-dist/     # Next.js standalone 产物（server.js + .next + public）
├── ms-playwright/         # Playwright Chromium 浏览器（构建时安装）
├── db/                    # SQLite 数据库（可选）
├── python-runtime/        # Python 运行时（如项目有 Python 依赖）
├── mini-services-dist/    # mini-services 产物（如有）
├── Caddyfile              # Caddy 反向代理配置
└── start.sh               # 启动脚本（主进程为 Caddy）
```
