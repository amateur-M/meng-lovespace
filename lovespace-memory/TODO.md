# 待办追踪

> 用途：新会话的**续接点**与阶段看板。逐文件任务明细以 [FRONTEND_REFACTOR_V2_CHECKLIST.md](./FRONTEND_REFACTOR_V2_CHECKLIST.md) 为唯一权威源（167 个勾选项），本文件不复制明细。
> 标记：`- [ ]` 未开始 · `- [x]` 已完成 · 进行中在条目后标 `← 进行中`。
> 写回规则：开始/完成一项就更新本文件；产生实质改动就追加 [CHANGELOG.md](./CHANGELOG.md)；决策变化同步 `decisions.md` 与 [SESSION_BOOTSTRAP.md](./SESSION_BOOTSTRAP.md)。

## 一、当前焦点：前端 V2 重构 P0（下一步就做这个）

前置条件：`node_modules` 缺失，`npm run build` / `lint` 从未实测。

- [ ] 在**根目录** `meng-lovespace` 执行 `git checkout -b refactor/ui-v2`（`main` 保持不动，作回滚基线）。
- [ ] `npm ci` 建立旧依赖基线，跑 `npm run build` / `npm run lint`，结果回填清单第 1 节。
- [ ] 按清单第 0.1 节调整依赖：移除 `antd` / `@ant-design/cssinjs`，新增 `@tanstack/react-query@^5`、`@fontsource/noto-sans-sc`、`@fontsource/outfit`，`npm install` 生成新 lock。
- [ ] 装配 `QueryClientProvider`（D2，401 清缓存）。
- [ ] 冻结契约层：`services/` + `types/` 单独提交，73 个端点 diff 为 0。
- [ ] 抽取 `services/message.ts`，把 `Chat.tsx` 直连的 5 个 `/api/v1/messages` 接口收回 service 层。
- [ ] P0 门禁：`npm run build` 通过、端点 diff 0、lock 依赖与第 0.1 节一致。

## 二、阶段看板（P0–P6）

| 阶段 | 内容 | 门禁摘要 | 状态 | 完成日期 |
|---|---|---|---|---|
| P0 | 分支 / 基线 / 依赖 / Query / 契约冻结 / message service | build 通过；73 端点 diff 0；`main` 未改动 | 未开始 | — |
| P1 | tokens、自建 UI 组件、图标、字体、Showcase、ESLint 禁 antd | Showcase 对照 `00 规范`；0 处硬编码色值；无 Google Fonts 请求 | 未开始 | — |
| P2 | 布局壳 + 首页样板（画板 02）+ 首个 `useQuery` | **视觉验收关**：1440/1280 双档截图、240px 侧栏、64px 顶栏、9 项导航 | 未开始 | — |
| P3 | 画板 01/03–08/10–12 逐页重绘 + 全量 Query 迁移 + 13 表单 | 每页对画板；服务端列表 `useState` 缓存 = 0；无 antd import | 未开始 | — |
| P4 | 复杂页 09 + WS/SSE 缓存同步 + 分片上传修复 | SSE 增量写缓存、WS 重连卸载清理、上传取消/重试/续传 key 清理 | 未开始 | — |
| P5 | admin 11 页 + `/emotion` | CRUD 10/10 回归；`AdminCrudPage` 覆盖；ECharts token 化 | 未开始 | — |
| P6 | 清理、lazy 分包、a11y、测试、文档、删除 antd | 清单第 10 节全部通过 | 未开始 | — |

## 三、本次会话已完成（仓库与文档）

- [x] 移除三个子仓库 `.git`，工作区只保留父仓库；历史完整备份在工作区外，远端仓库未动。
- [x] 优化清单迁入 `lovespace-memory/` 并修正 7 处过时表述，现可进 Git。
- [x] 建立 `SESSION_BOOTSTRAP.md` / `CHANGELOG.md` / `TODO.md`，并更新 `INDEX.md` 路由。

## 四、其他待办（非重构主线）

- [x] **提交本次改动**：4 个新文档 + `INDEX.md` 修改已于本次会话末提交至父仓库 `main`（提交信息以 `docs(memory):` 开头，hash 见 `git log -1`）；**仅 commit、未 push**，工作区已干净。
- [ ] 决定工作区外备份目录 `.meng-lovespace-git-backup-20261109` 的保留期限（确认不再需要历史后可删除）。
- [ ] 安全项：后端 `application.yml` 明文数据库凭据脱敏，并在仓库公开前清理 Git 历史。
- [ ] 工程化欠账（重构外）：无测试 / CI / `.env.example` / ErrorBoundary / lazy 分包；已由清单 P6 覆盖。

## 五、阻塞

- 无硬阻塞。唯一前置是 `npm ci` 建立可复现构建基线。
