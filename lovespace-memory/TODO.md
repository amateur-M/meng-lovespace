# 待办追踪

> 用途：新会话的**续接点**与阶段看板。逐文件任务明细以 [FRONTEND_REFACTOR_V2_CHECKLIST.md](./FRONTEND_REFACTOR_V2_CHECKLIST.md) 为唯一权威源。
> 标记：`- [ ]` 未开始 · `- [x]` 已完成 · 进行中在条目后标 `← 进行中`。
> 写回规则：开始/完成一项就更新本文件；产生实质改动就追加 [CHANGELOG.md](./CHANGELOG.md)；决策变化同步 `decisions.md` 与 [SESSION_BOOTSTRAP.md](./SESSION_BOOTSTRAP.md)。

## 一、当前焦点：联调验收与工程化补齐（重构主线已完成）

**P0–P6 已于 2026-11-09 全部落地**，2026-12-05 追加功能迭代与缺陷修复；当前 HEAD `5d4776b` 已推送至 `origin/refactor/ui-v2`。复验：build 通过（主包 86.93 kB）、lint 0 problem、新增硬编码色值 0、`services/` 唯一端点 74 个。下一步不是继续重写页面，而是：

1. 连本地后端（`127.0.0.1:8081`）做**端到端冒烟**：登录 → 首页 → 时间轴（写/赞/评 + 心情下拉）→ 相册（建/传/收藏/删除 + 首页轮播 + **照片地点编辑与展示** + 灯箱）→ 私信（WS 实时 + 定时 + 撤回）→ 计划（任务/消费/进度 + 各表单下拉键盘/搜索）→ 纪念日（照片墙随机抽样复核）→ 问答（SSE 流式 + 知识库入库）→ 个人中心（**修改密码 40020/40021 路径** + 性别下拉）→ 后台 8 个 CRUD 路由（问答页含文档/会话双 Tab）。
2. 逐页对照 13 个画板做视觉复核（本次已核 02 首页 1440/1280、01 登录 1440，其余页面按同一 token 实现，尚未逐页截图留档）。
3. 补工程化欠账：单测、CI、ESLint/Prettier 在 CI 中固化。

### 功能迭代（2026-12-05 已交付，重构主线外）

- [x] 日期选择组件重设计：自建日历弹层替换原生 `input[type=date]`，API 兼容 12 处调用（`fadb4b9`）。
- [x] 相册首页「最近回忆」轮播：自动播放 + 描述浮层，相册网格保留为一览导航（`8dea6fc`）。
- [x] 纪念日照片墙随机抽样：候选池 50 张洗牌取 12，请求层抽样保渲染纯净（`13c0143` + `15dc1f0`）。
- [x] 修改密码端到端：后端 `PUT /api/v1/user/profile/password` + Profile 页弹窗（`ab3914e`）。
- [x] 弹窗输入失焦修复 + Input/Switch 视觉优化 + 拍立得照片墙 v1（`9bb5c56`）。
- [x] 下拉组件重设计：自建浮层替换原生 `select`，10 处调用零改动，时/分下拉同步复用（`a91da78`）。
- [x] 照片信息新增拍摄地点：编辑表单 + 大图/照片墙/轮播展示，后端零改动（`13c2afa`）。
- [x] 四项缺陷修复（会话 J，`ec2754e`/`2da66eb`/`69a41e9`）：日历弹层 portal 化不再被截断/撑大页面；问答一次发送单条回复；照片弹窗固定高度尺寸稳定；幻灯片播放只展示图片。
- [ ] 联调验证上述新功能（随机抽样刷新行为、日历 min/max、修改密码错误路径、下拉浮层键盘与 ESC 层级关闭、相册下拉搜索、地点保存/清空/展示，以及**定时消息处日历弹层上翻/跟随滚动、问答单回复、照片弹窗尺寸、幻灯片暂停/恢复**）。

### P6 已完成（2026-11-09）

- [x] `antd` / `@ant-design/cssinjs` 物理移除，`src` 内 antd import 归零。
- [x] ESLint `no-restricted-imports` 提升为全局。
- [x] 24 个路由 `React.lazy` + `Suspense`；`manualChunks` 拆 react / echarts / query；主包 2,725 kB → 86 kB。
- [x] 删除 7 个未引用静态资源与 `src/assets`、`src/layouts`、`src/theme` 残留；新增 `npm run typecheck`。
- [x] 门禁：build 7.16s、lint 0 problem、check:colors 0、端点 diff 0。

### P5 已完成（2026-11-09）

- [x] `AdminCrudPage` 通用模板 + `configs.tsx` 9 份配置，覆盖 8 个后台 CRUD 路由（问答路由含文档/会话双 Tab）。
- [x] 相册后台照片子列表、问答后台文档/会话双 Tab、仪表盘统计卡。
- [x] `/emotion` 重绘，ECharts 23 处 hex 改为 `design/tokens.ts`。

### P4 已完成（2026-11-09）

- [x] 问答页三栏重绘（会话 / SSE 流式对话 / 知识库 + 推荐问题）。
- [x] SSE 解析移入 `lib/sse.ts` + `hooks/useSseChat.ts`（卸载中止）；WS `lib/ws.ts` + `hooks/useChatSocket.ts`（指数退避、卸载清理、`setQueryData`）。
- [x] 分片上传 3 路并发 + 重试 + 取消 + 进度 + 失败清理 key。

### P3 已完成（2026-11-09）

- [x] 画板 01/03/04/05/06/07/08/10/11/12 全部重绘；`/album/:albumId` 新增。
- [x] 服务端列表缓存全部改为 Query（`useQuery` / `useInfiniteQuery`），页面无 `useState` 列表缓存。
- [x] 13 个表单迁移至 `useForm`（登录、注册、回忆、相册名、照片信息、计划、任务、消费、纪念日、资料、改开始日、接受邀请、后台登录）。

### P2 已完成（2026-11-09）

- [x] 布局壳（240/64/48、9 项导航、无 Footer、`min-width:1280`）、`app/router.tsx` + 守卫、`ErrorBoundary`。
- [x] 画板 02 首页样板 + 首个 `useQuery`；`/` → `/couple`。
- [x] 1440×960 与 1280 双档截图核对；<1280 横向滚动不塌陷。

### P0 / P1（2026-11-09，详见 CHANGELOG 会话 D/E）

- [x] 分支 / 旧依赖基线 / 3 个新依赖 / Query 装配 / 契约冻结（`b031660`）。
- [x] tokens 生成器、45 图标、22 个自建组件、D5 字体、D6 useForm、Showcase（`028851e` / `d129510`）。

## 二、阶段看板（P0–P6）

| 阶段 | 内容 | 门禁摘要 | 状态 | 完成日期 |
|---|---|---|---|---|
| P0 | 分支 / 基线 / 依赖 / Query / 契约冻结 | build 通过；73 端点 diff 0 | **已完成** | 2026-11-09 |
| P1 | tokens、组件库、图标、字体、Showcase | 0 硬编码色值；无 Google Fonts | **已完成** | 2026-11-09 |
| P2 | 布局壳 + 首页样板 + 首个 useQuery | 1440/1280 双档；9 导航；`/` 重定向 | **已完成** | 2026-11-09 |
| P3 | 11 个画板页（01、03–08、10–12）+ Query 迁移 + 13 表单 | 每页对画板；列表 useState 缓存 0 | **已完成** | 2026-11-09 |
| P4 | 画板 09 + WS/SSE + 分片上传 | SSE 增量、WS 清理、上传取消/重试/清理 | **已完成** | 2026-11-09 |
| P5 | 后台 9 页 + `/emotion` | AdminCrudPage 覆盖；ECharts token 化 | **已完成** | 2026-11-09 |
| P6 | 清理、lazy 分包、a11y、删除 antd | antd=0；主包 86 kB；lint 0 | **已完成**（测试/CI 除外） | 2026-11-09 |

## 三、已完成（仓库与文档）

- [x] 单仓库改造、`lovespace-memory/` 迁入 Git，核心上下文文档（SESSION_BOOTSTRAP / CHANGELOG / TODO / INDEX）建立。
- [x] P0–P6 代码提交：`e77170f` / `b031660`（P0）、`028851e` / `d129510`（P1）、`26ac2ab`（P2）、`49c15b7` / `52c9583`（P3）、`5a51128`（P4）、`6883a1d`（P5）、`0c8c038`（P6）；`main` 保持 `c4283b5`（未推送），`refactor/ui-v2` 当前 @ `5d4776b` 已推送。
- [x] 2026-12-05 功能迭代五连提交：`9bb5c56` / `fadb4b9` / `8dea6fc` / `13c0143`+`15dc1f0` / `ab3914e`（见 CHANGELOG 会话 H）。
- [x] 2026-12-05 会话 I 两连提交：`a91da78`（下拉组件）/ `13c2afa`（照片地点）+ 文档写回（见 CHANGELOG 会话 I）。
- [x] 2026-12-05 会话 J 三连提交：`ec2754e`（日历弹层 portal）/ `2da66eb`（问答单回复）/ `69a41e9`（照片弹窗尺寸 + 幻灯片纯图片）。

## 四、其他待办（非重构主线）

- [ ] **部署编排文件缺失**：仓库根没有 `docker-compose.yml` / `env.example`（仅有后端/前端 Dockerfile、前端 nginx.conf、前端 `.env.example`）；需按 `DEPLOYMENT.md` 的参考结构补齐并实际验证，再执行端到端冒烟。
- [ ] **SSE 代理缓冲**：`nginx.conf` 当前只在 `/local-files` 关闭 `proxy_buffering`，`/api` 未关闭；生产联调问答流前需为 SSE 路径补 `proxy_buffering off` 与 ≥120s 读超时。
- [ ] **单测（P6 未完成部分）**：`useForm`（required / 手机号 / 邮箱 / 密码 / 日期区间 / 金额）、`queryKeys` 唯一性、13 个表单提交回归；需先选定 vitest 并新增 devDependency。
- [ ] **CI**：GitHub Actions 跑 `npm ci`（需 `--registry=https://registry.npmjs.org --replace-registry-host=always`）+ `typecheck` / `lint` / `build` / `check:colors`。
- [ ] **逐页视觉留档**：13 个画板逐页截图（现仅 01 登录、02 首页已核），建议连后端后用真实数据补齐。
- [ ] 后台「计划」页的任务/消费子列表（`fetchAdminPlanTasks` / `fetchAdminPlanExpenses` 已存在，页面尚未展开子表）。
- [ ] `/showcase` 开发验收页是否保留：当前可从 `/showcase` 访问，P6 未删除。
- [ ] 字体产物瘦身：`dist/` 中 8 个 woff 不会被浏览器请求（Fontsource 双格式声明），可改自定义 `@font-face` 只引 woff2。
- [ ] 可选：`@fontsource` 只保留 400/600 两字重，进一步压缩首屏体积（当前中文 4 字重各约 1.1 MB）。
- [ ] 工作区外残留：`.meng-lovespace-git-backup-20261109`、`.meng-lovespace-nm-bak-20261109`、`.meng-edge-*`、`.meng-*.png`、`.meng-board02.*`（均非仓库内容，确认后可删）。
- [ ] 安全项：后端 `application.yml` 明文数据库凭据脱敏，并在仓库公开前清理 Git 历史。
- [ ] 「记住我」新语义（sessionStorage）需在联调时验证：关闭标签页后应要求重新登录。
- [ ] **RAG 后续阶段**：阶段 1/2 已落地（含 P2-A/B/C/E），下一步为阶段 3 韧性或 P2-D Query 增强，见 `RAG_PHASED_OPTIMIZATION.md`；存量库需按 `blockers.md` 补执行新增 SQL。
- [ ] **未实施的计划文档**：`LOVE_MEMORY_RAG.md` **设计已定稿（2026-12-05，9 项决策见其 §10 与 `decisions.md`）**，只差启动拍板即可按 §6 的 S0 开工（评审与 P0 缺陷清单见 `LOVE_MEMORY_RAG_REVIEW.md`）；`TRAVEL_PLANNER_AGENT.md`（P0 尚未开始）处于设计阶段，按 D7 决策后置于记忆 RAG 之后。

## 五、阻塞

- 无硬阻塞。前端已不依赖 antd，可在无后端时构建；端到端冒烟需本地后端 8081 + Redis + MySQL + Milvus（问答/情感分析依赖）。
- 环境备忘 1：lock 中部分 tarball 仍指向 `registry.npmmirror.com` 且当前返回 400，`npm ci` / `npm install` 需追加 `--registry=https://registry.npmjs.org --replace-registry-host=always`。
- 环境备忘 2：本机 `HTTP_PROXY` / `HTTPS_PROXY` 会让 `127.0.0.1` 请求返回 502，本地验收用 `curl --noproxy '*'`，无头浏览器加 `--no-proxy-server`。
