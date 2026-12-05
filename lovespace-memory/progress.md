# 实时进度

> 本文件只记录**当前状态与必要历史脉络**。逐文件任务以 [FRONTEND_REFACTOR_V2_CHECKLIST.md](./FRONTEND_REFACTOR_V2_CHECKLIST.md) 为准，待办以 [TODO.md](./TODO.md) 为准，改动流水见 [CHANGELOG.md](./CHANGELOG.md)。

## 一、状态快照（2026-12-05）

- 仓库：根目录 `meng-lovespace` 为唯一 Git 仓库；工作分支 `refactor/ui-v2` @ `5d4776b`，已同步 `origin/refactor/ui-v2`。本地 `main` @ `c4283b5` 作回滚基线（未推送），`origin/main` 仍 `0d92c2d`。
- 主线：前端 V2 重构 P0–P6 全部完成，2026-12-05 进入功能迭代与缺陷修复期；暂无进行中的重构阶段。
- 门禁（当前 HEAD 复验）：`npm run build` 通过（12.62s，主包 86.93 kB，ECharts 1,036 kB 独立加载）、`npm run lint` 0 problem、`npm run check:colors` 新增硬编码色值 0。
- 契约：`services/` 唯一 `/api/v1` 端点字符串 **74** 个（冻结 73 + 业务新增修改密码 1）；另有 WS `/ws/chat`、SSE `love-qa/chat/stream`、分片上传。
- 下一步：端到端联调冒烟、补齐缺失的根目录部署编排文件、逐页视觉留档、单测与 CI。详见 [TODO.md](./TODO.md)。

## 二、后端现状（`lovespace-backend`）

- 结构：Spring Boot 3.4.x 多模块 Maven（Java 21）：`lovespace-common`（`ApiResponse` 等）、`lovespace-ai`（LLM/嵌入/Milvus RAG/旅游规划）、`lovespace-user`（可启动服务，8081，依赖 `lovespace-ai`）。
- 业务链路：手机号注册/登录与 JWT（Redis 登出黑名单）、个人资料与头像、情侣绑定/邀请/开始日/解除、时间轴（图片/视频、区间筛选、可见性、分页、点赞评论）、相册（相册与照片 CRUD、分页、收藏、分片登记）、私密消息（REST + 原生 WebSocket + 定时派发 + 2 分钟内撤回）、共同计划（计划/任务/消费流水/预算汇总）、纪念日（月日循环 + `/next`、`/upcoming` + Redis 缓存）。
- AI：通用 `/ai/chat`、情感分析 `/ai/emotion`、情书 `/ai/love-letter`、恋爱问答 RAG `/ai/love-qa/*`（入库/文档台账/非流式 chat/SSE `chat/stream`/历史）、旅游规划 `/ai/travel/plan`（单次 LLM，Agent 化尚未实施）。RAG 含 DashScope 嵌入、Milvus 集合自检、Redis 多轮记忆与 MySQL 持久化；已落地 Embedding 缓存、Prompt 压缩、6 阶段 Latency 埋点、`retrieved` SSE 事件、coupleId 隔离与混合检索（向量 + MySQL FULLTEXT，RRF 融合）、L1 重排与历史引用快照。
- 2026-12-05 新增：`PUT /api/v1/user/profile/password`（旧密码错误 40020、新旧相同 40021），`services/auth.ts` 同步；前端 Profile 页弹窗含二次确认。
- 表脚本位于 `lovespace-user/src/main/resources/sql/`；存量库升级顺序与新增 FULLTEXT / 引用快照脚本见 [blockers.md](./blockers.md)。
- 定时任务：定时消息派发（15s）、分片会话清理、纪念日缓存预热。

## 三、前端现状（`lovespace-frontend`）

- 栈：Vite 5 / React 18 / TypeScript 5.9 / Tailwind 3 / TanStack Query 5 / Zustand 4 / axios / dayjs / ECharts；**零 UI 组件库**，antd 已物理移除。字体为本地自托管 Noto Sans SC + Outfit。
- 结构：`app/`（router / providers / ErrorBoundary / navigation）、`components/{ui,common,layout,feature}`、`design/`、`hooks/`、`lib/`、`pages/{album,chat,loveqa,plan,admin}`、`services/`、`stores/`、`styles/`、`types/`、`utils/`。服务端状态全量走 Query；Zustand 仅留 `authStore` / `coupleStore` 的客户端状态。
- 布局与路由：固定 240px 侧栏 + 64px 顶栏 + 48px 页边距、无 Footer、9 项主导航（含「个人中心」、不含「情感洞察」）、根容器 `min-width:1280`，<1280 横向滚动只读降级。`app/router.tsx` 共 24 个 lazy 路由：`/couple`（`/` 重定向）、`/timeline`、`/album`、`/album/:albumId`、`/chat`、`/plan`、`/memorial`、`/love-qa`、`/love-letter`、`/profile`、`/emotion`、`/inbox`、`/showcase`、`/login`、`/register`、8 个 admin CRUD 路由及 `/admin/login`、`/admin/forbidden`、`/admin` 仪表盘。
- 关键交互：自建 `ui/Select.tsx` 浮层（键盘导航、>8 项搜索、ESC 层级关闭）与 `ui/DatePicker.tsx` 日历弹层（portal + fixed，空间不足上翻、视口 clamp、跟随滚动，支持时:分）；13 个表单统一 `useForm` + dayjs。相册首页「最近回忆」4s 轮播，纪念日拍立得错落照片墙（请求层 Fisher-Yates 抽样 50→12），照片信息可填拍摄地点并在大图/墙/轮播展示。问答页为画板 09 三栏布局，SSE 流式增量 + 会话切换 + 知识库管理；引用来源以最多 4 条标签展示（V1 的正文锚点点击高亮未保留）。
- 后台：`AdminCrudPage` + `configs.tsx` 9 份配置覆盖 8 个 CRUD 路由（问答文档/会话双 Tab），另有仪表盘；`/emotion` 为无设计稿页按同一 token 重绘。
- 实时通道与上传：`lib/ws.ts` + `useChatSocket` 指数退避/卸载清理，`lib/sse.ts` + `useSseChat` 带 `AbortController` 与 `onDone` 后 `reset()` 防双回复；分片上传 3 路并发、重试、取消、进度与失败清 key。`services/http.ts` 401 统一清 token + `queryClient.clear()` + 跳转；token 刷新机制仍未实现。

## 四、部署与环境

- 已跟踪：`lovespace-backend/Dockerfile`、`lovespace-frontend/Dockerfile`、`lovespace-frontend/nginx.conf`（反代 `/api`、`/local-files`、`/ws` 并透传 Upgrade）、`lovespace-frontend/.env.example`（`VITE_API_BASE_URL`、`VITE_SESSION_DISTRIBUTED`）。
- **未跟踪/缺失**：根目录 `docker-compose.yml` 与 `env.example`。`DEPLOYMENT.md` 给出参考目录结构、环境变量与排查方法，但不是可直接 `docker compose up` 的现成编排。
- 本机注意：`HTTP_PROXY` / `HTTPS_PROXY` 会让 `127.0.0.1` 请求返回 502，本地验收用 `curl --noproxy '*'`，无头浏览器加 `--no-proxy-server`；`npm ci` 需临时指定 npmjs registry（lock 中部分 tarball 指向 npmmirror 且返回 400）。

## 五、历史脉络（仅保留决策背景）

- **前端 V1 → V2**：旧版以 Ant Design + `AppLayout` + `max-w-6xl` + Footer 为主；V2 决策为完全移除 antd、自建 UI/Tailwind、维持框架版本、`refactor/ui-v2` 新分支重写并冻结后端契约。D1–D6 与 120 文件处置见重构清单；D6 后续按用户需求演进为自建日历/下拉浮层，零第三方库结论不变。
- **基础设施与业务演进**：手机号账号与按手机号邀请、分布式 Session（可选）、公共分片上传（替代旧 `/timeline/uploads`）、Range 静态访问、后台 RBAC、MySQL/Milvus RAG 与多轮记忆、相册/计划/纪念日等相关历史实现要点已沉淀到 [decisions.md](./decisions.md) 与 [PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md)，不再逐任务复述。
- **RAG 阶段优化**：阶段 1（摄入/文档台账/隔离）与阶段 2（过滤、阈值、L1 重排、混合检索、引用快照 P2-A/B/C/E）已完成；下一步为阶段 3 韧性或 P2-D Query 增强，见 [RAG_PHASED_OPTIMIZATION.md](./RAG_PHASED_OPTIMIZATION.md)。
- **未实施设计**：`LOVE_MEMORY_RAG.md`（情侣私有记忆双库）与 `TRAVEL_PLANNER_AGENT.md`（行程规划 Agent，P0 尚未开始）为规划文档，不代表现有功能。
