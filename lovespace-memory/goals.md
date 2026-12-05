# 最终目标

构建 **LoveSpace（小满）** 情侣向全栈应用：覆盖认证与资料、情侣绑定、恋爱时间轴、情侣相册、私密消息、共同计划、纪念日、AI 情感能力与 admin 后台，支持本地开发、前后端联调与后续迭代。

## 一、产品范围（已落地）

1. **基础与认证**：Spring Boot 多模块（Java 21）+ MySQL/Redis；手机号注册/登录、JWT、Redis 登出黑名单；可选分布式 Session。前端 React 18 + Vite 5 + TS + Tailwind 3 + TanStack Query 5，零 UI 组件库（V2 已移除 antd）。
2. **情侣与记录**：绑定/邀请/开始日/解除；时间轴 CRUD、分页、可见性、心情与位置、图片/视频、点赞评论；相册 CRUD、照片分页、分片上传、收藏、改名与元数据编辑（含拍摄地点）。
3. **沟通与计划**：私密消息 REST + WebSocket 实时推送 + 定时 + 撤回；共同计划含任务、消费流水、预算汇总与进度同步。
4. **纪念日与前端体验**：`memorial_days` 月日循环 + 倒计时 API；画板 02 首页与 01/03–12 共 13 个画板重绘，桌面优先（1440×960 验收、1280 最低），固定 240px 侧栏 + 64px 顶栏 + 48px 页边距、无 Footer；自建日历/下拉浮层、周一起始；相册最近回忆轮播与纪念日拍立得照片墙。
5. **AI 能力**：通用对话、情感分析、情书生成、恋爱问答 RAG（Milvus + DashScope 嵌入 + Redis 多轮 + SSE 流式 + 引用来源）、旅游规划单次 LLM（Agent 化未实施）。admin 后台 8 个 CRUD 路由 + 仪表盘，按 token 重绘。

## 二、质量与运维目标

1. 构建可重复通过：`npm run build` / `lint` / `typecheck` / `check:colors` 与后端 Maven 编译；端点冻结基线 73 + 业务新增 1 = 74。
2. 关键配置与决策落入 `lovespace-memory/`（本目录），随根目录 Git 仓库共享；新会话从 [SESSION_BOOTSTRAP.md](./SESSION_BOOTSTRAP.md) 恢复上下文。
3. 待补齐：端到端冒烟、逐页视觉留档、前端单测与 CI、根目录 `docker-compose.yml` / `env.example`（当前缺失，详见 [DEPLOYMENT.md](./DEPLOYMENT.md) 与 [TODO.md](./TODO.md)）。

## 三、非当前范围

- `LOVE_MEMORY_RAG.md`（情侣私有记忆双库）与 `TRAVEL_PLANNER_AGENT.md`（行程规划 Agent）仅为设计/计划，未实施。
- 移动端专属视觉、刷新 token、后台计划页任务/消费子表展开均不在当前交付范围。
