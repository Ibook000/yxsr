# 洛克王国 · 远行商人今日资源生成器 — 工作记录

## 项目当前状态描述

一个复古魔法风格的「洛克王国 · 远行商人今日资源」图片生成器 Web 页面。用户可在左侧编辑器自定义日期、时间段、标题、反馈语及资源列表（分类/物品名/数量/单位/emoji 图标），右侧实时预览商人资源卡片，支持一键导出高清 PNG 与复制到剪贴板，方便分享到社区。

**技术栈**：Next.js 16 + TypeScript + Tailwind CSS 4 + shadcn/ui + html2canvas-pro。

**当前阶段**：核心功能已完成并通过 agent-browser 端到端验证，页面渲染正常、实时编辑生效、导出 PNG 质量优秀（880×1320 RGBA，660KB）。Lint 通过，dev server 正常运行于 3000 端口。

---

Task ID: 1
Agent: 主 Agent (Z.ai Code)
Task: 完成远行商人资源生成器的首版全部开发

Work Log:
- 使用 VLM 分析用户上传的两张素材图：图一为绿幕商人素材（角色+帽子+椅子装饰+面部特写），图二为目标设计（夜空背景+金边面板+资源列表+商人角色）。
- 编写 `scripts/process_merchant.py`，用 Pillow 对素材图做色度键控去绿幕 + 裁剪主体角色 + 边缘平滑，输出 `public/merchant.png`（515×695 透明 PNG）。VLM 验证抠图干净、角色完整。
- 安装 `html2canvas-pro@2.3.3`（替代原版 html2canvas，因原版不支持 Tailwind v4 的 oklch/lab 颜色函数，会报 "Attempting to parse an unsupported color function lab" 错误）。
- 在 `globals.css` 追加完整商人卡片样式（全部使用 hex/rgb 颜色保证 html2canvas 兼容）：夜空渐变背景、星云光晕、新月、闪烁星星、金色魔法尘、四角金色花纹 SVG、金边面板、资源列表项、时间徽章、反馈区。
- 创建 `src/lib/merchant-data.ts`：类型定义、默认数据、emoji 图标库（24 个复古魔法风）、确定性星星/魔法尘位置生成器。
- 创建 `src/components/merchant/merchant-card.tsx`：导出目标卡片组件，CSS Grid 布局（grid-template-rows: auto auto 1fr auto）。
- 创建 `src/components/merchant/editor-panel.tsx`：编辑器面板，支持编辑品牌/标题/日期/时间段/反馈语，资源列表增删改查、上下移动、emoji 选择。
- 重写 `src/app/page.tsx`：双栏 Grid 布局（编辑器 + 预览），集成 html2canvas-pro 导出（scale:2 → 880×1320）与剪贴板复制，sonner toast 反馈，sticky footer。
- 更新 `layout.tsx`：中文标题、添加 SonnerToaster。
- 修复两个 bug：① forwardRef 未使用 ref 参数告警 → 简化为 memo；② emoji 列表重复 key（🔮 重复）→ 替换为 🔥。
- 调整商人角色定位：从面板内移至卡片根级，定位右下角空白区，footer 增加 padding-right，确保 4 个资源数量与提交按钮不被遮挡。
- agent-browser 端到端验证：桌面端渲染、移动端响应（390px 缩放 0.82）、实时编辑（改日期+换图标生效）、导出 PNG（660KB，VLM 确认质量优秀无异常）。

Stage Summary:
- 产出文件：`public/merchant.png`、`scripts/process_merchant.py`、`src/lib/merchant-data.ts`、`src/components/merchant/merchant-card.tsx`、`src/components/merchant/editor-panel.tsx`、`src/app/page.tsx`（重写）、`src/app/globals.css`（追加卡片样式）、`src/app/layout.tsx`（更新）。
- 关键决策：使用 html2canvas-pro 解决 oklch 兼容问题；卡片用真实 border + inset box-shadow（非外层 box-shadow）确保导出时金边不被裁剪；星星位置用确定性伪随机保证导出分布美观。
- 验证结果：Lint 0 error；dev server 200；导出 PNG 880×1320 RGBA 渲染完美；移动端/桌面端均正常。

## 当前目标 / 已完成的修改 / 验证结果

- ✅ CSS Grid 布局（卡片内部 grid-template-rows + 编辑器/预览双栏 grid）
- ✅ 复古魔法风视觉（夜空渐变+星月+金色花纹+羊皮纸面板）
- ✅ 可编辑日期/时间/资源列表，实时预览
- ✅ html2canvas-pro 一键导出 PNG + 复制剪贴板
- ✅ 响应式（移动端缩放卡片）
- ✅ agent-browser 端到端验证通过

## 未解决问题或风险，建议下一阶段优先事项

1. **剪贴板复制在无头浏览器未实测**：navigator.clipboard.write 需 HTTPS 或 localhost，部分浏览器需用户手势；建议下阶段在真实环境验证。
2. **字体依赖系统 CJK Serif**：未引入 Web 字体（如思源宋体），不同设备渲染可能略有差异；可考虑 next/font 引入但需网络。
3. **emoji 在 html2canvas 中渲染依赖系统 emoji 字体**，部分 Linux 服务器可能无彩色 emoji；导出环境差异需注意。
4. **下一阶段可扩展**：
   - 多套主题切换（不同夜空配色/边框样式）
   - 资源模板预设（一键加载常见资源组合）
   - 历史记录/本地存储（localStorage 保存配置）
   - 卡片尺寸/比例可调
   - 商人角色可选不同素材

---
Task ID: 2
Agent: 主 Agent (Z.ai Code)
Task: 用户上传了一张已去背景的商人素材图（微信图片_...rmbg_副本.png），要求替换掉之前用 Python 抠图的版本

Work Log:
- 检查新素材：/home/z/my-project/upload/微信图片_20260808190707_464_14.jpg-rmbg_副本.png，896×1195 RGBA，已去背景，主体完整但下方留白多。
- 编写 scripts/process_merchant_v2.py：清理半透明噪点（alpha<30 置零）+ despill 残留绿色边缘（g 明显大于 r/b 时压低 g 通道）+ 自动 bbox 裁剪透明留白 + GaussianBlur 0.5 边缘平滑。
- 输出 public/merchant.png：611×706（比旧版 515×695 更宽，包含完整椅子）。
- VLM 验证新素材：商人完整（含帽子+椅子）、边缘干净无绿幕残留。
- agent-browser 重载页面 + VLM 验证：新商人在卡片右下角完整显示、不遮挡资源数量与按钮、比例协调、边缘干净。
- 测试导出：删除旧导出文件后重新导出，642KB PNG，VLM 确认商人角色完整清晰渲染，整体质量优秀。

Stage Summary:
- 商人素材已替换为用户提供的去背景版本（含完整椅子），处理脚本升级为 process_merchant_v2.py（增强 despill）。
- 无需改动卡片 CSS，现有宽度 152px 适配新素材良好。
- 导出验证通过，642KB 高清 PNG。

---
Task ID: 3
Agent: 主 Agent (Z.ai Code) - 定时 webDevReview 第1轮
Task: QA 测试当前状态，并自主推进新功能开发（更多样式细节 + 更多功能）

Work Log:
- 读取 worklog.md 了解前两轮进展：核心功能完成、商人素材已替换为去背景版本。
- agent-browser QA 测试：桌面端 1440×900 打开页面，控制台无错误，dev server 200 正常，导出功能正常（642KB PNG）。项目状态稳定，无 bug。
- 拆解本轮 todo：① localStorage 持久化 ② 资源模板预设 ③ 视觉增强（光球/缎带/纹理/hover动效）④ 卡片缩放控制。

**新功能1：localStorage 自动持久化**
- 在 merchant-data.ts 新增 saveData/loadData/clearData/saveScale/loadScale 工具函数，key 为 `luoke-merchant-data-v1` 和 `luoke-merchant-scale-v1`。
- page.tsx 初始值用 loadData() 优先读取，useEffect 防抖 500ms 自动保存，saved 标记 1.5s 淡出。
- 重置按钮调用 clearData() 清除存档。
- 验证：修改为周末特惠5项+超大缩放后刷新，配置完整保留（5项资源+1.2x缩放）。

**新功能2：资源模板预设（6套）**
- merchant-data.ts 新增 PRESETS 数组：日常资源/周末特惠/节日限定/战斗补给/魔法材料/空白模板。
- editor-panel.tsx 顶部新增「资源模板」section，2列网格卡片，hover 上浮+金色光晕，点击一键替换资源列表。
- 每个预设含 emoji 图标、名称、描述。

**新功能3：卡片缩放控制（5档）**
- merchant-data.ts 新增 SCALE_OPTIONS：紧凑0.8/小0.9/标准1/大1.1/超大1.2。
- editor-panel.tsx 底部新增「卡片缩放」section，胶囊形按钮组，激活态金色渐变。
- page.tsx 预览容器 transform: scale(calc(var(--card-scale) * ${scale}))，导出尺寸不变（始终440×660→880×1320）。
- 缩放选择持久化到 localStorage。

**新功能4：视觉增强（更多样式细节）**
- 飘浮魔法光球：buildOrbs() 生成6个彩色光球（金/紫/粉/青/橙），mc-float 8s 漂浮动效，radial-gradient 柔和发光。
- 顶部金色缎带装饰：mc-ribbon 横向渐变金线，两端金色圆点光晕。
- 羊皮纸纹理：mc-parchment-texture 多层 radial-gradient 噪点，mix-blend-mode: multiply，覆盖资源面板。
- 资源项左侧金色色条：mc-res-item::before 竖向渐变金条。
- 资源项闪光扫过：mc-res-item::after skewX 光带，mc-shine 5s 动画。
- 资源图标高光点：mc-res-icon::after 白色椭圆高光。
- 编辑器预设卡片：mc-preset-card hover 上浮+金色径向光晕。
- 缩放按钮组：mc-scale-group 胶囊形，mc-scale-btn 激活态金色渐变。
- 持久化指示徽章：mc-save-badge 绿色圆点+"已自动保存"。

**新功能5：批量操作**
- editor-panel.tsx 资源列表底部新增「复制末项」「清空全部」按钮。

**验证结果：**
- Lint 0 error 通过。
- agent-browser 测试：控制台无错误，6个预设卡片渲染正确，点击「周末特惠」加载5项资源，点击「超大」卡片放大，刷新后配置保留。
- 导出测试：标准缩放下导出 673KB PNG，880×1320，VLM 确认飘浮光球/金色缎带/左侧色条/图标高光/羊皮纸纹理/5项资源全部正确渲染。
- 重置测试：点击重置回到默认4项，localStorage 被清除。
- 移动端 390px 测试：布局正常无溢出。

Stage Summary:
- 新增文件：无（全部在现有文件扩展）。
- 修改文件：src/lib/merchant-data.ts（+PRESETS/SCALE_OPTIONS/save/load/clear/buildOrbs）、src/components/merchant/merchant-card.tsx（+orbs/ribbon/parchment-texture）、src/components/merchant/editor-panel.tsx（+预设区/缩放区/批量操作）、src/app/page.tsx（+localStorage/缩放/orbs/saved徽章）、src/app/globals.css（+orb/ribbon/parchment/preset/scale/badge 样式）。
- 功能数从 4 增至 9（+localStorage/预设/缩放/光球/批量操作）。
- 视觉细节从 8 增至 14（+光球/缎带/纹理/色条/闪光/高光/预设hover/缩放激活态）。
- 所有新功能通过 agent-browser 端到端验证，导出 PNG 质量优秀。

## 未解决问题或风险，建议下一阶段优先事项

1. **超大缩放(1.2x)时卡片可能遮挡导出按钮**：当前用 sticky 布局，超大卡片高度增加可能覆盖下方按钮。已通过滚动到按钮可解决，但建议下阶段给预览容器加 max-height + overflow 或调整 sticky 逻辑。
2. **剪贴板复制在无头浏览器仍未实测**：navigator.clipboard.write 需用户手势+HTTPS。
3. **字体仍依赖系统 CJK Serif**：未引入 Web 字体，可考虑 next/font 引入思源宋体。
4. **下一阶段可扩展**：
   - 多主题切换（夜空/晨曦/暗红等不同配色方案）
   - 撤销/重做（Undo/Redo 历史栈）
   - 资源项拖拽排序（@dnd-kit 已安装）
   - 导出格式选项（PNG/JPG/带白底版本）
   - 卡片尺寸可调（如方形/竖版/横版）
   - 更多商人角色素材可选
   - 资源数量单位智能补全

---
Task ID: 4
Agent: 主 Agent (Z.ai Code) - 用户需求
Task: ① 资源图标支持上传自定义图片 ② 修复导出瑕疵（数量单位截断、部分emoji异常）

Work Log:
- 用 VLM 详细检查当前导出 PNG，确认两个真实瑕疵：① 数量单位文字（个/颗/轮/枚）与边框重叠/截断（"1000颗"的"颗"只显示左半）；② 部分资源 emoji 色彩表现不一致。
- 诊断根因：资源项用 `grid-template-columns: 38px 1fr auto`，auto 列宽在 html2canvas 计算时易偏差导致截断。

**修复1：数量单位截断**
- 重构资源项布局：`grid-template-columns: 38px 1fr 104px`，第三列固定宽度 104px。
- 数量区独立为 `.mc-res-qty-wrap`，固定 width:104px + text-align:right + padding-right:4px。
- 资源信息区独立为 `.mc-res-info`，min-width:0 + overflow:hidden。
- 增大整体右内边距 padding:7px 16px 7px 8px。
- 验证：4个资源数量单位全部完整显示，"1000颗"不再截断。

**新功能：资源图标支持上传自定义图片**
- 数据层 ResourceItem 新增 `iconType: "emoji" | "image"` 和 `iconImage?: string`(base64)。
- 用 sed 批量给所有预设/默认数据的 24 个资源项添加 `iconType: "emoji"`。
- loadData 兼容旧存档：无 iconType 时补全为 "emoji"。
- merchant-card.tsx 资源图标渲染：image 类型用 `<img className="mc-res-icon-img">`（object-fit:cover + border-radius:50%），emoji 用 `<span className="mc-res-emoji">`。
- editor-panel.tsx 图标区重构：新增圆形预览（mc-icon-preview，实时显示当前 emoji 或上传图片）、上传按钮（mc-upload-btn，金色渐变）、清除按钮（mc-clear-img-btn，切回 emoji）。
- 上传逻辑：FileReader.readAsDataURL 转 base64，限制 2MB，上传后 iconType 设为 image。
- emoji 选择点击时同步清除 iconImage 并切回 emoji 类型。
- 新增 CSS：mc-icon-preview / mc-res-icon-img / mc-res-emoji / mc-upload-btn / mc-clear-img-btn。

**修复2：导出图片加载**
- page.tsx 新增 waitForImages() 工具函数：导出前等待容器内所有 img（商人素材+上传图标）加载完成，3s 兜底超时。
- handleExport 和 handleCopy 都在 html2canvas 前调用 waitForImages，确保截图时图片就绪。

**验证结果：**
- Lint 0 error 通过。
- 上传测试：用 agent-browser 上传红色笑脸测试图到第一个资源，卡片预览正确显示自定义图片，其他3项仍为 emoji。
- 导出测试：646KB PNG，VLM 确认①第一个资源图标为上传的红色笑脸图片 ②其他3个 emoji 彩色正常 ③4个资源数量单位完整无截断 ④整体无异常。
- 持久化测试：上传的图片 base64 存入 localStorage，刷新页面后图标完整恢复。

Stage Summary:
- 修改文件：src/lib/merchant-data.ts（+iconType/iconImage 字段+loadData兼容）、src/components/merchant/merchant-card.tsx（图标条件渲染+数量区重构）、src/components/merchant/editor-panel.tsx（上传UI+逻辑）、src/app/page.tsx（+waitForImages）、src/app/globals.css（+固定列宽+图标图片样式+上传按钮样式）。
- 解决用户两个痛点：自定义图标上传 + 导出瑕疵修复。
- 导出质量经 VLM 确认无截断、无异常、图标完整。

---
Task ID: 5
Agent: 主 Agent (Z.ai Code) - 修 bug
Task: 修复 Hydration mismatch 错误（SSR/CSR 渲染不一致）

Work Log:
- 错误分析：报错 "Hydration failed because the server rendered text didn't match the client"，堆栈最后明确指出 `🌿` vs `🍎` 差异，根因是 useState 初始化时用 `if (typeof window !== 'undefined')` 读取 localStorage，导致 SSR 渲染 DEFAULT_DATA(🍎)，客户端渲染 localStorage 数据(🌿)，两者不一致。
- 另外堆栈里的 `data-dm-inline-stroke` 和 `style={{--dm-inline-stroke:"currentColor"}}` 属性差异是浏览器扩展注入的，非代码问题。
- 修复方案：① useState 初始值始终用 DEFAULT_DATA（保证 SSR/CSR 一致）；② 新增 hydrated 标记，useEffect 挂载后从 localStorage 读取覆盖；③ 自动持久化和缩放持久化的 useEffect 加 `if (!hydrated) return` 守卫，避免 hydration 完成前用默认值覆盖存档。
- 验证：lint 通过；agent-browser 重载后控制台无 hydration/mismatch 错误；修改日期为"2026年12月31日·跨年特辑"后刷新，数据完整保留，无报错。

Stage Summary:
- 修改文件：src/app/page.tsx（重构 useState 初始化 + hydrated 守卫）。
- 彻底解决 hydration mismatch，同时保留 localStorage 持久化功能。

---
Task ID: 6
Agent: 主 Agent (Z.ai Code) - 修 bug
Task: 修复持续的 Hydration mismatch 错误（第二次报错）

Work Log:
- 分析用户上传的报错文件（78KB），逐行检查差异。发现两类属性差异：
  1. **DarkReader 浏览器扩展注入的属性**：`data-dm-inline-stroke`、`--dm-inline-bgimage`、`--dm-inline-bgcolor` 等，这些是暗色模式扩展在 SSR HTML 到达后注入的，非代码问题，React 会自动 recover。
  2. **真实的代码差异——浮点数精度**：光球/星星/魔法尘的 style 数值，客户端是 `left: "32.44598765432099%"`（完整精度），服务端是 `left: "32.446%"`（四舍五入）。这是 React 19 SSR/CSR 对浮点数序列化精度不一致导致。
- 修复：将 buildStars/buildDust/buildOrbs 的返回类型从 `number` 改为 `string`，数值用 `toFixed(2)` 预先格式化为固定精度字符串（如 "32.45"），确保 SSR/CSR 序列化结果完全一致。
- 重构：抽取公共 `seededRand(seed)` 函数减少重复代码。
- 验证：lint 通过；agent-browser 重载后控制台无 hydration/mismatch 错误；导出 648KB PNG，VLM 确认星星/光球正常、4个资源数量单位完整、商人角色完整、整体无异常。

Stage Summary:
- 修改文件：src/lib/merchant-data.ts（Star/Orb 类型改为 string，数值 toFixed(2) 预格式化，抽取 seededRand）。
- 彻底消除真实的 hydration mismatch（浮点精度差异）。DarkReader 扩展注入的属性是浏览器扩展行为，无法从代码层完全避免，但属于 recoverable error 不影响功能。

---
Task ID: 7
Agent: 主 Agent (Z.ai Code) - 新功能
Task: 集成罗科工具箱商品数据源，每30分钟自动抓取更新

Work Log:
- 用户提供 Python 抓取脚本，数据源为 https://roco-toolkit-img.oss-cn-shenzhen.aliyuncs.com/merchant_data.json，返回 items/itemKeys/settledDate/settledHour/updateTime 等。
- 测试数据源可用，返回5件商品：调温球/残缺魔镜/适格钥匙/能力钥匙/神奇的蛋。

**后端 API 路由**
- 新建 src/app/api/merchant/route.ts：服务端 fetch 上游数据（避免 CORS），带 10 分钟内存缓存。
- 携带微信小程序 UA 和 Referer 头模拟合法请求。
- 数据转换：itemKeys 拆分为 商品名+时间戳，时间戳转北京时间，按商品名关键词匹配 emoji（果→🍎/晶→💎/卷轴→📜/魔镜→🪞/钥匙→🗝️/蛋→🥚/球→🔮 等）。
- 生成可直接使用的 generated 字段（MerchantData 格式），包含 brand/title/dateLabel/timeStart-timeEnd（基于 settledHour）/panelTitle/resources。

**前端集成**
- page.tsx 新增 handleSyncOnline：调用 /api/merchant，用 generated 数据覆盖当前配置，显示更新时间提示。
- 顶部头部新增「同步在线商品」按钮（金色渐变，带 RefreshCw 图标，同步中显示 spinner）。
- 预览列新增数据来源提示徽章（Cloud 图标 + "罗科工具箱 · 更新于 YYYY-MM-DD HH:mm"）。
- 移动端在预览栏右上角也加了同步按钮。
- 挂载后自动同步：如果用户没有 localStorage 存档，自动拉取一次在线数据填充。

**定时任务**
- 创建 cron job（每 30 分钟 fixed_rate=1800s）：调用 /api/merchant 刷新内存缓存，解析返回 JSON 报告商品列表变化，结果追加到 worklog.md。

**验证结果**
- Lint 通过。
- API 测试：返回 source/settledDate/updateTimeBeijing/items(5)/resources(5)/cached。
- agent-browser 测试：清除 localStorage 后刷新，5件在线商品自动填充到编辑器（调温球/残缺魔镜/适格钥匙/能力钥匙/神奇的蛋）。
- 导出测试：678KB PNG，VLM 确认5件商品+emoji 全部显示，反馈区显示"数据来源：罗科工具箱"，整体无异常。

Stage Summary:
- 新增文件：src/app/api/merchant/route.ts。
- 修改文件：src/app/page.tsx（+handleSyncOnline/+同步按钮/+更新时间提示/+自动同步）。
- 实现在线数据集成 + 30分钟自动刷新定时任务。
- 用户可随时点「同步在线商品」手动刷新，或刷新页面自动获取最新缓存。

---
Task ID: 8
Agent: 主 Agent (Z.ai Code) - 调整
Task: 移除「罗科工具箱 · 更新于 xxx」数据来源显示

Work Log:
- 移除预览栏的「罗科工具箱 · 更新于 {lastSync}」提示徽章（Cloud 图标 + 时间）。
- 移除同步成功 toast 里的更新时间，改为只显示「已同步 N 件商品」。
- 修改 API 的 generated.feedbackText：从「数据来源：罗科工具箱 · 每30分钟自动更新」改回中性「写下你的建议，提交后将帮助我们优化体验」。
- 清理未使用的 Cloud 图标导入和 lastSync 状态。
- 验证：清除 localStorage 重新同步后，页面和导出 PNG 均无「罗科工具箱」或「数据来源」字样，反馈区为中性提示语。

Stage Summary:
- 修改文件：src/app/page.tsx（移除徽章+toast时间+Cloud导入+lastSync）、src/app/api/merchant/route.ts（feedbackText 改回中性）。
- 数据来源不再对用户可见，同步功能保留（顶部「同步在线商品」按钮 + 30分钟定时任务）。

---
Task ID: 9
Agent: CodeBuddy - 新功能
Task: 纯前端图片导出方案（html2canvas 替换为 html-to-image SVG 矢量序列化）

背景与目标：
- 用户（ㅤibook）在 Issue #9 提出：想要「纯前端」的图片导出方案，并认为只有 Playwright 导出的图片才完美。
- 此前实现：服务端 Playwright 截图为主路径（依赖服务器资源、需启动 Chromium），前端 html2canvas-pro 仅作兜底（不支持 mix-blend-mode / filter / backdrop-filter，动画画面不确定）。
- 目标：纯前端导出达到「接近 Playwright」的高保真质量，Playwright 降级为兜底。

方案设计（src/lib/export-card.ts）：
1. 在离屏 iframe（opacity:0 + pointer-events:none + z-index:-1）中克隆 .merchant-card 节点；
2. 把页面全部样式表（Tailwind + 卡片样式）注入 iframe，保证与预览渲染一致；
3. 注入 `animation:none !important; transition:none !important` 冻结动画，让快照画面确定（与导出渲染页策略一致）；
4. 等待 iframe 内图片加载完成（含商人素材、用户上传图标）；
5. 用 html-to-image 的 toSvg 将卡片序列化为 SVG（矢量：四角花纹/渐变/内阴影/发光以矢量呈现，不依赖 Canvas 重绘算法），字体由 iframe 浏览器原生渲染（复用系统 CJK 字体），不重算排版不回退字体；
6. 栅格化到 Canvas（pixelRatio=2 → 880×1320 RGBA），生成 PNG Blob；
7. 增加透明像素校验（不透明区域占比 <50% 视为导出空白并报错）+ PNG 生成失败自动重试 3 次。

改造 page.tsx：
- exportViaClient 改为调用 exportCardAsBlob({ pixelRatio: 2 })（默认主路径）；
- exportViaServer（Playwright）降级为兜底；handleExport / handleCopy 均为「前端优先、服务端兜底」。
- 移除 waitForImages（原 html2canvas 用）与 html2canvas-pro 依赖；页脚文案改为「纯前端 SVG 导出」。

验证结果（Playwright + Chromium 真实浏览器端到端）：
- 点击「一键导出图片」成功下载 880×1320 RGBA PNG，控制台无错误；
- 图片质量分析：透明像素 0%，采样颜色 9413 种，左上角金色边框/商人/资源面板/标题均正常渲染；
- 与 Playwright 服务端导出逐像素对比：平均像素差 3.33 / 255，SSIM 0.9705，差异 95.5% 像素 <5；差异来源为 SVG 矢量 vs 位图截图的亚像素差异 + 动画帧位置不同（纯前端导出反而画面更确定）；
- 结论：纯前端导出质量已接近 Playwright，满足「纯前端 + 高保真」目标。

Stage Summary:
- 新增文件：src/lib/export-card.ts（纯前端高保真导出工具）。
- 修改文件：src/app/page.tsx（前端导出为主路径、服务端兜底）、README.md（导出策略/技术栈/实现要点）、worklog.md、src/app/layout.tsx（keywords）、package.json（-html2canvas-pro，+html-to-image）。
- 依赖变更：移除 html2canvas-pro@2.3.3，新增 html-to-image@1.11.13。
- 遗留：服务端 /api/export 与 /export/render 保留作为兜底，不删除。
