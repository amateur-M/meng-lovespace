# LoveSpace 前端 V2 重构 · 逐文件任务清单（终版）

> 版本：**终版 v1.0** — D1–D6 已全部确认并同步至全文（2026-11-09 18:25 定稿）
> 状态：**P0–P6 已全部执行**（2026-11-09；P0 `e77170f`/`b031660`、P1 `028851e`/`d129510`、P2 `26ac2ab`、P3 `49c15b7`/`52c9583`、P4 `5a51128`、P5 `6883a1d`、P6 `0c8c038`）。2026-12-05 追加功能迭代与缺陷修复，分支已同步 `origin/refactor/ui-v2` @ `5d4776b`；单测与 CI 仍未落地，见 1.3 节与 [TODO.md](./TODO.md)
> 基线：根目录 `meng-lovespace` @ `main`（`c4283b5`；前端源码内容同 `0d92c2d`）下的 `lovespace-frontend/`，120 个文件，`src` 12,661 行 / 57 个 `.tsx`
> 设计基准：`lovespace-ui/index.html`（13 个 1440×960 画板）+ `lovespace-ui/变量信息.json`

## 0. 已确认决策与边界

| 项 | 决策 |
|---|---|
| Ant Design | **完全移除**，UI 全部自建 + Tailwind 3 |
| 框架版本 | **维持** Vite 5 / React 18 / TypeScript 5.9 / Tailwind 3（不升级） |
| 迁移方式 | **新分支重写**，后端 `/api/v1` 契约冻结不动 |
| 后端 | 不改动。`auth/couple/album/timeline/plan/memorial/messages/ai/admin/media` 全部按现状对接 |
| D1–D6 | 已定稿，见第 8 节；全文相关章节均已按结论修订，无待定项 |

**原定范围（已执行）**：设计 token 体系、自建基础组件库、240px 侧栏 + 64px 顶栏布局壳、13 个画板页面重绘、数据层收敛、巨型页面拆分、分包与工程化补齐。

**边界（重构期）**：不改后端接口字段、不在重构中新增业务功能、不升级框架大版本、不为无设计稿页面发明新视觉语言（D4）、不做移动端专属视觉（D3）。2026-12-05 的功能迭代（自建日历/下拉、轮播、照片地点、修改密码等）属重构完成后的产品需求，见 CHANGELOG。

### 0.1 最终依赖清单（终版冻结）

| 类别 | 包 |
|---|---|
| 移除 | `antd`、`@ant-design/cssinjs`；隐式传递依赖 `@ant-design/icons`（22 个文件引用但未声明）随之消失 |
| 新增（运行时） | `@tanstack/react-query@^5`（D2）、`@fontsource/noto-sans-sc@^5.3`、`@fontsource/outfit@^5.3`（D5，均为 OFL-1.1） |
| 保留 | `react@18.3`、`react-dom`、`react-router-dom@6`、`zustand@4`、`axios`、`dayjs`、`echarts` |
| 明确不引入 | 任何 UI 组件库、图标库（`lucide-react` 等）、表单库（`react-hook-form`/`zod`）、日历库、CSS-in-JS、Query devtools 与 eslint 插件 |

> 兼容性已核实：TanStack Query v5 最低要求 React 18.0（基于 `useSyncExternalStore`），与 React 18.3 兼容；Fontsource 两个包通过 `unicode-range` 分片自托管，字体文件由 Vite 打包并指纹化。**「完全自建」约束作用于 UI 层，Query 与字体包属数据层/静态资源，不构成冲突。**

> 文档位置：本文件位于 `lovespace-memory/`，**随根目录唯一 Git 仓库纳入版本控制**（2026-11-09 从 `.workbuddy/memory/` 迁入）。新开会话先读 [SESSION_BOOTSTRAP.md](./SESSION_BOOTSTRAP.md)；改动记录见 [CHANGELOG.md](./CHANGELOG.md)，待办追踪见 [TODO.md](./TODO.md)。

---

## 1. 分支与提交策略

- [x] 在**根目录** `meng-lovespace`（唯一 Git 仓库，原分支 `main`）执行 `git checkout -b refactor/ui-v2`；`main` 全程不动，作为回滚基线。三个子仓库 `.git` 已于 2026-11-09 移出至工作区外备份，后续所有改动只在根目录提交。
- [x] 先 `npm ci` 建立**旧依赖基线**并跑一次 `npm run build` / `npm run lint`，结果记入第 1.1 节；随后按第 0.1 节调整 `package.json` 并 `npm install` 生成新 lock（P0 已实测；`antd` 移除延后至 P6，见第 1.1 节）。
- [x] 单一仓库：根目录 `meng-lovespace` 已将 `lovespace-frontend/` 的 120 个文件作为普通 blob 跟踪（父仓库 482 个跟踪文件全为 `100644`，无 gitlink），**无需二次提交**；禁止在子目录重新 `git init` / `git submodule add`，否则父仓库会重新识别为嵌套仓库。
- [x] 提交粒度：每个阶段一个提交；**契约层（`services/` + `types/`）在 P0 单独提交并冻结**（`b031660`），后续阶段禁止修改端点字符串、请求体与响应字段解析。
- [x] 每阶段结束打一次轻量 tag 或记 commit hash，便于逐阶段回滚（P0 两次 hash 见第 1.1 节）。

### 1.1 P0 基线实测与执行口径（2026-11-09）

**旧依赖基线（代码零改动时实测）**

| 项 | 结果 |
|---|---|
| 环境 | Node `22.22.2` / npm `10.9.7`；npm 全局 registry 为内网 `http://192.168.136.16:7001/` |
| `npm ci` | 直接执行失败：lock 中 391 个 tarball 全部指向 `registry.npmmirror.com`，`zustand-4.5.7.tgz` 返回 HTTP 400。改用 `npm ci --registry=https://registry.npmjs.org --replace-registry-host=always` 成功（**未修改 lock**） |
| `npm run build` | **通过**（`tsc -b` 无错误；Vite 23.37s；JS 2,664.46 kB / CSS 62.20 kB；仅 chunk >500 kB 警告） |
| `npm run lint` | **通过**（0 error / 15 个既有 `prettier/prettier` warning，集中于 AdminLayout / AILoveQA / AdminUsers / admin/messages） |

**P0 依赖执行口径（经用户确认，非 D1–D6 决策变更）**

- P0 仅**新增**第 0.1 节列出的 3 个运行时依赖；`antd` / `@ant-design/cssinjs`（及隐式 `@ant-design/icons`）**保留至 P6 再物理移除**。原因：53 个文件仍 import antd，P0 提前删除会使 `npm run build` 失败，与第 7 节 P0 门禁冲突；第 7 节本就把「删除 antd」列在 P6，P0 门禁仅校验 3 个新依赖版本。终态「完全移除 antd」不变。
- 实装版本：`@tanstack/react-query` 5.107.1、`@fontsource/noto-sans-sc` 5.3.1、`@fontsource/outfit` 5.3.0；新 lock 仅新增 54 行（4 个包条目，来源 `registry.npmjs.org`），原有 391 条 resolved 未改写。
- P0 门禁复核：`npm run build` 通过（23.22s）、`npm run lint` 0 error / 15 个既有 warning、73 个端点字符串 diff 0（改造前后各 73）、`main` 仍为 `c4283b5`。
- 提交：`e77170f`（依赖 + Query 装配）、`b031660`（`services/` + `types/` 契约冻结，含 `message.ts` 抽取与 `Chat.tsx` 收回直连）；当时为本地提交，现分支已推送至 `5d4776b`。

### 1.2 P1 实测与执行口径（2026-11-09）

**P1 门禁实测**

| 项 | 结果 |
|---|---|
| `npm run build` | **通过**（17.95s；`tsc -b` 无错误；JS 2,735.47 kB / CSS 71.26 kB；16 个本地字体文件输出；仅 chunk >500 kB 警告） |
| `npm run lint` | **通过**（0 error / 15 个既有 prettier warning，**无新增**；新文件统一由 Prettier 格式化，生成脚本内置 Prettier API） |
| `npm run check:colors` | **通过**（相对 `main`：13 个改动文件的新增行 + 33 个新文件，新增 hex / rgba **0** 处） |
| D1 图标 | `design/icons.ts` **44 个**（13 个设计稿抽取 + 31 个几何占位）；导航 9 项来自画板 path；`grep` src 内图标库 import = 0 |
| D5 字体 | `index.html` 与 CSS 产物中 `fonts.googleapis.com` / `fonts.gstatic.com` 命中 **0**；`font-display: swap` 由 Fontsource 保证；README 含 OFL-1.1 |
| 契约回归 | 73 个唯一端点 diff **0**（P1 未触碰 `services/` / `types/`）；`main` 仍为 `c4283b5` |
| Showcase | `/showcase` 1440 视口截图核验通过：色板 / 字阶 / 主次按钮 / 输入框 / 状态标签五项可见且正确，44 图标、表单、四态区块渲染正常 |

**P1 实现口径（非 D1–D6 决策变更）**

- **D5 字体分片**：采用 `@fontsource/noto-sans-sc/chinese-simplified-{400,500,600,700}.css` + `@fontsource/outfit/latin-{400,500,600,700}.css`，按字重分离、中文/西文独立 family，而非单字重 101 个 `unicode-range` 分片的 `400.css`（4 字重共 400+ 文件）。理由：把产物与首屏请求数控制在 8 个 woff2 内，浏览器只下载实际使用字重。Fontsource CSS 同时声明 woff + woff2，故 `dist/` 另有 8 个冗余 woff（浏览器不会请求），可在 P6 按需瘦身。
- **零硬编码色值**：阴影 `0 8 32 rgba(196,125,148,0.10)` 来自 `00 规范` 文案、JSON 未导出，固定写在生成器中并以 `--ls-shadow-card` / `shadows.card` 暴露；`index.html` 的 `theme-color` 由 `main.tsx` 从 `--ls-color-canvas` 运行时注入。设计稿文案色值与 JSON 差 1 个色阶，一律以 JSON 为准（见 `design/README.md`）。
- **ESLint 渐进启用**：`no-restricted-imports`（antd / `@ant-design/*` / 图标库 / 表单库 / 日历库）为 `error`，但先作用于新增 V2 目录（design / components/ui / common / layout / feature / app / hooks / lib / styles）；存量 `pages/` 与 `components/` 顶层 53 个文件仍在 P3–P6 清零，**P6 提升为全局**，避免 lint 长期红灯。
- **P1 未覆盖项**：13 个表单迁移（P3）、页面 `useQuery` 迁移（P3）、`app/router.tsx` / `ErrorBoundary.tsx` / 布局壳 / `lib/{ws,sse,upload,format,env}.ts` / 领域 types / 单测（P2–P6）；`/showcase` 目前由 `main.tsx` 条件渲染，P2 收敛进路由表。
- 提交：`028851e`（tokens / 图标生成器、D5 字体、配置、脚本、README）、`d129510`（自建组件、useForm、Showcase、Provider 装配）；当时为本地提交，现分支已推送至 `5d4776b`。

### 1.3 P2–P6 实测与执行口径（2026-11-09）

**门禁实测**

| 项 | 结果 |
|---|---|
| `npm run build` | **通过**（7.16s；无 TS 错误；`dist/assets` 主包 86 kB、react 161 kB、query 42 kB、echarts 1,013 kB 独立按需加载） |
| `npm run lint` | **0 problem**（原 15 个 prettier warning 随旧文件删除消失） |
| `npm run check:colors` | **通过**（相对 `main` 118 个改动文件新增行 + 12 个新文件，新增 hex / rgba **0** 处） |
| antd 归零 | `grep -rn "from 'antd'\|@ant-design" src` = **0**（仅注释提及）；`package.json` 依赖已移除 |
| 端点回归 | 73 个唯一端点字符串 diff **0**；`services/loveQa.ts` 仅把 SSE 解析移入 `lib/sse.ts` 并保留同名导出 |
| 视觉 | 画板 02 首页 1440×960 与 1280 双档截图核对通过；画板 01 登录页 1440 截图核对通过；<1280 横向滚动不塌陷；其余页面按同一 token 实现，尚未逐页截图留档 |

**P2–P6 实现口径（不改变 D1–D6）**

- **D1 口径修订**：设计稿图标由 `<use href="#pN">` + 内联 `<ellipse>` 多图层组合，单层提取只能得到碎片；改为按画板语义重绘 13 个描边图标（24×24 / 1.8 描边 / `currentColor`），仍由 `scripts/extract-icons.mjs` 生成并校验 13 个设计稿节点存在；新增 `pin`，共 **45** 个。D1 结论（零图标库、自建 `design/icons.ts`）不变。
- **令牌「记住我」**：勾选写 `localStorage`、不勾选写 `sessionStorage`，key 仍为 `lovespace_token`，读写收敛到 `lib/token.ts`（http 拦截器、authStore、WS 均复用）。
- **登录方式**：后端仅有手机号登录端点，页面按「手机号」实现，未按画板写「手机号 / 邮箱」。
- **私信快捷发送**：`SendMessagePayload.messageType` 冻结为 `text`，画板的「从相册选一张 / 分享位置」改为三条文字短语。
- **后台配置**：9 份配置合并为 `pages/admin/configs.tsx`（8 个 CRUD 路由，问答含双 Tab）；`AdminCrudPage` 承担分页/搜索/行操作/确认弹窗。
- **提醒偏好**：仅存本机 `ls_profile_prefs`，站内推送待后端接入；「导出」仍为提示，修改密码已于 2026-12-05 由 `ab3914e` 补齐（`PUT /user/profile/password`）。
- **仍未落地**：单测（`useForm` 校验、queryKeys、13 表单）与 CI；`/showcase` 保留；字体冗余 woff 未瘦身；后台「计划」页任务/消费子表未展开；生产 SSE 代理缓冲待处理。2026-12-05 的下拉/日历/轮播/照片地点/四项缺陷修复已完成，不属于遗留。

---

## 2. 冻结契约清单（P0 校验，禁止变更）

重构冻结时实测 **73 个唯一 `/api/v1` 端点字符串**（含模板字符串路径），约 90 处调用点；2026-12-05 业务新增修改密码后，`services/` 现为 **74** 个，非契约漂移。

| 模块 | 现有文件 | 端点/调用 | 冻结要点 |
|---|---|---|---|
| 鉴权 | `services/auth.ts` | 6 | login / register / logout / profile GET+PUT / avatar |
| 情侣 | `services/couple.ts` | 7 | info / invite / accept / start-date / separate / pending-invites / count；错误码 `40442` = 未绑定 |
| 相册 | `services/album.ts` | 11 | albums CRUD、photos 分页、from-url、favorite |
| 时间轴 | `services/timeline.ts` | 9 | records CRUD、like、comments CRUD、`/timeline/upload` |
| 计划 | `services/plan.ts` | 11 | plans CRUD、tasks CRUD、expenses CRUD |
| 纪念日 | `services/memorial.ts` | 7 | CRUD、next、upcoming |
| AI | `services/emotion.ts` / `loveLetter.ts` / `loveQa.ts` | 1 / 1 / 11 | ingest(file/url)、chat、documents、reingest、conversations、messages |
| 分片上传 | `services/mediaChunkUpload.ts` | 4 | `/api/v1/media/uploads/init`、`/{id}/status`、`/chunks/{i}`、`/complete` |
| 消息 | `services/message.ts`（P0 新增） | 5 | `/api/v1/messages`、`/send`、`/scheduled`、`/{id}/read`、`/{id}/retract` → **P0 已抽取**，`pages/Chat.tsx` 不再持有端点字符串，**路径与 payload 不变** |
| 管理端 | `services/admin/*.ts`（9 文件） | 21 | users/couples/dashboard/timeline/albums/messages/plans/memorial-days/love-qa |

**非 HTTP 契约**：
- [x] WebSocket `/ws/chat?token=<token>`：握手、`{type:'subscribe',coupleId}`、`privateMessage` / `error` 消息类型不变；`VITE_API_BASE_URL` 为空时同源。
- [x] SSE `POST /api/v1/ai/love-qa/chat/stream`：原生 fetch + Bearer + SSE 块解析，事件格式不变。
- [x] 媒体 URL `/local-files`（`utils/mediaUrl.ts`）、dev proxy `/api`、`/local-files`、`/ws` → `127.0.0.1:8081`（`vite.config.ts` / `nginx.conf` 保持）。
- [x] 环境变量：`VITE_API_BASE_URL`、`VITE_SESSION_DISTRIBUTED`（`true` = Cookie 模式，否则 Bearer）；补 `.env.example`。
- [x] 本地存储 key：`lovespace_token`、`ls_media_chunk_*`（续传状态）。
- [x] 统一响应包装 `ApiResponse<T>` 与 `code !== 0` 判错语义：类型定义收敛到 `types/api.ts`，**不改判错语义本身**。
- [x] D2 引入 Query 后，所有 `queryFn` 必须直接调用 `services/` 导出函数；**禁止在页面或 hook 内重写端点路径与字段解析**。

---

## 3. 目录结构（目标已落地，按当前实际结构修订）

保持 `services/`、`stores/`、`utils/`、`pages/` 目录名以降低契约风险；仅重组 UI 层。

```
lovespace-frontend/
├── index.html                     # 移除 Google Fonts；title「小满」+ meta
├── tailwind.config.js             # theme.extend 映射到 tokens（不新增响应式断点，D3）
├── src/
│   ├── app/                       # router.tsx（lazy 路由 + 守卫）/ providers.tsx / ErrorBoundary / navigation.ts
│   ├── design/                    # tokens.css / tokens.ts / icons.ts / README.md
│   ├── styles/                    # index.css + fonts.css（Fontsource D5）
│   ├── components/
│   │   ├── ui/                    # 自建基础组件（含 D6 Form/Field/DatePicker/Select）
│   │   ├── layout/                # Sidebar / Topbar / PageHeader / AppShell / AdminShell / AuthShell
│   │   ├── common/                # Icon / ToastHost / ConfirmDialog / AsyncBoundary / SurfaceCard / MediaUploader / MediaGallery
│   │   └── feature/               # 按域：album / chat / memorial / loveqa / plan / timeline
│   ├── services/                  # HTTP 层（冻结契约，现 74 端点）+ message.ts；queryFn 唯一数据来源
│   ├── lib/                       # api / token / ws / sse / format / env / cx / date / queryClient / queryKeys
│   ├── hooks/                     # useForm / useChatSocket / useSseChat 及各领域 Query hooks
│   ├── stores/                    # zustand：authStore / coupleStore（仅客户端状态，D2）
│   ├── types/                     # api.ts + message.ts
│   ├── utils/                     # mediaUrl / mood / planProgress / planMeta / timelineFields / timelineMedia / adminRole
│   └── pages/                     # 设计稿页 + album/chat/loveqa/plan/admin 子目录
└── scripts/
    ├── gen-tokens.mjs             # 由 变量信息.json 生成 tokens.css/tokens.ts，保证单一来源
    ├── extract-icons.mjs          # D1：从 UI 设计稿抽取并规范化 SVG 图标
    └── check-hardcoded-colors.mjs # npm run check:colors 门禁
```

---

## 4. 设计 token 单一来源

由 `lovespace-ui/变量信息.json` 生成 `design/tokens.css` 与 `design/tokens.ts`，再映射到 `tailwind.config.js` 的 `theme.extend`。**除这两个文件外，全项目不得出现 hex / rgba 色值**。

| 类别 | 值 |
|---|---|
| 色 | canvas `#FCF7F7`、surface `#FFFFFF`、softPink `#FFF2F5`、brandPrimary `#E3789C`、brandDeep `#C95980`、brandLight `#FFE8F0`、glowPink `#FFDBE8`、glowPeach `#FFE8D6`、textPrimary `#2E2629`、textSecondary `#8C7A82`、textMuted `#B5A6AB`、borderSubtle `#F2E5E8`、accentPeach `#F2B082`、accentSage `#8FB5A3`、success `#7AAD94`、warning `#E3AB6B`、error `#D97070` |
| 间距 | base 8、cardGap 24、section 32、page 48（序列 8/16/24/32/48） |
| 圆角 | card 24、button 50、input 16、image 20、chip 999 |
| 字级 | display 32、pageTitle 26/34 SemiBold、cardTitle 18/26 SemiBold、body 14/24 Regular、caption 12/18 Regular、numeral 44 |
| 字体（D5） | Noto Sans SC（中文）+ Outfit（数字/英文），**Fontsource npm 包本地自托管**，Vite 打包、`font-display: swap`、`unicode-range` 分片；中文回退栈 `-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`。设计稿 `assets/fonts/*.woff2` 是 PUA 子集字形，不可复用 |
| 图标（D1） | 单色 `currentColor`、24×24 viewBox、统一描边；集中定义于 `design/icons.ts` |
| 视口（D3） | 视觉验收基准 **1440×960**，最低支持 **1280**；<1280 为只读降级，不设移动断点 |
| 阴影 | `0 8 32 rgba(196,125,148,0.10)`（仅此一处允许 rgba） |
| 规范 | WCAG AA 4.5:1、交互热区 ≥44px、每屏一个主任务一个主按钮、加载/空/错误/成功四态可见 |

- [x] `eslint.config.js` 增加 `no-restricted-imports` 禁止 `antd` / `@ant-design/*` / 图标库 / 表单库 / 日历库（P1 先作用于新增 V2 目录，P6 全局），并用 `scripts/check-hardcoded-colors.mjs`（`npm run check:colors`）检查硬编码色值；见第 1.2 节。
- [x] 设计稿 `00 设计系统规范` 作为视觉验收基准：色板、字阶、主/次按钮、输入框、状态标签五项已在 `/showcase` 对照并通过 1440 视口截图核验（第 1.2 节）。

---

## 5. 自建 UI 组件清单（替代 antd）

按现有 import 文件数排优先级。`message` 命令式 API 改为 `ToastProvider` + `useToast()`；`Modal.confirm` 改为 `ConfirmDialog`。

| 优先级 | 自建组件 | 替代 antd 符号 | 引用文件数 |
|---|---|---|---|
| P1（必须） | `Button` `Input` `InputNumber` `Select` `Form` `Field` `useForm` `Modal` `Dialog` `Toast` `Spinner` `EmptyState` `Card` `Typography` `Space` `Tag` `Avatar` `Badge` `Icon` | Button 34、message 30、Input 25、Typography 25、Modal 23、Form 13、Spin 12、Card 12、Space 12、Tag 7、Avatar 5、Badge 2 | 覆盖约 90% 调用点 |
| P2（页面需要） | `Table` `Pagination` `DatePicker` `Dropdown` `Tabs` `Switch` `Popconfirm` `Alert` `Descriptions` `Result` `Textarea` `Radio` `Progress` `Tooltip` | Table 9、DatePicker 12、Select 8、Dropdown 6、Pagination 3、Tabs 3、Switch 2、Popconfirm 2、Result 2、Descriptions 2、Radio 1、Tooltip 1、Progress 1 | 表单与 admin 页 |
| P3（可降级） | `Upload` `Image` `Drawer` `FloatButton` `List` `Menu` `Layout` `Row/Col` `Statistic` `Divider` `Collapse` `Segmented` `Skeleton` | Upload 3、Image 2、Drawer 1、FloatButton 4、List 3、Menu 1、Statistic 1、Divider 1、Collapse 1 | 可用原生元素 + Tailwind 简化替代 |

- [x] 全部组件遵循：44px 最小热区、`focus-visible` 可见焦点、`aria-*` 语义、受控/非受控一致、`disabled` / `loading` 态齐备（展示类组件如 Tag / Avatar / Typography 无禁用与加载语义；全量 a11y 复核在 P6）。
- [x] **D1 定稿**：图标零依赖，全部由 `design/icons.ts` + `components/common/Icon.tsx` 提供（44 个），单色 `currentColor`，禁止引入图标库。
- [x] **D6 定稿**：`useForm` + `Form` / `Field` 自建校验（约 140 行）；日期采用原生 `input[type=date]` / `datetime-local` 的 Tailwind 包装，**不实现自定义日历面板**；`dayjs` 保留用于格式化。组件层已落地，13 个表单迁移属 P3。
- [x] **D2 定稿**：列表 loading/empty/error/success 四态由 `common/AsyncBoundary` 统一消费 `useQuery` 风格状态；页面迁移至 Query 属 P3，WS/SSE 写缓存属 P4。

---

## 6. 逐文件任务清单（120 个现有文件全覆盖）

处置代码：**DEL** 删除 · **KEEP** 原样保留 · **ADJ** 保留但调整 · **RW** 重写 · **SPLIT** 拆分 · **MERGE** 合并 · **MOVE** 搬迁。

### 6.1 根目录配置（17 个）

- [x] `.dockerignore` — **ADJ** — 同步新目录结构，仍只放行 Dockerfile/nginx.conf/dist。
- [x] `.gitignore` — **KEEP** — 无需改动。
- [x] `.prettierignore` — **KEEP** — 无需改动。
- [x] `.prettierrc.json` — **KEEP** — `semi:false, singleQuote:true, printWidth:100` 保持。
- [x] `Dockerfile` — **KEEP** — `nginx:1.27-alpine` + COPY dist 保持；字体产物随 `dist/` 一并复制。
- [x] `README.md` — **RW** — 删除 Vite 模板内容，补启动/环境变量/目录说明/设计稿链接，并注明 Noto Sans SC 与 Outfit 的 **OFL-1.1 许可**（D5）。
- [x] `eslint.config.js` — **ADJ** — `no-restricted-imports` 禁用 `antd` / `@ant-design/*` / `lucide-react` / `react-hook-form` / `zod`；**prettier 规则保留 `warn` 不提升为 error**（避免大规模重写期格式告警阻断构建），格式由 P6 统一 `prettier --write` 收敛。
- [x] `index.html` — **RW** — 删除 `fonts.googleapis.com` 与 `fonts.gstatic.com` 的 preconnect / stylesheet（D5 改由 Vite 打包字体）；title 改「小满」；补 theme-color / description；不预加载中文字体全量分片。
- [x] `nginx.conf` — **KEEP** — `/api/` `/local-files/` `/ws/` 三段代理与 SPA fallback 保持；带指纹字体资源由静态缓存自然覆盖。
- [x] `package-lock.json` — **RW** — 按第 0.1 节调整依赖后 `npm install` 重新生成。
- [x] `package.json` — **RW** — **移除** `antd`、`@ant-design/cssinjs`；**新增** `@tanstack/react-query@^5`、`@fontsource/noto-sans-sc@^5.3`、`@fontsource/outfit@^5.3`；保留 react/react-dom/react-router-dom/zustand/axios/dayjs/echarts；不引入任何 UI/图标/表单/日历库；补 `typecheck`/`test` 脚本。
- [x] `postcss.config.js` — **KEEP** — tailwindcss + autoprefixer 保持。
- [x] `tailwind.config.js` — **RW** — `theme.extend` 映射 tokens（colors / spacing / borderRadius / fontSize / fontFamily / boxShadow）；`fontFamily.sans` 改 Noto Sans SC + 回退栈、`fontFamily.numeral` 改 Outfit；`content` 补新目录；**不新增 screens 断点**（D3）。
- [x] `tsconfig.app.json` — **ADJ** — 按需补 `paths` 别名（`@/`）；strict/noUnused* 保持。
- [x] `tsconfig.json` — **KEEP** — project references 保持。
- [x] `tsconfig.node.json` — **KEEP** — 保持。
- [x] `vite.config.ts` — **ADJ** — 三条 proxy 保持；补 `build.rollupOptions.output.manualChunks`（echarts/AI 大页分包，字体资源单独成块）与 `@` alias。

### 6.2 静态资源（11 个）

- [x] `public/favicon.svg` — **RW** — 对齐设计稿粉色心形品牌标记，与 `design/icons.ts` 的品牌图标同源。
- [x] `public/icons.svg` — **DEL** — 全项目 0 引用；图标统一由 D1 的 `Icon.tsx` 提供。
- [x] `public/lovespace-logo-one.svg` — **DEL** — 0 引用。
- [x] `public/lovespace-logo-two.svg` — **DEL** — 0 引用。
- [x] `public/lovespace-logo-three.svg` — **DEL** — 0 引用。
- [x] `public/lovespace-logo-four.svg` — **DEL** — 仅旧 `AppLayout` 引用，新品牌标记由 `Icon.tsx` 提供。
- [x] `src/assets/hero.png` — **DEL** — 0 引用。
- [x] `src/assets/keji.svg` — **DEL（最终）** — 原计划保留为吉祥物；P6 清理时 `src/assets/` 已整体删除，视觉由自建组件/图标承担。
- [x] `src/assets/react.svg` — **DEL** — 0 引用，Vite 模板残留。
- [x] `src/assets/sendButton.svg` — **DEL（最终）** — 原计划评估保留；P6 统一由 `Icon.tsx` 发送图标替代，`src/assets/` 已删除。
- [x] `src/assets/vite.svg` — **DEL** — 0 引用，Vite 模板残留。

D1/D5 新增资源（`design/icons.ts`、Fontsource 字体分片由 Vite 输出到 `dist/assets/`）见 6.12，不占用本节 11 个现有文件的计数。

### 6.3 `src` 根与样式（4 个）

- [x] `src/App.css` — **DEL** — 182 行 Vite 模板残留，未被任何文件 import。
- [x] `src/App.tsx` — **RW** → `src/app/App.tsx` — 去 `ConfigProvider`/`zhCN`；路由改为 `React.lazy` + `Suspense`；路由表按第 6.10 节调整；补 `ErrorBoundary`。
- [x] `src/index.css` — **RW** → `src/styles/index.css` — 去掉 antd reset；保留三条 `@tailwind`；引入 `design/tokens.css` 与 **Fontsource 400/500/600/700 字重 CSS**（D5）；重写 reset（现行 reset 与未禁用的 Preflight 重复且注释不符）；移除 6 个旧 `--ls-*` 变量与 `memorial-*` 手绘类。
- [x] `src/main.tsx` — **RW** — 去 `StyleProvider` 与 `antd/dist/reset.css`；挂载 `providers.tsx`（含 `QueryClientProvider`，D2）；保留 `StrictMode` + `BrowserRouter`。

### 6.4 类型 / 主题 / hooks（3 个）

- [x] `src/theme/antdTheme.ts` — **DEL** — 65 行 antd ThemeConfig，完全移除。
- [x] `src/types/api.ts` — **RW** — 由 5 行扩展为唯一类型入口：`ApiResponse<T>`、`Page<T>`、错误码常量、领域类型 re-export；消除 6 处重复定义。
- [x] `src/hooks/useMounted.ts` — **DEL** — 7 行，0 引用；新 hooks 目录按第 3 节重建（含 D6 `useForm.ts`）。

### 6.5 `src/services/`（20 个 · 契约冻结层）

通用动作：统一从 `types/api.ts` 引入 `ApiResponse<T>`、把领域类型外移到 `types/`、**端点字符串与 payload 一律不变**；这些导出函数即 D2 中 `queryFn` 的唯一来源。

- [x] `src/services/http.ts` — **RW** → `src/lib/http.ts`（或保留原路径） — 由 20 行扩为完整客户端：response 拦截器、401 统一登出/跳转 + `queryClient.clear()`（D2）、错误归一化、`VITE_SESSION_DISTRIBUTED` 双模式、超时与取消；SSE/WS 共用其鉴权配置。
- [x] `src/services/auth.ts` — **ADJ** — 6 个端点不变；类型外移。
- [x] `src/services/couple.ts` — **ADJ** — 7 个端点不变；保留 `COUPLE_NOT_BOUND_CODE=40442`。
- [x] `src/services/album.ts` — **ADJ** — 11 个端点不变；8 个类型外移。
- [x] `src/services/timeline.ts` — **ADJ** — 9 个端点不变；`VISIBILITY_*` 常量保留。
- [x] `src/services/plan.ts` — **SPLIT** — HTTP 部分（91 行 / 11 端点）保留为 `services/plan.ts`；`normalizePlan`/`normalizePlanTask`/`expenseTypeLabel`/`getPlanTasks` 及 11 个类型移入 `types/plan.ts` + `utils/planProgress.ts`。
- [x] `src/services/memorial.ts` — **ADJ** — 7 个端点不变；`monthDayKey` 移入 utils。
- [x] `src/services/emotion.ts` — **ADJ** — 1 个端点不变。
- [x] `src/services/loveLetter.ts` — **ADJ** — 1 个端点不变。
- [x] `src/services/loveQa.ts` — **SPLIT** — 11 个 REST 端点保留为 `services/loveQa.ts`；SSE 解析器 `splitSseBlocks`/`parseSseBlock` 与流式循环移入 `lib/sse.ts` + `hooks/useSseChat.ts`；13 个类型外移。
- [x] `src/services/mediaChunkUpload.ts` — **RW** — 4 个端点与 `ls_media_chunk_*` key 不变；修复串行上传、无重试/取消/进度、失败残留 key 三项缺陷。
- [x] `src/services/admin/albums.ts` — **ADJ** — 4 个端点不变。
- [x] `src/services/admin/couples.ts` — **ADJ** — 2 个端点不变。
- [x] `src/services/admin/dashboard.ts` — **ADJ** — 1 个端点不变。
- [x] `src/services/admin/loveQa.ts` — **ADJ** — 3 个端点不变。
- [x] `src/services/admin/memorial.ts` — **ADJ** — 2 个端点不变。
- [x] `src/services/admin/messages.ts` — **ADJ** — 2 个端点不变。
- [x] `src/services/admin/plans.ts` — **ADJ** — 4 个端点不变。
- [x] `src/services/admin/timeline.ts` — **ADJ** — 2 个端点不变。
- [x] `src/services/admin/users.ts` — **ADJ** — 3 个端点不变。

新增：`src/services/message.ts` — 从 `Chat.tsx` 抽出 5 个 `/api/v1/messages` 调用，路径与 payload 不变。

### 6.6 `src/stores/`（4 个 · D2 定稿：仅客户端状态）

- [x] `src/stores/authStore.ts` — **RW** — 仅保留 token/user/isAuthed/authHydrated 与 6 个 action（属客户端会话状态）；localStorage `lovespace_token` 读写改用 zustand `persist`；401 逻辑统一由 `lib/http.ts` 触发。
- [x] `src/stores/coupleStore.ts` — **RW** — `info/loading/error` 等**服务端字段迁入 Query 缓存**（`queryKeys.couple.info`）；本文件退化为纯 UI 状态（如邀请弹层开关），若为空则删除。
- [x] `src/stores/inboxStore.ts` — **RW** — `pendingCount` 改由 `useQuery`（`queryKeys.inbox.pendingCount`）+ `refetchInterval: 90_000` 承担，迁出 `AppLayout`；Visibilitychange 重取由 `providers.tsx` 统一配置。
- [x] `src/stores/memorialStore.ts` — **RW** — `items/upcoming/nextPayload` 等服务端字段迁入 Query 缓存；仅保留 `countdownAnchor` 等本地倒计时状态，纯函数移入 utils。
- 新增：`src/stores/uiStore.ts` — 侧栏折叠、Toast 队列、Dialog 栈等纯 UI 状态（若由 Provider 承载可不建）。

### 6.7 `src/utils/`（6 个）

- [x] `src/utils/adminRole.ts` — **KEEP** — 纯函数，与 antd 无关。
- [x] `src/utils/env.ts` — **DEL** — 3 行、0 引用；环境变量访问统一收口到 `lib/http.ts` / `lib/env.ts`。
- [x] `src/utils/mediaUrl.ts` — **KEEP** — `/local-files` 拼接逻辑属冻结契约。
- [x] `src/utils/mood.ts` — **KEEP** — 纯函数。
- [x] `src/utils/planProgress.ts` — **KEEP** — 承接 `services/plan.ts` 外移的归一化函数。
- [x] `src/utils/timelineMedia.ts` — **KEEP** — 纯函数；媒体展示改由 `MediaGallery` 消费。

### 6.8 `src/layouts/`（2 个 · D3 定稿）

- [x] `src/layouts/AppLayout.tsx` — **SPLIT** → `components/layout/{AppShell,Sidebar,Topbar,PageHeader}.tsx` — 267 行重写：固定 240px 侧栏（品牌区 + 分组标签「我们的空间」+ 9 项导航 + 底部用户卡）、64px 顶栏（页面标题/副标题 + 全局搜索 + 通知 + 头像）、48px 页边距、删除 Footer；**移除现有 6 档响应式断点与折叠导航**，根容器 `min-width: 1280px`，<1280 横向滚动只读降级（D3）；5 个 useEffect（hydrate/profile 失效/角标/轮询/visibility）移入 `app/providers.tsx`，其中轮询改由 Query `refetchInterval` 承担（D2）。
- [x] `src/layouts/AdminLayout.tsx` — **RW** → `components/layout/AdminShell.tsx` — 去 antd `Layout/Menu`；按 D4 用同一 token 与自建组件重绘，保持现有信息架构，不纳入画板视觉验收。

### 6.9 `src/components/`（27 个 · D1/D4/D6 定稿）

- [x] `src/components/AdminRoute.tsx` — **RW** → `app/router.tsx` 内的守卫 — 去 `Spin`；401/403 分流与 hydrate 等待态统一。
- [x] `src/components/AlbumCard.tsx` — **RW** → `feature/album/AlbumCard.tsx` — 去 Card/Input/Typography/message；24px 圆角、20px 图片圆角；图标走 `Icon`（D1）。
- [x] `src/components/AuthPageShell.tsx` — **RW** → `layout/AuthShell.tsx` — 对照画板 01：左右分栏、粉色封面区、Tab 登录/注册；表单走 `useForm`（D6）。
- [x] `src/components/BudgetTracker.tsx` — **RW** → `feature/plan/BudgetTracker.tsx` — 去 antd；消费 `plan` 归一化结果，服务端数据由 Query 提供（D2）。
- [x] `src/components/CoupleCard.tsx` — **RW** → `feature/home/CoupleCard.tsx` — 去 Avatar/Card/Space/Tag/Typography。
- [x] `src/components/DaysCounter.tsx` — **RW** → `feature/home/DaysCounter.tsx` — 44px numeral 字级（Outfit，D5）、brandPrimary 数字。
- [x] `src/components/EmotionAnalysisCharts.tsx` — **ADJ** — 保留 ECharts；23 处 hex 改为 `design/tokens.ts` 常量；按 D4 属无设计稿模块，只做 token 化不追求画板还原。
- [x] `src/components/MemorialDayFormModal.tsx` — **RW** → `feature/memorial/MemorialDayForm.tsx` — 去 Form/Input/Modal/DatePicker/message；改用 `useForm` + `Form/Field` + 原生 `input[type=date]`（D6）。
- [x] `src/components/MessageBubble.tsx` — **RW** → `feature/chat/MessageBubble.tsx` — 对照画板 06：左侧浅粉、右侧实心玫瑰、胶囊圆角；去 Popconfirm。
- [x] `src/components/MessageInput.tsx` — **RW** → `feature/chat/MessageInput.tsx` — 胶囊输入 + 圆形发送按钮；发送/附件图标走 `Icon`（D1）。
- [x] `src/components/MoodTag.tsx` — **RW** → `components/ui/Tag.tsx` 的预设 — 合并进通用 Chip/Tag。
- [x] `src/components/PhotoGrid.tsx` — **RW** → `feature/album/PhotoGrid.tsx` — 去 Button/Typography；20px 图片圆角。
- [x] `src/components/PhotoViewer.tsx` — **RW** → `feature/album/PhotoViewer.tsx` — 去 Button/DatePicker/Drawer/Form/Input/Select；日期字段用原生 date 包装（D6）；移除直接调 `updateAlbumPhoto` 的越界（改由页面经 Query mutation 调用）。
- [x] `src/components/PlanDetailHero.tsx` — **RW** → `feature/plan/PlanDetailHero.tsx` — 去 Dropdown/Modal/Tag；移除直接调 `getPlanTasks` 的越界，改由 Query 提供（D2）。
- [x] `src/components/PlanExpensePanel.tsx` — **RW** → `feature/plan/ExpensePanel.tsx` — 302 行拆分：消费列表 / 新增表单 / 金额展示；去 antd 全套；表单走 `useForm`（D6）。
- [x] `src/components/PlanForm.tsx` — **RW** → `feature/plan/PlanForm.tsx` — 去 Form/Input/InputNumber/Modal/Select/DatePicker；改用 `useForm` + 自建校验 + 原生 date（D6）。
- [x] `src/components/PlanListItem.tsx` — **RW** → `feature/plan/PlanListItem.tsx` — 对照画板 07 左侧列表卡（选中态描边）。
- [x] `src/components/ProgressBar.tsx` — **MERGE** → `components/ui/Progress.tsx` — 与 DaysCounter 的进度条共用。
- [x] `src/components/ScheduledPicker.tsx` — **RW** → `feature/chat/ScheduledPicker.tsx` — 去 DatePicker/Switch/Typography；改用 `Switch` + 原生 `datetime-local`（D6），不自建日历面板。
- [x] `src/components/TaskFormModal.tsx` — **RW** → `feature/plan/TaskForm.tsx` — 去 Form/Modal/Select/Switch/DatePicker；改用 `useForm`（D6）；移除唯一一处 `eslint-disable`。
- [x] `src/components/TaskItem.tsx` — **RW** → `feature/plan/TaskItem.tsx` — 去 Dropdown/Modal；任务勾选态对齐设计稿圆形复选框。
- [x] `src/components/TimelineForm.tsx` — **RW** → `feature/timeline/TimelineForm.tsx` — 320 行拆为表单 / 媒体上传 / 可见性选择；去 8 个 antd 组件；表单走 `useForm`（D6）；上传统一走 `MediaUploader`。
- [x] `src/components/TimelineItem.tsx` — **RW** → `feature/timeline/TimelineItem.tsx` — 去 Dropdown/Image/Modal/Space/Typography；对照画板 03 日期 + 天气 + 正文 + 赞/评。
- [x] `src/components/TimelineRecordSocial.tsx` — **RW** → `feature/timeline/RecordSocial.tsx` — 去 Button/Empty/Input/Spin/message；赞与评论列表保留，服务端态由 Query + `AsyncBoundary` 承担（D2）。
- [x] `src/components/UploadButton.tsx` — **DEL** — 合并进 `common/MediaUploader.tsx`（现有 3 套上传入口统一）。
- [x] `src/components/memorial/MemorialPhotoWall.tsx` — **RW** → `feature/memorial/PhotoWall.tsx` — 去 Image/Spin；移除直接调 `listAlbums/listAlbumPhotos` 的越界，改由 Query 提供（D2）。
- [x] `src/components/memorial/MemorialRomanticDecor.tsx` — **RW** → `feature/memorial/RomanticDecor.tsx` — 手绘感动画由 `styles/index.css` 的 keyframes + Tailwind 实现，去掉旧 `memorial-*` 类依赖。

### 6.10 `src/pages/` 用户端（15 个）

- [x] `src/pages/HomePage.tsx` — **DEL** — 调试用占位页；`/` 改为重定向到 `/couple`（设计稿 02 即首页）。
- [x] `src/pages/Login.tsx` — **MERGE** → `src/pages/Auth.tsx`（画板 01）— 与 Register 合并为登录/注册 Tab；手机号或邮箱 + 密码 + 记住我 + 微信登录占位；表单走 `useForm`（D6），登录/注册接口不变。
- [x] `src/pages/Register.tsx` — **MERGE** → `src/pages/Auth.tsx` — 同上。
- [x] `src/pages/CoupleHome.tsx` — **RW** → `pages/Home.tsx`（画板 02）— **P2 样板页**：428 天 hero 卡、4 个快捷入口、最近回忆列表、下一个纪念日、本周一起做；首个 `useQuery` 样板（D2）。
- [x] `src/pages/Timeline.tsx` — **RW**（画板 03）— 按月分组时间轴、全部/照片/文字筛选、写新帖子入口；列表由 Query 分页缓存（D2），`listTimelineRecords` 契约不变。
- [x] `src/pages/Album.tsx` — **SPLIT** → `pages/album/AlbumList.tsx`（画板 04）+ `pages/album/AlbumDetail.tsx`（画板 05）— 新增 `/album/:id` 路由；相册网格 + 最近上传 / 详情页幻灯片 + 照片墙。
- [x] `src/pages/Chat.tsx` — **SPLIT** → `pages/chat/ChatPage.tsx` + `feature/chat/{ConversationPanel,MessageStream,QuickSend}.tsx` + `lib/ws.ts`（画板 06）— 抽 5 个接口到 `services/message.ts`；修复 3 秒重连 timer 未清理、无退避/无心跳/token 过期仍重连；WS 消息用 `queryClient.setQueryData` 写入缓存（D2）；HTTP 降级发送保留。
- [x] `src/pages/Plan.tsx` — **SPLIT** → `pages/plan/PlanPage.tsx` + `feature/plan/{PlanList,PlanDetail}.tsx`（画板 07）— 464 行按「列表 / 详情 hero / 任务 / 消费」拆分；13 个 useState 由 Query + `useForm` 收敛（D2/D6）。
- [x] `src/pages/Memorial.tsx` — **RW**（画板 08）— 23 天倒计时大数字、纪念日列表、照片墙；3 个 setInterval 保持有清理，服务端数据由 Query 提供（D2）。
- [x] `src/pages/AILoveQA.tsx` — **SPLIT** → `pages/loveqa/LoveQAPage.tsx` + `feature/loveqa/{ConversationList,LoveQaMessage,KnowledgePanel,Composer,Suggestions}.tsx`（画板 09）— 1321 行主组件按 5 块拆分；SSE 走 `hooks/useSseChat.ts` 并增量写入 Query 缓存（D2）；硬编码 hex 全部替换为 token。
- [x] `src/pages/AILoveLetter.tsx` — **RW**（画板 10）— 风格/篇幅/共同记忆三步选择 + 情书结果卡 + 复制/保存到时间轴；表单控件走自建组件（D6）。
- [x] `src/pages/Profile.tsx` — **RW**（画板 11）— 基本信息、消息与提醒开关、账号与安全、空间说明；头像上传走 `MediaUploader`。
- [x] `src/pages/Inbox.tsx` — **RW**（画板 12）— 全部/互动/提醒/系统筛选、全部标为已读、空态文案；列表由 Query 提供（D2）。
- [x] `src/pages/EmotionAnalysis.tsx` — **ADJ** — **D4 定稿（无设计稿）**：保留 ECharts 功能，按 token 重绘外壳，5 处硬编码色值替换；**不设 `/legacy/*` 隔离**，随 V2 一并清零 antd；纳入功能回归而非画板视觉验收。
- [x] `src/pages/NotFoundPage.tsx` — **RW** — 去 `Result`；404 页沿用 token 与侧栏壳。

### 6.11 `src/pages/admin/`（11 个 · D4 定稿：无设计稿，按 token 重绘）

实际落地为 **8 个 CRUD 路由**（问答页含文档/会话双 Tab），由 `AdminCrudPage<T>` + `configs.tsx` 9 份配置吸收；另有仪表盘/登录/无权限页。该模板作为**设计稿外的内部规范**，不纳入 13 画板视觉验收。

- [x] `src/pages/admin/AdminLogin.tsx` — **RW** — 去 antd Form/Input/Button，改用 `useForm`（D6）；保持 `/api/v1/auth/login` 与角色校验。
- [x] `src/pages/admin/AdminForbidden.tsx` — **RW** — 去 `Result`。
- [x] `src/pages/admin/AdminDashboard.tsx` — **RW** — 统计卡片；`fetchDashboardStats` 经 Query 调用（D2）。
- [x] `src/pages/admin/AdminUsers.tsx` — **MERGE** → `pages/admin/AdminCrudPage.tsx` + `adminConfigs/users.ts` — keyword/page/pageSize/total/rows/loading 模板、Table、Modal.confirm 删除全部配置化；分页参数进 `queryKey`（D2）。
- [x] `src/pages/admin/AdminCouples.tsx` — **MERGE** → 同上 + `adminConfigs/couples.ts`（含 force-separate 操作）。
- [x] `src/pages/admin/AdminTimeline.tsx` — **MERGE** → 同上 + `adminConfigs/timeline.ts`。
- [x] `src/pages/admin/AdminAlbums.tsx` — **MERGE** → 同上 + `adminConfigs/albums.ts`（含照片子列表）。
- [x] `src/pages/admin/AdminMessages.tsx` — **MERGE** → 同上 + `adminConfigs/messages.ts`。
- [x] `src/pages/admin/AdminPlans.tsx` — **MERGE** → 同上 + `adminConfigs/plans.ts`（plans/tasks/expenses 三列表）。
- [x] `src/pages/admin/AdminMemorialDays.tsx` — **MERGE** → 同上 + `adminConfigs/memorial.ts`。
- [x] `src/pages/admin/AdminLoveQA.tsx` — **MERGE** → 同上 + `adminConfigs/loveQa.ts`（documents/conversations 双 Tab）。

### 6.12 新增文件（不计入 120）

- [x] `src/design/tokens.css` / `tokens.ts` / `README.md`，以及**必建**的 `scripts/gen-tokens.mjs`（读取 `lovespace-ui/变量信息.json` 生成前两者，禁止手工复制色值）。
- [x] **D1**：`src/design/icons.ts`（**44 个** 24×24 `currentColor` path）、`src/components/common/Icon.tsx`、`scripts/extract-icons.mjs`（从 UI 设计稿 `index.html` 抽取并按 `data-name="图标 · *"` 归类）。
- [x] **D2**：`src/lib/queryClient.ts` / `queryKeys.ts` 已于 **P0** 建立；`src/hooks/useAsyncList.ts` 待 P3 页面迁移时补齐。
- [x] **D5**：`src/styles/fonts.css` 引入 Fontsource 400/500/600/700 CSS，README 补 OFL-1.1 许可声明。
- [x] **D6**：`src/hooks/useForm.ts`、`src/components/ui/Form.tsx` / `Field.tsx` / `DatePicker.tsx`（原生 date/datetime-local 包装）+ `Switch.tsx`；校验单测待 P6（清单第 10 节）。
- [x] `src/app/router.tsx` / `ErrorBoundary.tsx` 待 P2；`providers.tsx` 已于 P0 建立、P1 扩展 Toast / Confirm。
- [x] `src/components/ui/*` — 第 5 节 P1 全部 22 个组件 + `_showcase.tsx` 视觉验收页；单测待 P6。
- [x] `src/components/layout/{AppShell,Sidebar,Topbar,PageHeader,AdminShell,AuthShell}.tsx` — **P2**。
- [x] `src/components/common/{AsyncBoundary,SurfaceCard,ConfirmDialog,ToastHost}.tsx` 已于 P1 建立；`MediaUploader` / `MediaGallery` 待 P3–P4。
- [x] `src/lib/{ws,sse,upload,format,env}.ts` + `src/hooks/{useChatSocket,useSseChat,useAdminList}.ts` — P2 / P4 / P5。
- [x] `src/services/message.ts` 已于 **P0** 建立；`src/types/{plan,loveQa,album,timeline,chat}.ts` 待 P3–P5。
- [x] `.env.example`（`VITE_API_BASE_URL=`、`VITE_SESSION_DISTRIBUTED=false`）。
- [x] `README.md` 已于 P1 重写；冒烟测试（`useForm` 校验、queryKeys、13 个表单提交、Query 失效）待 P3 / P6。

---

## 7. 阶段与验收门禁（已按 D1–D6 修订）

| 阶段 | 内容 | 涉及 | 门禁 |
|---|---|---|---|
| **P0** | 分支、旧依赖基线、按第 0.1 节调整依赖、`QueryClientProvider` 装配（D2）、契约冻结、`message.ts` 抽取 | 第 0.1/1/2/6.5 节 | `npm run build` 通过；73 端点 diff 为 0；`main` 未改动；lock 中 3 个新依赖版本符合第 0.1 节 |
| **P1** | tokens、自建 UI 组件（含 D6 `useForm`/原生 DatePicker）、D1 图标整理、D5 Fontsource 接入、Showcase 页、ESLint 禁 antd | 第 4/5/6.12 节 | Showcase 对照 `00 规范` 通过；新增 0 处硬编码色值；`grep lucide\|react-hook-form\|zod` = 0；Network 无 Google Fonts 请求 |
| **P2** | 布局壳 + 首页样板（画板 02），D3 视口基准落地，首个 `useQuery` 样板 | 6.3/6.8/6.10 首页 | **视觉验收关**：1440 与 1280 两档截图；240px 侧栏、64px 顶栏、9 项导航、卡片圆角与留白逐项比对；`/` 重定向生效；<1280 无塌陷 |
| **P3** | 画板 01/03/04/05/06/07/08/10/11/12；全量迁移至 Query；13 个表单迁移至 `useForm` | 6.9/6.10 | 每页对照对应画板；服务端列表 `useState` 缓存 = 0；所有交互仍走冻结契约；无 antd import |
| **P4** | 复杂页 09 + WS/SSE 缓存同步（D2）+ 分片上传修复 | 6.10 AILoveQA、6.5 loveQa/media | SSE 流式增量写缓存、WS 重连（含卸载清理与 `setQueryData`）、上传取消/重试/续传 key 清理均验证 |
| **P5** | admin 11 路由（8 CRUD + 仪表盘/登录/无权限）+ `/emotion`（D4 无设计稿） | 6.11/6.10 | 8 个 CRUD 路由功能回归；`AdminCrudPage` + 9 份配置覆盖；ECharts 色值 token 化；不纳入画板视觉验收 |
| **P6** | 清理、lazy 分包、a11y、测试、文档、删除 antd | 6.1/6.2/6.4 | 第 10 节全部通过 |

> **阶段状态**：P0 ✅（1.1 节）· P1 ✅（1.2 节）· P2–P6 ✅（1.3 节，含口径与遗留项）；2026-12-05 的功能迭代不在阶段表内，见 CHANGELOG 与 TODO。

---

## 8. D1–D6 最终决策（终版，无待定项）

> 以下结论基于「完全自建 + Tailwind / 不升级框架 / 新分支重写 / 契约冻结」四项既定约束推导；若与实际预期不符，可单项覆盖并同步修订相关章节。

### D1 · 图标：自建 `Icon`，零图标库

- **结论**：不引入 `lucide-react` 等图标库。从 `lovespace-ui/index.html` 抽取图标 SVG，规范化为 24×24 viewBox + 单色 `currentColor`，集中到 `design/icons.ts` 与 `components/common/Icon.tsx`；预计约 30 个（导航 9 项 + 搜索/加号/心形/日历/图片/消息/计划/礼物/问答/情书/用户/通知/更多/发送/附件/编辑/删除/收藏/播放/复制/导出/退出/箭头/关闭/勾选/筛选/排序/上传等）。
- **依据**：图标是设计稿视觉基准的一部分，自建才能统一描边粗细与色值；`currentColor` 可直接由 Tailwind `text-*` 控制；零依赖与「完全自建」一致。
- **代价与约束**：设计稿含 393 个 `<svg>` 节点，部分通过 `clipPath`/`linearGradient` 组合，需一次性脚本抽取 + 人工筛选归一化，在 P1 内完成；低频图标允许几何占位，不阻塞进度。`keji.svg`/`sendButton.svg` 属插画，不纳入该体系。
- **落地**：4 节图标行、5 节 D1 行、6.2、6.12、7 节 P1。**验收**：无图标库依赖；导航 9 图标与画板一致；图标随文字色变化。

### D2 · 服务端状态：引入 TanStack Query v5，zustand 只留客户端状态

- **结论**：新增 `@tanstack/react-query@^5`。`QueryClientProvider` 置于 `app/providers.tsx`，配套 `lib/queryClient.ts`（`staleTime: 30s`、`gcTime: 5min`、`retry: 1`）与 `lib/queryKeys.ts`（集中 key 工厂）。25 处服务端列表 `useState` → `useQuery`；写操作 `useMutation` + `invalidateQueries`，**不做乐观更新**；`coupleStore`/`inboxStore`/`memorialStore` 的服务端字段迁入缓存，stores 仅保留 auth token、Toast 队列、侧栏折叠等纯客户端状态（`persist` 仅用于 auth）。401 时统一 `queryClient.clear()`。
- **依据**：新分支重写是一次性引入窗口。现状 180+ 处 `useState`、25 处列表缓存、4 个 store 无 persist、90 秒手写轮询；Query 提供缓存/失效/重试/焦点重取，与 `AsyncBoundary` 统一四态。已核实 v5 最低要求 React 18.0，与 React 18.3 兼容。
- **边界**：Query 属数据层而非 UI 库，不违背「UI 完全自建」；为控制依赖膨胀，**不引入 devtools 与 eslint 插件**，key 规范由工厂 + 单测约束。
- **代价与约束**：约 +15% 页面改造量；WS/SSE 实时消息需 `queryClient.setQueryData` 增量写缓存；所有 `queryFn` 必须调用 `services/` 导出函数，禁止页面内重写端点（第 2 节已列为冻结项）。
- **落地**：0.1、2、3、5、6.5/6.6/6.9/6.10/6.11、6.12、7 节 P0/P3/P4、10 节。**验收**：服务端列表 `useState` 缓存为 0；无散落字符串 queryKey；401/焦点重取/离线行为验证。

### D3 · 响应式：桌面优先，≥1280 完整还原，<1280 只读降级

- **结论**：唯一视觉验收基准 **1440×960**，最低支持 **1280**。移除现有 `AppLayout` 的 6 档断点与折叠导航；<1280 采用根容器 `min-width: 1280px` + 横向滚动降级，**不做抽屉/汉堡菜单/移动版式**；`tailwind.config.js` 不新增 `screens`，页面不写多档适配链。
- **依据**：13 个画板全部为 1440×960，无任何移动端稿；自行发明移动端视觉会偏离基准并造成验收歧义。
- **代价与约束**：**这是明确的功能取舍** —— 现有响应式导航能力在 V2 移除。若移动端为硬性需求，须在 P2 前补设计稿并修订本节与第 7 节门禁。
- **落地**：4 节视口行、6.1 tailwind、6.8、7 节 P2、9 节 R-D3、10 节。**验收**：1440/1280 双档截图对照；<1280 无重叠塌陷、可横向滚动。

### D4 · 无设计稿页面：按 token 重绘，不设 legacy 隔离

- **结论**：`/emotion` 与 11 个 admin 路由（8 CRUD + 仪表盘/登录/无权限）按同一 token 与自建组件重绘，只保证功能、信息架构与一致性；**不纳入 13 画板视觉验收**；不保留 `/legacy/*` 隔离区（会残留 antd，与「完全移除」冲突）。`AdminCrudPage<T>` 作为设计稿外的内部规范；`/emotion` 保留 ECharts，23 处 hex 改 `design/tokens.ts`。
- **依据**：新分支重写必须清零 antd，legacy 方案不可行。
- **代价与约束**：这两块无画板可对照，视觉需团队自行确认；改以功能回归清单验收（第 10 节）。
- **落地**：6.8 布局壳、6.9 EmotionAnalysisCharts（现 `feature/emotion/EmotionCharts.tsx`）、6.10 EmotionAnalysis、6.11、7 节 P5。**验收**：8 个 admin CRUD 路由回归；图表渲染与色值；无 antd 残留。

### D5 · 字体：Fontsource 本地自托管，移除 Google Fonts CDN

- **结论**：新增 `@fontsource/noto-sans-sc@^5.3`（`chinese-simplified` + `latin` 子集，CSS `unicode-range` 自动分片）与 `@fontsource/outfit@^5.3`（`latin`）。在 `src/styles/index.css` 按需 import 400/500/600/700 字重 CSS，由 Vite 打包为带指纹的本地 woff2；`font-display: swap`；`index.html` 删除 `fonts.googleapis.com` / `fonts.gstatic.com` 的 preconnect 与 stylesheet；中文回退栈 `-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`，数字/英文使用 Outfit。
- **依据**：情侣私密空间应可离线/内网部署，且避免向第三方 CDN 发起请求；两包均为 OFL-1.1、经 npm 分发，无需手工子集化；`unicode-range` 分片避免全量中文字体进入首屏。设计稿 `assets/fonts/*.woff2` 为 PUA 子集字形，仅含导出用字形，不可复用。
- **代价与约束**：构建产物增加若干字体分片（按需加载，非首屏全量）；README 需注明 OFL-1.1 许可；只引入 4 个字重，避免产物膨胀；`font-display: swap` 需检查 LCP 阶段无明显回退闪烁。
- **落地**：0.1、4 节字体行、6.1 index.html/package.json、6.3 index.css、6.12、7 节 P1、10 节。**验收**：Network 无 Google Fonts 域名请求；1440 截图字形与画板一致；许可声明齐备。

### D6 · 表单与日期：全自建，不引入 RHF/zod/日历库

- **结论**：自建 `hooks/useForm.ts`（受控值、字段级 required/regex/自定义 validator、错误信息、提交中/禁用态、重置，约 100–150 行）+ `components/ui/Form.tsx` / `Field.tsx`；13 个表单统一迁移。日期采用原生 `input[type=date]` / `datetime-local` 的 Tailwind 包装 `ui/DatePicker.tsx`，`dayjs` 负责格式化与解析；**不实现自定义日历面板**（设计稿未定义该层级弹层）。`ScheduledPicker` 用 `Switch` + 原生 `datetime-local` 组合实现「开关 + 定时」。
- **依据**：现有表单字段规模小（最大 `PlanForm` 10 字段），自建实现足以覆盖；原生日期控件自带本地化、键盘与可访问性且零代码；不引入 2 个运行时依赖，保持「完全自建」一致性。
- **代价与约束**：校验逻辑需单测覆盖（required、手机号 `^1[3-9]\d{9}$`、邮箱、密码、日期区间、金额 >0）；原生日期控件外观因浏览器而异，仅通过外层容器统一圆角/边框/焦点态，不追求像素级一致；复杂联动（定时发送开关）需显式处理禁用与清空。
- **落地**：5 节 D6 行、6.1 package.json、6.9 五个表单组件、6.10 Auth、6.11 AdminLogin、6.12、7 节 P1/P3、10 节。**验收**：13 个表单提交/校验/错误态回归；`package.json` 无 `react-hook-form`/`zod`；Chrome/Edge 下日期可用。
- **2026-12-05 演进附注（用户需求驱动，非重构漂移）**：`ui/DatePicker.tsx` 已重写为**自建日历弹层**（周一起始、min/max 禁选、withTime 面板内选时:分、ESC 捕获拦截防嵌套 Modal 连锁关闭），对外 API 不变、12 处调用零改动。「不引入 RHF/zod/日历库」结论继续成立；「采用原生控件、不自建日历面板」子项作废——原生控件观感跨浏览器不统一且交互不友好，与 D6初衷（统一观感）冲突。`dayjs` 仍负责格式化与解析。**同日追加**：`ui/Select.tsx` 亦由原生 `<select>` 改写为自建下拉浮层（选中态 / 键盘导航 / 选项多时搜索 / ESC 层级关闭），「不自建下拉浮层」子项同步作废，`DatePicker` 时/分复用之；零第三方库结论不变。

---

## 9. 风险与回滚

- **antd 移除面广**：53 个文件含 antd 相关 import、40 个组件符号、22 个文件隐式依赖 `@ant-design/icons`。**P1 组件层已完成，P2 起可开始逐页替换**；但物理移除依赖仍列在 P6（第 1.1 节口径）。
- **R-D2（新增）**：Query 缓存与 WS/SSE 实时通道需显式同步；若 `setQueryData` 与 `invalidateQueries` 混用不当，会出现聊天/问答消息重复或丢失。P4 单列专项验证；不引入 devtools 时靠单测 + 手工回归补偿。
- **R-D3（新增）**：现有 6 档响应式导航能力在 V2 被移除，属功能性退化。若移动端为硬性需求，须在 P2 前补设计稿并修订 D3，否则窄屏仅保证「不塌陷」。
- **R-D5（新增）**：Noto Sans SC 分片较多，需限制字重数量并检查首屏字体请求数；`font-display: swap` 可能带来字形回退闪烁。**P1 实测**：改用按字重分离（8 个 woff2）规避 400+ 分片；`dist/` 另有 8 个冗余 woff（Fontsource CSS 双格式声明，浏览器不请求），P6 可瘦身。
- **P1 执行口径补充（历史）**：当时 `no-restricted-imports` 只覆盖新增 V2 目录、存量 53 个文件待 P3–P6 清零后提升为全局；`/showcase` 当时由 `main.tsx` 条件渲染，**已在 P2 收敛进 `app/router.tsx`**；Showcase 的 Toast / Dialog / Confirm 交互当时按静态截图验收。
- **R-D6（新增）**：自建 `useForm` 无第三方校验生态，字段规则必须单测覆盖。原生日期/下拉控件的跨浏览器观感问题已于 2026-12-05 通过自建 `DatePicker` / `Select` 浮层解决（零第三方库不变），代价是弹层定位、ESC 层级与键盘导航需回归验证。
- **R-D1（新增）**：设计稿图标为组合 SVG（含 clipPath/渐变），抽取归一化需人工筛选，若 P1 时间不足，允许低频图标几何占位，但导航 9 项不得缺失。
- **契约漂移**：`services/` 在 P0 冻结；UI 重写期若发现字段不匹配，记录到本文件「契约疑点」而非就地改解析。
- **单仓库回滚**：现仅根目录 `meng-lovespace/.git`；三个子仓库历史已备份至工作区外 `.meng-lovespace-git-backup-20261109`，需要时移回即可恢复。勿对子目录 `git init`；勿用 `reset --hard` 覆盖未提交改动。
- **构建基线（P0 已闭环）**：旧依赖基线已实测，build / lint 均通过，详见第 1.1 节。但 lock 中 391 个 tarball 仍指向 `registry.npmmirror.com` 且当前返回 400，换机或 CI 需指定 npmjs registry；后续阶段可统一 resolved 来源。
- **回滚**：每阶段独立提交；`main` 分支保持可运行；如需整体放弃，直接切回 `main`。
- **资源风险**：设计稿图片为渐变占位块（`rect`/`linearGradient`），真实照片需产品提供；清单中所有图片位以占位实现，不视为还原缺陷。

---

## 10. 全局验收清单

- [ ] 13 个画板逐页视觉对照并留档；目前仅 01 登录、02 首页完成 1440/1280 双档截图复核（D3）。
- [x] `npm run build` / `lint` / `typecheck` / `check:colors` 均通过（当前 HEAD `5d4776b` 复验：12.62s、0 problem、新增色值 0）。
- [x] `package.json` 与 lock 符合第 0.1 节：无 `antd` / `@ant-design/*` / 图标库 / 表单库 / 日历库；仅新增 Query 与两个 Fontsource 包。
- [x] `grep -r "antd" src` = 0；新增硬编码 hex / rgba = 0；ECharts 23 处 hex 已改 `design/tokens.ts`。
- [x] **D1**：源码无图标库 import；导航 9 项图标来自画板语义重绘；`design/icons.ts` 覆盖 **45** 个语义图标。
- [x] **D2（实现）**：服务端列表 `useState` 缓存归零，`queryKeys.ts` 为唯一 key 来源，401 清缓存，WS/SSE 走 `setQueryData`。**待联调验证**：焦点重取、离线重试、断线恢复。
- [x] **D3（实现）**：≥1280 布局、<1280 横向滚动、`tailwind.config.js` 无新增 `screens`；逐页视觉留档仍未完成。
- [x] **D4（实现）**：8 个 admin CRUD 路由 + 仪表盘、`/emotion` 均按 token 重绘，不设 `/legacy/*`；无设计稿页只验功能，不纳入画板验收。
- [x] **D5**：产物无 Google Fonts 域名请求；字体本地加载、`font-display: swap` 生效；README 含 OFL-1.1 声明。
- [x] **D6（实现）**：13 个表单统一 `useForm`；`ui/DatePicker` / `ui/Select` 为自建浮层（2026-12-05 演进），无第三方库。**待补**：`useForm` 单测与提交回归。
- [ ] 74 个端点端到端冒烟通过（登录 → 首页 → 时间轴 → 相册 → 聊天 → 计划 → 纪念日 → AI → 个人中心 → admin）。
- [ ] WebSocket 卸载无悬挂连接、SSE 中止与 `reset()` 防双回复、上传失败清 key 等运行时回归（代码已具备，待联调确认）。
- [x] 24 个路由按 `lazy` 分包；主包 86.93 kB，ECharts 1,036 kB 独立按需加载。
- [x] a11y 基础：44px 热区、`focus-visible`、`aria-*`、`prefers-reduced-motion` 已落地；对比度未做系统测量。
- [x] 死代码清理：`App.css`、`utils/env.ts`、`hooks/useMounted.ts`、7 个未引用静态资源与 `src/{assets,layouts,theme}` 残留已删除。
- [ ] 新人按文档一次启动成功：根 `README.md` 仍极简，根目录 `docker-compose.yml` / `env.example` 缺失（只有前端 `.env.example`），见 [DEPLOYMENT.md](./DEPLOYMENT.md)。
