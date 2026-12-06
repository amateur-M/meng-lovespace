# 改动记录

> 记录规则：**时间倒序**；完成实质改动后在最上方对应日期分组**追加一行**，不覆盖历史。
> 标签：`[结构]` 仓库/目录 · `[文档]` 文档 · `[决策]` 方案定稿 · `[前端]` · `[后端]` · `[修复]` · `[安全]`。
> 本文件记录「做了什么」；「要做什么」写在 [TODO.md](./TODO.md)，逐文件明细以 [FRONTEND_REFACTOR_V2_CHECKLIST.md](./FRONTEND_REFACTOR_V2_CHECKLIST.md) 为准。

## 2026-12-05

### 会话 L · 情侣记忆 RAG 设计评审

- [文档] 新增 `LOVE_MEMORY_RAG_REVIEW.md`：对 `LOVE_MEMORY_RAG.md` 做实证评审（逐条核对 `RagRetrievalPipeline` / `RagReciprocalRankFusion` / `RagL1Reranker` / `DocumentIngestPipeline` / `RagRetrievalFilterBuilder` / `LoveQaChatRetrievalValidator` / 各业务表 DDL）。结论：方案可执行，但需先修 5 项 P0（`love_records.visibility=1` 隐私泄露、记忆端点未复用 couples 校验器、台账与向量缺一致性协议与删除墓碑、事件驱动缺事务边界、`album_photos`/`plan_tasks` 缺 `updated_at` 致增量兜底失效），并纠正 3 项架构判断（"双库"实为同集合双 filter、结构化事实题不该走向量检索、评测集被错放到 P2）。
- [文档] 评审产出优化方案 10 项（O1–O10，含证据/原因/收益/优先级/人日）与 6 阶段可执行计划（S0–S5，总计约 18.5 人日；单人 4 周、双人并行 3 周），附量化验收门禁 M0–M5、8 条风险登记与 8 项待确认清单。
- [事实] 核验确认：Spring AI 1.0.0 的 `MilvusFilterExpressionConverter` 会把 filter DSL 的 key 改写为 `metadata["key"]`，因此新增 `sourceType`/`visibility` 等 metadata 无需改集合 schema；但 `RagL1Reranker` 的 recency 依据 `ingestedAt`（入库时间）而非业务 `date`，原文 P2-2"直接复用"不成立。
- [说明] 本次仅新增评审文档，未改业务代码与 `LOVE_MEMORY_RAG.md` 原文（修订建议见评审文档 §9，待产品拍板后统一改写）。
- [决策] **同日定稿**：8 项待确认（评审 §8）+ 追加 1 项（台账复用）全部拍定，写入 `LOVE_MEMORY_RAG.md` §10 与 `decisions.md` 新增「情侣记忆 RAG」节（9 条）。核心结论：事实类走 `MemoryFactQuery`（SQL）而非向量检索；记忆库独立集合 `love_memory_base` + 双 `VectorStore` 显式声明；台账复用 `love_qa_documents` + 三列 + 唯一键，知识分支 SQL 加 `source_type IS NULL`；隐私按 `visibility`/`ownerUserId` 三级过滤；同步走 outbox + `AFTER_COMMIT` + 墓碑 + 每日对账；partition key 降为 P3 升级路径（向量 >500 万 或 P95 >800ms 触发）。
- [文档] 按评审 §9 逐节改写 `LOVE_MEMORY_RAG.md` 为定稿版：新增 §1.3 三类问题判定、§1.4 事实通道架构、§3.3 三段分流 + 分层配额（删跨池 RRF）、§3.4 `MemoryFactQuery`、§4.3 事务边界、§4.6 删除墓碑、§4.7 兜底与对账、§4.8 限流成本、§5.4 四段 DDL、§6.1 资源清单、§7 量化验收、§10 决策记录；修订 §2.2（天数不静态入库）、§2.3（+`visibility`/`ownerUserId`）、§4.4（台账结论）、§6（重排为 S0–S5 + 门禁 M0–M5）；评审文档 §8 改为"已定案"对照表。

### 会话 K · 文档一致性审计（本次）

- [文档] 核对实际代码、Git 远端与全部 `lovespace-memory/*.md`：修正「仅 commit 未 push」为 `refactor/ui-v2` 已同步 `5d4776b`（`origin/main` 仍 `0d92c2d`）；端点数统一为 **74**（冻结 73 + 修改密码 1，已按 `services/` 字符串复核）。
- [文档] 指出并记录**根目录 `docker-compose.yml` / `env.example` 未纳入仓库**的事实；仓库实际只有后端/前端 Dockerfile、前端 nginx.conf、前端 `.env.example`，`DEPLOYMENT.md` 改为参考结构而非现成文件说明。
- [文档] 清除 V1 残留口径：`App.tsx` / `AppLayout` / `theme/antdTheme.ts` / Ant Design / Inter / FloatButton / Drawer / RangePicker / `AILoveQA.tsx` 等，统一为 V2 的 `app/router.tsx`、`AppShell`、自建 UI、Noto Sans SC + Outfit、`LoveQAPage.tsx` 与 Query hooks。后台口径改为 **8 个 CRUD 路由 + 9 份 `configs.tsx` 配置**（问答双 Tab）。
- [文档] 修正问答引用卡片描述：V2 仅展示最多 4 条来源标签，V1 的正文 `【n】` 点击高亮/`source-{...}` 锚点未保留；`LOVE_MEMORY_RAG.md` 标注为**未实施设计**，`TRAVEL_PLANNER_AGENT.md` 的前端任务改为 V2 路径映射。
- [文档] 精简 `progress.md` 为当前状态 + 必要历史里程碑；`TODO.md` 增加部署文件缺口与计划文档状态；`SESSION_BOOTSTRAP` / `INDEX` / `PROJECT_STRUCTURE` / `CODING_RULES` / `goals` / `blockers` / `decisions` / RAG 文档 / 重构清单同步更新。
- [门禁] 当前 HEAD 复验：`npm run build`（12.62s，主包 86.93 kB / ECharts 1,036 kB 独立）、`npm run lint` 0 problem、`npm run check:colors` 新增 0；本次仅改文档，未改代码。

### 会话 J · 四项缺陷修复（弹层截断 / 双回复 / 弹窗尺寸 / 幻灯片）

- [修复] **日历弹层被截断/撑大页面**（`ec2754e`）：`DatePicker` 弹层由触发器内 `absolute` 改为 **portal 到 body + `fixed` 定位**——按触发器矩形计算坐标，下方空间不足自动上翻、左右 clamp 视口边缘；打开期间监听 `resize` 与捕获阶段 `scroll` 重定位。一次修复私密消息定时输入被 `overflow-hidden` 卡片截断、弹窗内 `overflow-auto` 截断、以及 absolute 弹层撑出页面滚动条三类场景。
- [修复] **恋爱问答一次发送出现两条回复**（`2da66eb`）：根因是 done 后 invalidate 使服务端消息列表含助手回复，而本地流式副本 `chat.content` 未清空、渲染条件又命中 → 渲染两次。`useSseChat` 新增 `reset()`，页面 `onDone` 在 invalidate 完成后调用，回复由服务端消息列表唯一接管。
- [修复] **照片查看弹窗尺寸随照片变化 + 幻灯片应只展示图片**（`69a41e9`）：图片容器由 `max-h-[62vh]`（高度随宽高比变）改为**固定 `h-[56vh]` + object-contain**，弹窗尺寸稳定；`playing` 状态提升到 `PhotoViewer` 外层组件（面板按照片 key 重挂载不再重置暂停状态）；播放模式只渲染大图 + 左右切换 + 暂停/序号浮层（点击图片可暂停），标题、编辑信息表单、收藏/删除操作行全部隐藏，暂停后回到完整查看视图。
- [门禁] `npm run build` 通过（9.11s / 11.48s）、`npm run lint` 0 problem、`check:colors` 新增硬编码色值 0。
- [文档] 本批写回：SESSION_BOOTSTRAP 速览、TODO 功能迭代与联调清单。

### 会话 I · 下拉组件重设计与照片拍摄地点

- [前端] **下拉组件重设计**（`a91da78`）：`ui/Select.tsx` 由原生 `<select>` 重写为**自建浮层**——选中项打勾、hover/键盘高亮（↑↓/Home/End/Enter/Esc）、选项超过 8 项自动出现搜索框、占位可清空、点外部关闭、`animate-dropdown-in` 入场。完整保留 `SelectHTMLAttributes` 与 `onChange(event.target.value)` 签名并合成等价事件对象，`useForm.getInputProps()` 展开与 10 处调用点零改动。
- [前端] **ESC 层级关闭**：浮层 ESC 走 document 捕获阶段 + `stopImmediatePropagation`；`DatePicker` 补 `[data-dropdown-panel]` 检测兜底，日历内时/分下拉与嵌套 Modal 不连带关闭。日历时/分两个原生 `<select>` 改用新 `Select`（紧凑尺寸、自动滚动到当前值），全局下拉观感统一。
- [前端] **照片拍摄地点**（`13c2afa`）：`PhotoViewer` 编辑表单新增「拍摄地点」（选填 / 100 字上限 / pin 图标前缀），保存为 `location_json` 的 `{name}` 结构；复用 V2 时间轴 `parseLocation` / `locationText`，与 V1 数据结构兼容，**后端字段与 update 接口零改动**。大图信息行、`PhotoWall` 卡片与灯箱、`PhotoCarousel` 描述浮层同步展示地点（无地名时回退经纬度）。
- [门禁] `npm run build` 通过（8.49s / 7.73s）、`npm run lint` 0 problem、`check:colors` 新增硬编码色值 0。
- [文档] 本批写回：SESSION_BOOTSTRAP（速览 / D6）、TODO（功能迭代与联调清单）、decisions（前端视觉 / 纪念日 / 前端全局样式清除 antd 时代表述）、重构清单 D6 演进附注。

### 会话 H · 组件与功能迭代（日期组件 / 相册轮播 / 照片墙随机 / 修改密码）

- [前端] **日期组件重设计**（`fadb4b9`）：`ui/DatePicker.tsx` 由原生 `input[type=date]` 包装重写为**自建日历弹层**——周一起始、今天标记、min/max 禁选、`withTime` 面板内选时:分、可清空；ESC 走捕获阶段拦截，嵌套 Modal 时优先关日历不连带关弹窗。对外 API 不变，12 处调用零改动。**D6 决策演进**（用户需求驱动）：保留「零第三方日历库」，放弃「原生控件包装」，见 decisions.md 与 SESSION_BOOTSTRAP。
- [前端] **相册首页「最近回忆」轮播**（`8dea6fc`）：新增 `feature/album/PhotoCarousel.tsx`——4s 自动播放（悬停暂停）、淡入 + 微缩放切换、箭头/圆点控制、描述与拍摄日期浮层、点击进来源相册。方案评估：**相册网格保留为一览导航，轮播仅作顶部精选展示**（纯轮播会牺牲浏览效率）。
- [前端] **纪念日照片墙随机抽样**（`13c0143` + `15dc1f0`）：新增 `hooks/useRandomPhotoWall`——候选池 50 张 Fisher-Yates 洗牌取 12 张上墙，每次数据加载重新抽样；抽样在 queryFn（请求层）完成以满足 `react-hooks/purity`（渲染期禁止 `Math.random`）；独立 `queryKeys.album.photoWall` 避免抽样结果污染整页照片缓存。
- [安全] **修改密码端到端**（`ab3914e`）：后端新增 `PUT /api/v1/user/profile/password`（`ChangePasswordRequest` DTO，BCrypt `matches` 校验旧密码；旧密码错误 `40020`、新旧相同 `40021`；密码明文/哈希均不落日志，沿用 JWT 认证链）；前端 Profile 页新增修改密码弹窗（必填 / 6-72 位 / 新旧不同 / 二次一致校验，后端错误信息回显，`autoComplete` 语义正确）。**后端唯一端点数 73 → 74**（业务功能新增，非重构契约漂移）。
- [门禁] 前端 `npm run build` 通过（12.03s）、`npm run lint` 0 problem、`check:colors` 新增硬编码色值 0；后端 `mvn -pl lovespace-user -am compile` 通过（JDK 21 + `~/.m2/wrapper` 的 maven 3.8.7，需 `-Dmaven.compiler.source/target=21` 绕过 pom 未锁版本的旧 compiler 插件 3.1）。
- [修复] **会话 G（同日上午，`9bb5c56`）**：Modal 焦点管理 effect 不再依赖每次渲染变化的 `onClose`（`onCloseRef` 模式），修复弹窗内输入一个字符即失焦；Input 边框 hover/focus/invalid 过渡；Switch 重构为胶囊轨道 + 白色圆钮；新增 `feature/memorial/PhotoWall.tsx` 拍立得错落照片墙（masonry + 交替倾斜 + 入场动画 + 描述 + 灯箱切换）并接入 Memorial 页。
- [文档] 本批写回：SESSION_BOOTSTRAP（速览 / D6 / 端点数）、TODO（功能迭代记录）、decisions（认证与安全 / 纪念日页面 / 前端视觉）、重构清单 D6 演进附注。

## 2026-11-09

### 会话 F · 前端 V2 重构 P2–P6 执行（P2/P3/P4/P5/P6 全部落地）

- [前端] **P2 布局壳与首页样板**（`26ac2ab`）：新增 `app/router.tsx`（`RequireAuth` / `RequireAdmin` 守卫、`/` → `/couple`、`/showcase` 收敛进路由表）与 `app/ErrorBoundary`；新增 `components/layout/{AppShell,Sidebar,Topbar,PageHeader,AdminShell,AuthShell}.tsx`，固定 240px 侧栏 + 64px 顶栏 + 48px 页边距、9 项主导航、无 Footer，根容器 `min-width:1280px`（D3）；首页按画板 02 重绘（428 天 hero、4 快捷入口、最近回忆、下一个纪念日、本周一起做），首个 `useQuery` 样板；新增 `lib/{env,format,api}.ts` 与 `hooks/{useCouple,useTimeline,useMemorial,usePlans}.ts`。
- [决策] **D1 图标实现口径修订（D1 结论不变）**：设计稿图标是多图层组合（`<use href="#pN">` + 内联 `<ellipse>` 绝对定位），P1 单层 path 提取只能得到碎片（「时间轴」只剩一根竖线）。改为按画板语义重绘 13 个描边图标（24×24 / `currentColor` / 1.8 描边），仍由 `scripts/extract-icons.mjs` 生成并校验 13 个设计稿节点存在；图标总数 44 → **45**（新增 `pin`）。
- [前端] **P3 页面重绘**（`49c15b7` / `52c9583`）：Auth（画板 01，登录/注册合并 Tab，`AuthShell` 左右分栏）、时间轴（03，按月分组 + 全部/照片/文字筛选 + 点赞评论 + 编辑删除）、相册（04/05，`/album/:id` 详情、幻灯片、收藏、照片信息编辑）、私信（06，`useInfiniteQuery` 会话流 + WS 增量 + HTTP 降级）、共同计划（07，列表/详情/任务/消费，任务完成度回写 progress）、纪念日（08，倒计时 + 照片墙 + 列表）、AI 情书（10，三步选择 + 复制/保存到时间轴）、个人中心（11）、消息（12）。
- [前端] **P4 恋爱问答与实时通道**（`5a51128`）：问答页按画板 09 重绘为三栏（会话 / 流式对话 / 知识库与推荐问题）；SSE 解析移入 `lib/sse.ts`，新增 `hooks/useSseChat.ts`（`AbortController` 卸载中止），`services/loveQa.ts` 保留同名导出、端点与事件格式不变；新增 `lib/ws.ts`（指数退避、卸载清理、关闭后不再发送）与 `hooks/useChatSocket.ts`，WS 消息 `setQueryData` 写缓存。
- [前端] **P4 分片上传修复**：`uploadMediaResumable` 改为 3 路并发 + 每片 3 次指数退避重试 + `AbortSignal` 取消 + 百分比进度；取消保留续传 key、其它失败清理 key；`MediaUploader` 增加取消与进度，时间轴/相册上传接入 `signal`。
- [前端] **P5 后台与情感洞察**（`6883a1d`）：新增 `AdminCrudPage` 通用模板 + `configs.tsx` 9 份配置，覆盖 8 个 CRUD 路由（问答文档/会话双 Tab）；相册后台行点击查看照片子列表；`AdminLogin` / `AdminForbidden` / `AdminDashboard` 用自建组件重绘；`/emotion` 重绘并清零 23 处 ECharts hex（改用 `design/tokens.ts`）。
- [前端] **P6 移除 antd 与分包**（`0c8c038`）：`antd` / `@ant-design/cssinjs` 物理移除（`src` 内 antd import 归零，仅注释提及）；ESLint `no-restricted-imports` 提升为全局；24 个路由改 `React.lazy` + `Suspense`，`vite.config.ts` 增加 `manualChunks`（react / echarts / query）与 `@` 别名；**主包 2,725 kB → 86 kB**，ECharts 独立 1,013 kB 按需加载；删除 7 个未引用静态资源、`src/assets`、`src/layouts`、`src/theme` 残留；新增 `npm run typecheck`。
- [门禁] **P2–P6 实测**：`npm run build` 通过（7.16s）；`npm run lint` **0 problem**（原 15 个 prettier warning 随旧文件删除一并消失）；`npm run check:colors` 新增硬编码色值 **0**；`grep antd src` 业务代码 **0**；`/` → `/couple` 生效；1440×960 与 1280 两档截图核对布局（首页、登录页）；<1280 横向滚动不塌陷；73 个端点字符串 diff **0**（`services/` 仅组织调整，路径与 payload 未变）。
- [决策] **契约与实现口径（不改变冻结项）**：①「记住我」勾选写 `localStorage`、不勾选写 `sessionStorage`，key 仍为 `lovespace_token`，读写收敛到 `lib/token.ts`；②登录页只支持手机号（后端无邮箱登录端点，未按画板写「手机号/邮箱」）；③私信快捷发送改为三条文字短语（`SendMessagePayload.messageType` 冻结为 `text`，未做图片/位置消息）；④后台 9 份配置合并为单文件 `pages/admin/configs.tsx`（覆盖 8 个 CRUD 路由）；⑤提醒偏好仅存本机 `ls_profile_prefs`，站内推送待后端接入。
- [文档] 未做（遗留）：单测（`useForm` 校验、queryKeys、13 表单）与 CI 未落地；`/showcase` 仍保留为开发验收页；字体产物仍含 8 个冗余 woff（可于后续瘦身）。详见 [TODO.md](./TODO.md) 第四节。


### 会话 E · 前端 V2 重构 P1 执行

- [前端] **token 单一来源落地**：新增 `scripts/gen-tokens.mjs`，读 `lovespace-ui/变量信息.json` 生成 `src/design/tokens.css`（17 色 / 4 间距 / 5 圆角 / 6 字级 / 1 阴影的 CSS 变量）、`tokens.ts`（ECharts / 内联计算用）与 `design/README.md`；两个生成脚本末尾调用 Prettier API 格式化产物，保证 `gen:*` 后 lint 不新增告警。`tailwind.config.js` 的 `theme.extend` 全部映射到 CSS 变量（colors / spacing / borderRadius / fontSize / fontFamily / boxShadow），**不新增 screens**（D3）。
- [决策] 记录**设计稿文案色值与 JSON 导出值相差 1 个色阶**（如 `#E4789B` vs `#E3789C`、`#FDF8F7` vs `#FCF7F7`）：按清单第 4 节以 `变量信息.json` 为唯一来源，Showcase 显示 JSON 值，差异写入 `design/README.md`。
- [前端] **D1 图标零依赖**：新增 `scripts/extract-icons.mjs`，从 `lovespace-ui/index.html` 的 `data-name="图标 · *"` 节点与 `<path id="pN">` 定义抽取 13 个设计稿图标（含导航 9 项与 4 个快捷入口），按包围盒归一化为 24×24 `currentColor`，补 31 个语义几何图标，共 **44 个**生成到 `design/icons.ts`；`components/common/Icon.tsx` 统一渲染 fill / stroke 两种模式。
- [前端] **D5 字体本地自托管**：`styles/fonts.css` 引入 Noto Sans SC `chinese-simplified` + Outfit `latin` 的 400/500/600/700 CSS；`index.html` 删除 Google Fonts preconnect/stylesheet、title 改「小满」、补 description。`theme-color` 由 `main.tsx` 从 `--ls-color-canvas` 运行时注入，避免 token 之外出现硬编码色值。
- [决策] **字体实现口径微调（D5 结论不变）**：采用「按字重分离 + 中文/西文独立 family」而非 `@fontsource/noto-sans-sc/400.css` 的 101 个 unicode-range 分片（4 字重共 400+ 文件）。理由：控制产物与首屏请求数（8 个 woff2 + 8 个冗余 woff 由 Fontsource CSS 同时声明两种格式），浏览器只下载实际使用字重；`font-display: swap` 由 Fontsource 保证。README 补两款字体的 **OFL-1.1** 许可声明。
- [前端] **第 5 节 P1 自建组件全部落地**：`components/ui/` 22 个文件（Button / Input / InputNumber / Textarea / Select / DatePicker / Switch / Form / Field / Modal / Dialog / Toast / Spinner / EmptyState / Card / Typography / Space / Tag / Avatar / Badge / Progress / index），`common/` 5 个（Icon / ToastHost / ConfirmDialog / AsyncBoundary / SurfaceCard），`hooks/useForm.ts`（约 140 行，required / pattern / min / max / 自定义 validator / 四态 / 重置），`lib/cx.ts` 与 `lib/date.ts`（dayjs 格式化）。全部 44px 热区、`focus-visible`、`aria-*`、disabled / loading 态；`antd message` → `useToast()`、`Modal.confirm` → `useConfirm()` Promise。
- [前端] `app/providers.tsx` 在 `QueryClientProvider` 之外装配 `ToastProvider` + `ConfirmProvider`；`main.tsx` 临时接线 `/showcase` 渲染 `components/ui/_showcase.tsx`（P2 路由改造时收敛）。
- [前端] `eslint.config.js` 增加 `no-restricted-imports` 禁用 antd / `@ant-design/*` / 图标库 / 表单库 / 日历库；**渐进启用口径**：规则先作用于新增 V2 目录（design / components/ui / common / layout / feature / app / hooks / lib / styles）并设为 error，存量 `pages/` 与 `components/` 顶层 53 个文件仍在 P3–P6 清零后全局启用，避免 lint 长期红灯。新增 `scripts/check-hardcoded-colors.mjs`（`npm run check:colors`，按相对 `main` 的新增行 + 新文件全文检查 hex / rgba）。
- [门禁] **P1 全通过**：`npm run build` 通过（17.95s，JS 2,735.47 kB / CSS 71.26 kB，字体本地输出）、`npm run lint` 0 error / 15 个既有 warning（**无新增**）、`check:colors` 新增硬编码色值 **0**、`grep` src 内图标/表单/校验库 import **0**、73 端点 diff **0**、HTML 与 CSS 产物中 `fonts.googleapis.com` / `fonts.gstatic.com` 命中 **0**、`main` 仍为 `c4283b5`。`package.json` / lock 中 `antd` 与 `cssinjs` 按 P0 口径保留至 P6。
- [门禁] **Showcase 对照 `00 设计系统规范`**：启动 Vite 并用系统 Edge 无头在 1440 视口截图核验，色板 / 字阶 / 主次按钮 / 输入框 / 状态标签五项逐项可见且正常，图标网格 44 个、表单（含原生 date/datetime-local）、四态区块均渲染正确；修复头部 `Tag` 被 flex 拉伸成整行宽条的布局瑕疵。截图留档于工作区外 `D:/Projects/myself-projects/.meng-lovespace-showcase-p1-6000.png`（未入 Git）。
- [结构] P1 两次代码提交：`028851e`（tokens / 图标生成器、D5 字体、配置、脚本、README）、`d129510`（自建组件、useForm、Showcase、Provider 装配）；文档写回为第三次提交，均**仅 commit、未 push**。
- [环境] 本机存在 `HTTP_PROXY` / `HTTPS_PROXY` 环境变量，直连 `127.0.0.1` 会返回 502；本地验收须用 `curl --noproxy '*' http://localhost:5173/showcase`（Vite 默认只监听 localhost / IPv6），Edge 无头需加 `--no-proxy-server`。临时产物（截图、裁剪 HTML、Edge user-data-dir）均在工作区外，可自行清理。
- [文档] `decisions.md` 未改动：本次**无 D1–D6 决策变更**；字体分片与 ESLint 渐进启用属实现口径，已在 CHANGELOG 与清单第 1.2 节记录。

### 会话 D · 前端 V2 重构 P0 执行

- [结构] 在根目录父仓库创建 `refactor/ui-v2` 分支；`main` 保持 `c4283b5` 未改动，作为回滚基线。
- [前端] 建立旧依赖基线：Node `22.22.2` / npm `10.9.7`；`npm ci` 因 lock 中 391 个 tarball 指向 `registry.npmmirror.com` 且返回 HTTP 400 失败，改用 `--registry=https://registry.npmjs.org --replace-registry-host=always` 安装成功（未改 lock）。基线 `npm run build` **通过**（`tsc -b` 无错误；Vite 23.37s；JS 2,664.46 kB / CSS 62.20 kB；仅 chunk >500 kB 警告），`npm run lint` **通过**（0 error / 15 个既有 prettier 警告）。结果回填清单第 1.1 节。
- [前端] **执行口径澄清（经用户确认，非 D1–D6 决策变更）**：`antd` / `@ant-design/cssinjs` 的物理移除延后至 **P6**。依据：当前 53 个文件仍 import antd，P0 立即移除会使 `npm run build` 失败并违反 P0 门禁；权威清单第 7 节将「删除 antd」列在 P6，P0 门禁仅校验 3 个新依赖版本。「完全移除 antd」终态与 D1–D6 均不变。
- [前端] 按清单 0.1 节新增 3 个运行时依赖：`@tanstack/react-query@^5`（实装 5.107.1）、`@fontsource/noto-sans-sc@^5.3`（5.3.1）、`@fontsource/outfit@^5.3`（5.3.0）；`npm install` 新 lock 仅新增 54 行（4 个包条目），原有 391 条 resolved 未改写；`antd` / `cssinjs` 暂留至 P6。
- [前端] D2 装配：新增 `lib/queryClient.ts`（`staleTime 30s` / `gcTime 5min` / `retry 1`）、`lib/queryKeys.ts`（集中 key 工厂）、`app/providers.tsx`（`QueryClientProvider`），`main.tsx` 挂载；`services/http.ts` 新增响应拦截器，401 时清 `lovespace_token` + `queryClient.clear()` + 按路径跳转登录页，认证请求自身不触发跳转。
- [前端] 契约冻结：新增 `services/message.ts`（5 个 `/api/v1/messages*` 端点，路径与 payload 逐字不变）与 `types/message.ts`（消息领域类型收敛）；`pages/Chat.tsx` 5 处直连收回 service 层，`components/MessageBubble.tsx` 改为从类型层导入；`services/` + `types/` 单独提交 `b031660` 并冻结。
- [门禁] P0 门禁通过：`npm run build` 通过（23.22s）、`npm run lint` 0 error / 15 个既有 warning、73 个端点字符串 diff **0**（改造前后各 73）、lock 3 个新依赖版本符合第 0.1 节、`main` 未改动。
- [结构] P0 两次提交：`e77170f`（依赖 + Query 装配）、`b031660`（契约冻结）；文档写回为第三次提交，**仅 commit、未 push**。
- [环境] 首次失败安装残留的 `node_modules` 已重命名移至工作区外 `D:/Projects/myself-projects/.meng-lovespace-nm-bak-20261109`（约 1.3 MB，非仓库内容），后续可自行删除；`npm ci` / `npm install` 在本环境需临时指定 npmjs registry。

### 会话 C · 仓库结构统一与上下文文档体系

- [结构] 移除 `lovespace-frontend/`、`lovespace-backend/`、`lovespace-memory/` 三个嵌套 `.git`，工作区仅剩根目录一个 Git 仓库。采用**移出备份**而非删除：备份位于工作区外 `D:/Projects/myself-projects/.meng-lovespace-git-backup-20261109`（frontend 53 / backend 58 / memory 13 个提交，历史与 remote 完整）。**未执行任何 push / fetch / remote 变更，三个 GitHub 远端仓库实体保持不动**。
- [结构] 父仓库校验：482 个跟踪文件全为 `100644`、无 gitlink，`git status` 干净，`main` 与 `origin` 不变；同步清理根 `.idea/vcs.xml` 中三条失效的子目录 VCS 映射。
- [文档] `FRONTEND_REFACTOR_V2_CHECKLIST.md` 从被忽略的 `.workbuddy/memory/` 迁入 `lovespace-memory/`，现随父仓库纳入版本控制；同步修正 7 处因单仓库改造而过时的表述（基线分支、P0 分支策略、二次提交说明、P0 门禁、回滚与嵌套仓库风险）。
- [文档] 新增 `SESSION_BOOTSTRAP.md`（新会话入口）、`CHANGELOG.md`（本文件）、`TODO.md`（待办追踪）；`INDEX.md` 增补四份文档的路由与加载顺序。
- [文档] `SESSION_BOOTSTRAP.md` 在 SOP 一节内增补「开场指令模板」：可直接复制的完整版 / 极简版 / 四种场景改写 / 四个常见坑，供新会话第一条消息触发上下文恢复闭环。
- [结构] 本次会话全部改动提交至父仓库 `main`（4 个新文件 + 1 个修改），**仅 commit、未 push**；提交 hash 见 `git log -1`。

### 会话 B · 前端 V2 重构规划定稿

- [决策] D1–D6 定稿，清单升级为**终版 v1.0**（431 行 / 167 个勾选项 / 120 条逐文件处置，无待定项）：D1 自建图标零图标库；D2 引入 TanStack Query v5；D3 桌面优先 ≥1280 只读降级；D4 无设计稿页按 token 重绘；D5 Fontsource 本地自托管；D6 自建 `useForm` + 原生日期控件。
- [文档] 新增第 0.1 节最终依赖清单、第 8 节 D1–D6 详解、第 9 节 R-D1~R-D6 风险、第 10 节对应验收；核实 TanStack Query v5 最低 React 18.0、两个 Fontsource 包均为 OFL-1.1。
- [文档] 生成逐文件重构任务清单：120 个现有文件全覆盖（RW 51 / ADJ 22 / KEEP 15 / DEL 14 / MERGE 11 / SPLIT 7）+ 新增文件任务 + P0–P6 门禁。
- [文档] 只读完成前端现状分析与 UI 设计稿解读：确认 13 个画板、设计 token、布局骨架差异、53 文件含 antd import / 40 组件符号 / 73 个唯一端点字符串；识别出 `AILoveQA.tsx` 1321 行、无响应拦截器、4 套并行色值等结构问题。
- [决策] 用户确认三项重构前提：完全移除 antd + 自建 UI/Tailwind；维持 Vite 5 / React 18 / Tailwind 3；新分支重写且后端契约冻结。

### 会话 A · 聚合仓库建立

- [结构] 根目录 `meng-lovespace` 初始化为聚合 Git 仓库（`git init -b main` → fetch → `reset --mixed origin/main` → restore），未使用 `--force` / `--allow-unrelated-histories`。
- [结构] 提交 `0d92c2d chore: 聚合 lovespace 各子项目源码并统一根目录 .gitignore`，共 482 个文件；新建根 `.gitignore` 合并各子项目规则并排除 `.workbuddy/`、IDE、构建产物、本地配置。
- [安全] 已知：`lovespace-user/src/main/resources/application.yml` 含明文数据库凭据，随该提交进入 GitHub 历史；仓库若公开需脱敏并清理历史。

## 历史里程碑（来自三个原子仓库的提交历史，仅供溯源）

| 日期 | 仓库 | 提交 | 内容 |
|---|---|---|---|
| 2026-10-20 | lovespace-memory | `865a1cd` | 情侣记忆 RAG 设计文档与分阶段实施计划 |
| 2026-06-19 | lovespace-frontend | `24333bf` | 重构恋爱问答界面并优化用户体验 |
| 2026-06-18 | lovespace-backend | `9b6ceeb` | 管理端相册/情侣/仪表盘/问答/纪念日/私信/计划管理 |
| 2026-06 | — | — | RAG 分阶段优化计划、情侣行程规划 Agent P0–P3 计划（详见 `RAG_PHASED_OPTIMIZATION.md` / `TRAVEL_PLANNER_AGENT.md`） |
| 2026-05 | — | — | RAG 优化四项落地：Embedding 缓存、Prompt 压缩、Latency 埋点、检索可视化（详见 `RAG_OPTIMIZATION.md`） |

> 三个原子仓库的完整历史保留在工作区外备份目录，可用 `git --git-dir=<备份>/<name>.git log` 查阅；恢复方法见备份目录内 `README.md`。
