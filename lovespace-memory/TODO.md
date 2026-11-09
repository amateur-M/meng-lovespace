# 待办追踪

> 用途：新会话的**续接点**与阶段看板。逐文件任务明细以 [FRONTEND_REFACTOR_V2_CHECKLIST.md](./FRONTEND_REFACTOR_V2_CHECKLIST.md) 为唯一权威源（167 个勾选项），本文件不复制明细。
> 标记：`- [ ]` 未开始 · `- [x]` 已完成 · 进行中在条目后标 `← 进行中`。
> 写回规则：开始/完成一项就更新本文件；产生实质改动就追加 [CHANGELOG.md](./CHANGELOG.md)；决策变化同步 `decisions.md` 与 [SESSION_BOOTSTRAP.md](./SESSION_BOOTSTRAP.md)。

## 一、当前焦点：前端 V2 重构 P1（下一步）

P0 已于 2026-11-09 完成并通过全部门禁（提交 `e77170f` / `b031660`，详见 [CHANGELOG.md](./CHANGELOG.md) 会话 D）。下一步按清单第 4/5/6.12 节执行 **P1**：tokens 单一来源与生成脚本、自建 UI 组件（含 D1 图标整理）、D5 Fontsource 本地自托管、Showcase 页、ESLint 禁 antd；门禁见清单第 7 节 P1 行（逐文件明细不复制到本文件）。

### P0 已完成（2026-11-09）

- [x] 在**根目录** `meng-lovespace` 创建 `refactor/ui-v2`（`main` 保持 `c4283b5` 未改动，作回滚基线）。
- [x] `npm ci` 建立旧依赖基线（npmmirror 返回 400 → 临时改用 npmjs registry），跑 `npm run build` / `npm run lint`，结果回填清单第 1.1 节。
- [x] 按清单第 0.1 节新增 `@tanstack/react-query@^5`、`@fontsource/noto-sans-sc`、`@fontsource/outfit`，`npm install` 生成新 lock；**`antd` / `@ant-design/cssinjs` 物理移除经确认延后至 P6**（53 个文件仍 import antd，提前删除会破坏 build 门禁；终态不变）。
- [x] 装配 `QueryClientProvider`（D2，401 清缓存）。
- [x] 冻结契约层：`services/` + `types/` 单独提交 `b031660`，73 个端点 diff 为 0。
- [x] 抽取 `services/message.ts`，把 `Chat.tsx` 直连的 5 个 `/api/v1/messages` 接口收回 service 层。
- [x] P0 门禁：`npm run build` 通过、端点 diff 0、lock 中 3 个新依赖与第 0.1 节一致。

## 二、阶段看板（P0–P6）

| 阶段 | 内容 | 门禁摘要 | 状态 | 完成日期 |
|---|---|---|---|---|
| P0 | 分支 / 基线 / 依赖 / Query / 契约冻结 / message service | build 通过；73 端点 diff 0；`main` 未改动 | **已完成** | 2026-11-09 |
| P1 | tokens、自建 UI 组件、图标、字体、Showcase、ESLint 禁 antd | Showcase 对照 `00 规范`；0 处硬编码色值；无 Google Fonts 请求 | 未开始 | — |
| P2 | 布局壳 + 首页样板（画板 02）+ 首个 `useQuery` | **视觉验收关**：1440/1280 双档截图、240px 侧栏、64px 顶栏、9 项导航 | 未开始 | — |
| P3 | 画板 01/03–08/10–12 逐页重绘 + 全量 Query 迁移 + 13 表单 | 每页对画板；服务端列表 `useState` 缓存 = 0；无 antd import | 未开始 | — |
| P4 | 复杂页 09 + WS/SSE 缓存同步 + 分片上传修复 | SSE 增量写缓存、WS 重连卸载清理、上传取消/重试/续传 key 清理 | 未开始 | — |
| P5 | admin 11 页 + `/emotion` | CRUD 10/10 回归；`AdminCrudPage` 覆盖；ECharts token 化 | 未开始 | — |
| P6 | 清理、lazy 分包、a11y、测试、文档、删除 antd | 清单第 10 节全部通过 | 未开始 | — |

## 三、已完成（仓库与文档 / P0）

- [x] 移除三个子仓库 `.git`，工作区只保留父仓库；历史完整备份在工作区外，远端仓库未动。
- [x] 优化清单迁入 `lovespace-memory/` 并修正 7 处过时表述，现可进 Git。
- [x] 建立 `SESSION_BOOTSTRAP.md` / `CHANGELOG.md` / `TODO.md`，并更新 `INDEX.md` 路由。
- [x] P0 全部 7 项完成、门禁通过，代码提交至 `refactor/ui-v2`（`e77170f` / `b031660`）；仅 commit、未 push。

## 四、其他待办（非重构主线）

- [x] **会话 C 文档提交**：4 个新文档 + `INDEX.md` 修改提交至父仓库 `main`（`c4283b5`）；**仅 commit、未 push**。
- [ ] 决定工作区外备份目录 `.meng-lovespace-git-backup-20261109` 的保留期限（确认不再需要历史后可删除）。
- [ ] 处理工作区外残留目录 `.meng-lovespace-nm-bak-20261109`（P0 首次失败安装的 `node_modules` 残留，约 1.3 MB，确认后可删除）。
- [ ] P6 阶段物理移除 `antd` / `@ant-design/cssinjs`，并清零 53 个文件的 antd import（P0 经确认延后，终态不变）。
- [ ] 安全项：后端 `application.yml` 明文数据库凭据脱敏，并在仓库公开前清理 Git 历史。
- [ ] 工程化欠账（重构外）：无测试 / CI / `.env.example` / ErrorBoundary / lazy 分包；已由清单 P6 覆盖。

## 五、阻塞

- 无硬阻塞。旧依赖基线已实测（build / lint 均通过），P0 已完成；P1 的前置是按 `变量信息.json` 生成 tokens 与自建 UI 组件（清单第 4/5/6.12 节）。
- 环境备忘：lock 中 391 个 tarball 指向 `registry.npmmirror.com` 且当前返回 400，`npm ci` / `npm install` 需追加 `--registry=https://registry.npmjs.org --replace-registry-host=always`；详见清单第 1.1 节。
