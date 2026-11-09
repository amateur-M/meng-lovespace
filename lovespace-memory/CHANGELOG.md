# 改动记录

> 记录规则：**时间倒序**；完成实质改动后在最上方对应日期分组**追加一行**，不覆盖历史。
> 标签：`[结构]` 仓库/目录 · `[文档]` 文档 · `[决策]` 方案定稿 · `[前端]` · `[后端]` · `[修复]` · `[安全]`。
> 本文件记录「做了什么」；「要做什么」写在 [TODO.md](./TODO.md)，逐文件明细以 [FRONTEND_REFACTOR_V2_CHECKLIST.md](./FRONTEND_REFACTOR_V2_CHECKLIST.md) 为准。

## 2026-11-09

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
