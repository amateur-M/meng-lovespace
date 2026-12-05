# 新会话恢复上下文 · LoveSpace

> **读我优先**：新建会话窗口时先读本文件，再按下方 SOP 拉取所需文档。
> **权威源**：本目录 `lovespace-memory/` 是唯一进 Git、可跨会话/跨设备共享的上下文源；`.workbuddy/memory/` 是工具自动维护的本地工作记忆（被根 `.gitignore` 忽略），仅作补充。两者冲突时**以本目录为准**。

## 一、30 秒速览

| 项 | 当前值（2026-12-05，会话 J 后） |
|---|---|
| 仓库 | 根目录 `meng-lovespace` 为**唯一 Git 仓库**；工作分支 `refactor/ui-v2`，`main` 保持 `c4283b5` 作回滚基线；`origin` = `https://github.com/amateur-M/meng-lovespace.git` |
| 最近提交 | `refactor/ui-v2` 已同步至 `origin/refactor/ui-v2` @ `5d4776b`（P0–P6 + 2026-12-05 功能迭代/缺陷修复，`git ls-remote` 已复核）；本地 `main` @ `c4283b5` 未推送，`origin/main` 仍 `0d92c2d`。关键提交：`bc555b2`（AI 多模态）、`fadb4b9`（自建日历）、`a91da78`（自建下拉）、`ab3914e`（修改密码）、`ec2754e`/`2da66eb`/`69a41e9`（会话 J 四项修复） |
| 产品 | LoveSpace 情侣向全栈应用：认证 / 情侣绑定 / 时间轴 / 相册 / 私信 / 共同计划 / 纪念日 / AI 能力 / admin 后台 |
| 当前主线 | 重构 P0–P6 已全部落地（antd 归零、24 路由分包、主包 86 kB、lint 0、色值 0）；**2026-12-05 起进入功能迭代期**：日期组件重设计、相册轮播、照片墙随机抽样、修改密码、下拉组件重设计、照片拍摄地点已交付 |
| 下一步 | ① 连后端端到端冒烟（修改密码 40020/40021、照片墙抽样、日历上翻/跟随滚动、问答单回复、弹窗尺寸、幻灯片、下拉键盘/搜索、拍摄地点）；② 补齐**缺失的根目录 `docker-compose.yml` 与 `env.example`**（当前仓库只有后端/前端 Dockerfile、前端 nginx.conf、前端 `.env.example`）；③ 逐页视觉留档、单测与 CI。见 [TODO.md](./TODO.md) 第一/四节 |
| 交互组件 | `ui/Select.tsx` / `ui/DatePicker.tsx` 均为**自建浮层**（零第三方日历/下拉库）；DatePicker 弹层 portal 到 body + fixed 定位（空间不足上翻、视口 clamp、跟随滚动），在 overflow-hidden 卡片/弹窗/页面底部均不被截断；嵌套弹窗 ESC 走捕获阶段层级关闭，只关最内层 |
| 执行口径 | antd 已移除（`src` 内 import 归零，仅注释提及）；`no-restricted-imports` 已全局生效。单测与 CI 是唯一未落地的 P6 项 |
| 设计基准 | `lovespace-ui/index.html`（13 个 1440×960 画板）+ `lovespace-ui/变量信息.json` |
| 后端契约 | 重构冻结基线 **73** 个唯一 `/api/v1` 端点；2026-12-05 业务新增修改密码 `PUT /api/v1/user/profile/password`，现 **74** 个（已按 `services/` 字符串复核）。另有 WS `/ws/chat`、SSE `chat/stream`、分片上传 |

## 二、新会话 SOP（按顺序读，不必一次全加载）

1. **本文件** — 拿到当前状态与不可违背的约束。
2. **[CHANGELOG.md](./CHANGELOG.md)** — 看上次会话之后改了什么。
3. **[TODO.md](./TODO.md)** — 看现在该做什么、做到哪一步。
4. **[INDEX.md](./INDEX.md)** — 按具体任务路由到领域文档（后端 RAG、部署、结构、编码规则等）。
5. **仅当任务是前端 V2 重构**：再读 **[FRONTEND_REFACTOR_V2_CHECKLIST.md](./FRONTEND_REFACTOR_V2_CHECKLIST.md)**（120 条逐文件处置 + P0–P6 门禁 + D1–D6 决策 + 第 1.1/1.2 节实测记录）。

> **会话结束写回**：产生实质改动 → 追加 `CHANGELOG.md`；待办变化 → 更新 `TODO.md`；决策变化 → 更新 `decisions.md`、本文件与重构清单；阶段完成 → 更新 `TODO.md` 阶段看板。

### 开场指令模板（可直接复制给新会话）

新会话看不到旧对话，**不要只说「继续上次」**。把下面这段作为新会话的第一条消息发出（按场景替换【本次任务】）：

```text
【项目】D:/Projects/myself-projects/meng-lovespace（LoveSpace 情侣空间全栈项目）

【第一步：恢复上下文，先别动手】
请按顺序读以下文件，不要一次加载全部文档：
1. lovespace-memory/SESSION_BOOTSTRAP.md
2. lovespace-memory/CHANGELOG.md（只看最近一次会话）
3. lovespace-memory/TODO.md
4. lovespace-memory/INDEX.md（只用于按任务路由）

读完后先用 5 行以内复述：当前主线、当前阶段与下一步、不可违背的约束、
当前未提交的改动。在我确认之前，不要修改文件、不要建分支、不要提交。

【权威源】lovespace-memory/ 随 Git 提交，是唯一权威上下文源；
.workbuddy/memory/ 是本地工作记忆（被 .gitignore 忽略），冲突时以前者为准。

【本次任务】
（写这次要做什么，例如：执行 P2 / 只恢复上下文等我安排 / 处理后端某个问题）

【结束写回】
完成后追加 CHANGELOG.md、更新 TODO.md 的勾选与阶段看板；
若决策变更，同步 SESSION_BOOTSTRAP.md 与 FRONTEND_REFACTOR_V2_CHECKLIST.md。
```

**极简版**（日常够用）：

```text
先读 lovespace-memory/SESSION_BOOTSTRAP.md，按其中的 SOP 恢复上下文，
复述当前状态后等我下指令；权威源以 lovespace-memory/ 为准。
```

**按场景改【本次任务】那一句**

| 场景 | 改写 |
|---|---|
| 只想确认状态 | 「仅恢复并复述，等我下指令前不要动手」 |
| 继续重构 | 「P0–P6 已完成，按 TODO.md 第一节确认当前迭代任务，按清单对应章节执行，遇到门禁停下汇报」 |
| 后端 / RAG / 部署等非重构任务 | 「按 INDEX.md 路由到对应文档，不必读 FRONTEND_REFACTOR_V2_CHECKLIST.md」 |
| 换设备或团队协作者 | 追加「文档随 Git 同步，以仓库当前版本为准，不要依赖本地 .workbuddy/memory/」 |

**四个坑**：① 项目绝对路径别省，新会话 cwd 可能不同；② 别一次读全（`FRONTEND_REFACTOR_V2_CHECKLIST.md` 498 行、`RAG_PHASED_OPTIMIZATION.md` 838 行，`progress.md` 已精简为现状摘要）；③ 别省「先复述再动手」——确认当前分支、远端同步状态与工作区改动；④ 别忘写回约定，否则 `CHANGELOG.md` / `TODO.md` 会过期，下次会话恢复到旧状态。

## 三、当前主线：前端 V2 重构

### 用户已确认的四项决策（不可自行推翻）

| 项 | 决策 |
|---|---|
| Ant Design | **完全移除**，UI 全部自建 + Tailwind 3，零 UI 组件库 |
| 框架版本 | **维持** Vite 5 / React 18 / TypeScript 5.9 / Tailwind 3，不升级 |
| 迁移方式 | **新分支重写**（`refactor/ui-v2`），后端契约冻结 |
| 范围 | 不动后端、不加业务功能、不发明无设计稿页的新视觉语言、不做移动端专属视觉 |

### D1–D6 终版（详见清单第 8 节）

- **D1 图标**：从设计稿 SVG 规范化自建 `design/icons.ts` + `Icon.tsx`（24×24 / `currentColor`），零图标库。
- **D2 服务端状态**：`@tanstack/react-query@^5`；zustand 仅存纯客户端状态；不做乐观更新；WS/SSE 用 `setQueryData` 同步。
- **D3 响应式**：桌面优先，验收 1440×960、最低 1280；<1280 横向滚动只读降级，**移除现有 6 档响应式导航**。
- **D4 无设计稿页**：`/emotion` 与 11 个 admin 路由（8 CRUD + 仪表盘/登录/无权限）按同一 token 重绘，只验功能；不设 `/legacy/*`。
- **D5 字体**：`@fontsource/noto-sans-sc` + `@fontsource/outfit` 本地自托管（OFL-1.1），移除 Google Fonts CDN。
- **D6 表单**：自建 `useForm` + dayjs，不引入 RHF/zod/日历/下拉库。**2026-12-05 演进（用户需求）**：`ui/DatePicker.tsx` 重写为自建日历弹层、`ui/Select.tsx` 重写为自建下拉浮层——「零第三方库」结论不变，「用原生控件 / 不自建下拉浮层」作废，见清单第 8 节附注。

**最终依赖**：移除 `antd`、`@ant-design/cssinjs`；仅新增 1 个数据层包 + 2 个字体包；保留 `react-router-dom` / `zustand` / `axios` / `dayjs` / `echarts`。

## 四、不可违背的约束

1. **后端契约冻结**：`services/` 与 `types/` 在 P0 单独提交，之后禁止改端点字符串、请求体与响应字段解析。
2. **单仓库**：只在根目录 `meng-lovespace` 提交；**不要**在 `lovespace-*` 子目录 `git init` / `git submodule add`，否则父仓库会重新识别为嵌套仓库。三个原子仓库 `.git` 已移至工作区外 `D:/Projects/myself-projects/.meng-lovespace-git-backup-20261109`（含完整历史，可移回恢复）。
3. **token 单一来源**：`lovespace-ui/变量信息.json` → `scripts/gen-tokens.mjs` → `design/tokens.css` / `tokens.ts` → Tailwind `theme.extend`；禁止新增硬编码色值（`npm run check:colors` 校验）。主色 `#E3789C`、深玫瑰 `#C95980`、奶油白 `#FCF7F7`、深墨 `#2E2629`；间距基数 8；卡片圆角 24 / 按钮 50 / 输入 16；Noto Sans SC + Outfit。**设计稿 `00 规范` 文案色值比 JSON 差 1 个色阶，一律以 JSON 为准**。图标唯一来源 `scripts/extract-icons.mjs` → `design/icons.ts`。
4. **设计稿解析方式**：中文文案在 `data-pagx-text` 属性，图层名在 `data-name`，坐标在 `data-page-offset`；span 内是 PUA 字形，直接读文本会乱码。
5. **布局基准**：固定 240px 侧栏 + 64px 顶栏 + 48px 页边距、无 Footer；9 项主导航，含「个人中心」、不含「情感洞察」。

## 五、目录与关键事实

| 目录 | 内容 |
|---|---|
| `lovespace-backend/` | Spring Boot 3.4.x 多模块 Maven（Java 21）：`lovespace-common` / `lovespace-user` / `lovespace-ai`；接口前缀 `/api/v1` |
| `lovespace-frontend/` | React 18 + Vite 5 + TS 5.9 + Tailwind 3 + Zustand 4 + TanStack Query 5 + axios + ECharts；零 UI 组件库（antd 已移除）。结构：`app/`（router/providers/ErrorBoundary/navigation）、`components/{ui,common,layout,feature}`、`design/`、`hooks/`、`lib/`、`pages/{album,chat,plan,loveqa,admin}`、`services/`、`stores/`、`styles/`、`types/`、`utils/` |
| `lovespace-memory/` | 本目录：项目上下文文档（进 Git） |
| `lovespace-ui/` | 设计稿与 token 源文件（无独立仓库） |

**已知风险 / 前置条件**

- 门禁已在当前 HEAD（`5d4776b`）复验：`npm run build` 通过（12.62s，主包 86.93 kB / ECharts 独立 1,036 kB）、`npm run lint` 0 problem、`npm run check:colors` 新增色值 0。`npm ci` 在本环境需临时指定 npmjs registry（lock 中仍有指向 npmmirror 且返回 400 的 tarball），详见清单第 1.1 节。
- P2–P6 已全部被页面消费：`components/ui/*`、`common/*`、`hooks/*`、`design/tokens.*` / `icons.ts`、`lib/{ws,sse,env,format,api,token,queryKeys}.ts`、`app/{router,ErrorBoundary}.tsx`、`components/layout/*` 均已接入。服务端列表统一走 TanStack Query，Zustand 仅留 `authStore` 与 `coupleStore` 的客户端状态；上传逻辑在 `services/mediaChunkUpload.ts`，后台列表在 `AdminCrudPage`。
- 后端仅有 8 个 admin CRUD 路由，`configs.tsx` 有 9 份配置（问答文档/会话双 Tab）；`/emotion` 与 `/showcase` 为额外路由。`/showcase` 仍保留作开发验收页，是否删除待定。字体产物中 8 个 woff 为 Fontsource 双格式声明的冗余产物，浏览器只请求 woff2。
- 本机 `HTTP_PROXY` / `HTTPS_PROXY` 会让 `127.0.0.1` 请求返回 502；本地验收用 `curl --noproxy '*' http://localhost:5173/...`，无头浏览器加 `--no-proxy-server`。
- 401 由 `services/http.ts` 统一清 token + `queryClient.clear()` + 跳转；WS `lib/ws.ts` + `useChatSocket` 已带指数退避与卸载清理，SSE `lib/sse.ts` + `useSseChat` 带 `AbortController` 与 `reset()`。仍未处理：token 刷新机制。
- 图标全部来自 `design/icons.ts`（45 个），无图标库依赖；D1 实现口径为「按画板语义重绘 13 个描边图标」（设计稿为多图层组合，单层 path 提取会得到碎片）。
- **部署文件缺口**：仓库未跟踪根目录 `docker-compose.yml` 与 `env.example`；现有 `lovespace-backend/Dockerfile`、`lovespace-frontend/Dockerfile`、`lovespace-frontend/nginx.conf` 与 `.env.example`。部署前需自行补齐编排文件，`DEPLOYMENT.md` 只描述参考结构。
- 后端 `lovespace-user/src/main/resources/application.yml` 含明文数据库凭据，已随 `0d92c2d` 进入 Git 历史；若仓库公开需脱敏并清理历史（**具体值不在本目录记录**）。
- 设计稿图片均为渐变占位块，真实照片待产品提供；清单中按占位实现，不视为还原缺陷。

## 六、文档地图

| 文件 | 作用 |
|---|---|
| **SESSION_BOOTSTRAP.md** | 本文件：新会话入口、状态快照、约束 |
| **CHANGELOG.md** | 改动记录（时间倒序，append） |
| **TODO.md** | 待办追踪、阶段看板、续接点 |
| **INDEX.md** | 按任务路由到全部领域文档 |
| **FRONTEND_REFACTOR_V2_CHECKLIST.md** | 前端 V2 重构终版清单（唯一任务权威源） |
| `decisions.md` / `progress.md` / `goals.md` / `blockers.md` | 架构决策 / 当前进度 / 目标 / 环境依赖 |
| `PROJECT_STRUCTURE.md` / `CODING_RULES.md` / `DEPLOYMENT.md` | 目录与 API 速查 / 编码规则 / 部署参考（注意根目录编排文件缺失） |
| `love-qa-rag.md` / `RAG_OPTIMIZATION.md` / `RAG_PHASED_OPTIMIZATION.md` | 恋爱问答 RAG 现状 / 已落地优化 / 后续阶段计划 |
| `LOVE_MEMORY_RAG.md` / `TRAVEL_PLANNER_AGENT.md` | **未实施的设计/计划**：情侣记忆库 / 行程规划 Agent |
