# lovespace-memory/ 索引（按需加载）

本目录用于会话衔接与项目上下文。**新开会话窗口时请先读 [SESSION_BOOTSTRAP.md](./SESSION_BOOTSTRAP.md)**（状态快照 + 约束 + 必读顺序），再回到本文件按任务只打开需要的文档，不必一次加载全部。

## 按任务快速路由

| 场景 | 打开文件 |
|------|------------|
| **新会话恢复上下文**（当前状态、不可违背的约束、必读顺序） | [SESSION_BOOTSTRAP.md](./SESSION_BOOTSTRAP.md) |
| **改动记录**（时间倒序，看上次会话改了什么） | [CHANGELOG.md](./CHANGELOG.md) |
| **待办追踪**（当前焦点、P0–P6 看板、续接点） | [TODO.md](./TODO.md) |
| **前端 V2 重构**（逐文件任务、D1–D6、阶段门禁） | [FRONTEND_REFACTOR_V2_CHECKLIST.md](./FRONTEND_REFACTOR_V2_CHECKLIST.md) |
| 代码风格、分层、前后端约定、注释与日志 | [CODING_RULES.md](./CODING_RULES.md)（V2 口径，已移除 antd 相关规则） |
| 仓库目录、模块职责、API/路由速查 | [PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md) |
| 架构决策、库表、认证、WebSocket、业务规则细节 | [decisions.md](./decisions.md) |
| 当前实现进度、功能清单、联调说明 | [progress.md](./progress.md) |
| 环境依赖、脚本顺序、已知风险与非阻塞项 | [blockers.md](./blockers.md) |
| 产品与技术目标、范围 | [goals.md](./goals.md) |
| Docker、nginx、MinIO、构建与 403 等问题 | [DEPLOYMENT.md](./DEPLOYMENT.md) |
| 恋爱问答 RAG、Milvus、前后端路径与注意点 | [love-qa-rag.md](./love-qa-rag.md) |
| RAG 优化专项（Embedding 缓存、Prompt 压缩、Latency 埋点、检索可视化） | [RAG_OPTIMIZATION.md](./RAG_OPTIMIZATION.md) |
| **RAG 分阶段优化计划**（摄入→召回→韧性→观测；任务拆解与 Sprint） | [RAG_PHASED_OPTIMIZATION.md](./RAG_PHASED_OPTIMIZATION.md) |
| **情侣行程规划 Agent**（P0–P3 计划，**未实施**） | [TRAVEL_PLANNER_AGENT.md](./TRAVEL_PLANNER_AGENT.md) |
| **情侣记忆 RAG**（双库设计，**设计已定稿、未实施**） | [LOVE_MEMORY_RAG.md](./LOVE_MEMORY_RAG.md) |
| **情侣记忆 RAG 设计评审**（问题清单 / 优化方案 / 可执行计划） | [LOVE_MEMORY_RAG_REVIEW.md](./LOVE_MEMORY_RAG_REVIEW.md) |

## 文件一览（一句话）

| 文件 | 用途 |
|------|------|
| **SESSION_BOOTSTRAP.md** | **新会话第一入口**：30 秒速览、必读 SOP、当前主线与 D1–D6、不可违背的约束、目录与已知风险 |
| **CHANGELOG.md** | 改动记录：时间倒序、append-only，记录每次会话做了什么 |
| **TODO.md** | 待办追踪：P0 当前焦点、P0–P6 阶段看板、本次会话完成项、其他待办与阻塞 |
| **FRONTEND_REFACTOR_V2_CHECKLIST.md** | **前端 V2 重构终版 v1.0**：120 条逐文件处置（已勾选）、冻结契约、token、自建组件、D1–D6、风险与全局验收（仅 4 项待验收） |
| **INDEX.md** | 本索引：路由表 + 文件清单，供新窗口按需拉取上下文 |
| **CODING_RULES.md** | 编码规则：后端/前端风格、注释、日志；与 `decisions.md` 一并生效 |
| **PROJECT_STRUCTURE.md** | 根目录与前后端目录说明、API 与前端路由速查 |
| **decisions.md** | 关键决策：模块划分、DB、JWT/Session、WS、纪念日与前端 IA 等 |
| **progress.md** | 当前状态快照：后端/前端现状、部署缺口、必要历史脉络（详细流水见 CHANGELOG） |
| **blockers.md** | 障碍与依赖：JDK/MySQL/Redis 脚本、注意事项 |
| **goals.md** | 最终目标与拆解 |
| **DEPLOYMENT.md** | 容器化部署（含 **Milvus/etcd**、与业务 **共用 MinIO**、后端 fat jar 构建说明）、MinIO 公网 URL 与桶策略 |
| **love-qa-rag.md** | 恋爱知识库 RAG：`lovespace-ai`（含 RAG）默认打入 user、**DashScope 嵌入** + Milvus、集合启动自检；含 **多轮记忆（多消息 LLM + Redis/MySQL 回填）**、**SSE 流式 `/chat/stream`**、前端页布局与滚动约定；**2026-05 新增**：Embedding 缓存（Redis）、Prompt 压缩（去重+截断）、Latency 埋点（6 阶段计时）、检索可视化（SSE `retrieved` 事件） |
| **RAG_OPTIMIZATION.md** | **2026-05 新增**：RAG 模块四项优化详解——Embedding 缓存、Prompt 压缩、Latency 埋点、检索可视化的设计决策、实现要点与预期收益 |
| **RAG_PHASED_OPTIMIZATION.md** | **2026-06 新增**：RAG 后续分阶段优化计划——阶段 1 摄入、阶段 2 召回/过滤/重排、阶段 3 缓存/隔离/限流/降级、阶段 4 观测/评测/发布；含 DoD、表结构建议、API、Sprint 路线图；**§9 会话接续 checklist** |
| **TRAVEL_PLANNER_AGENT.md** | **2026-06 新增，未实施**：情侣行程规划 Agent 分阶段计划——P0 契约、P1 天气+高德数据增强、P2 Agent 工具循环、P3 POI 向量+前端+共同计划 |
| **LOVE_MEMORY_RAG.md** | **2026-06 新增，未实施**：情侣私有记忆双库设计（时间轴/相册/纪念日自动入库）与分阶段任务 |

## 建议加载顺序（典型任务）

0. **任何新会话**：`SESSION_BOOTSTRAP.md`（状态与约束）→ `CHANGELOG.md`（最近改动）→ `TODO.md`（当前待办）→ 再按本表选领域文档。
1. **改接口或 Controller**：`PROJECT_STRUCTURE.md`（路径速查）→ 必要时 `decisions.md`（安全/参数约定）。
2. **改表或迁移**：`decisions.md`（表与字段约定）→ `blockers.md`（脚本依赖顺序）。
3. **改前端页面或 API 调用**：`CODING_RULES.md`（请求/超时/状态）→ `PROJECT_STRUCTURE.md`（路由与服务文件位置）。
4. **部署或线上资源 URL**：`DEPLOYMENT.md` → `blockers.md`（MinIO/代理）。
5. **恋爱问答 / Milvus RAG**：`love-qa-rag.md` → 必要时 `PROJECT_STRUCTURE.md`（路径）与 `lovespace-user` 的 `application.yml`。
6. **RAG 优化专项（缓存/压缩/埋点/可视化）**：`RAG_OPTIMIZATION.md`（已落地设计）→ `love-qa-rag.md`（接口与配置）→ `decisions.md`（架构决策）。
7. **RAG 后续迭代 / Sprint 规划**：`RAG_PHASED_OPTIMIZATION.md`（分阶段任务拆解）→ `love-qa-rag.md`（现状）→ `progress.md`（进度）。
8. **情侣行程规划 Agent**：`TRAVEL_PLANNER_AGENT.md`（P0–P3 计划与验收）→ `decisions.md` §旅游规划 → `lovespace-ai/.../travel/` 源码。
9. **前端 V2 重构**：`SESSION_BOOTSTRAP.md` → `TODO.md`（确认当前阶段）→ `FRONTEND_REFACTOR_V2_CHECKLIST.md`（只读该阶段章节）→ 必要时 `PROJECT_STRUCTURE.md`。

## 与 WorkBuddy 的配合

- 编码规则以 [CODING_RULES.md](./CODING_RULES.md) 为准；仓库内没有 `.cursor/rules/` 目录（旧文档引用已失效）。
- **上下文权威源**：本目录随根目录唯一 Git 仓库纳入版本控制；`.workbuddy/memory/` 是工具本地工作记忆（被 `.gitignore` 忽略），冲突时以本目录为准。
