# LoveSpace 项目结构说明

仓库根目录：`D:/Projects/myself-projects/meng-lovespace`（唯一 Git 仓库，分支 `refactor/ui-v2`）。

## 一、目录结构

```text
meng-lovespace/
├── README.md                       # 极简项目说明（尚非完整启动指南）
├── .gitignore                      # 忽略 .workbuddy/、node_modules、dist、target、.env 等
├── lovespace-backend/              # Spring Boot 3.4.x 多模块 Maven（Java 21）
│   ├── Dockerfile
│   ├── pom.xml                     # spring-ai-bom、compiler parameters、boot repackage
│   ├── lovespace-common/           # ApiResponse、ApiBusinessException 等
│   ├── lovespace-ai/               # LLM/嵌入/Milvus RAG/旅游规划；被 user 依赖
│   └── lovespace-user/             # 可启动服务（8081），controller/service/mapper/...
│       └── src/main/resources/
│           ├── application.yml
│           └── sql/                # 建库与存量升级脚本
├── lovespace-frontend/             # React 18 + Vite 5 + TS + Tailwind 3（V2，零 UI 组件库）
│   ├── Dockerfile / nginx.conf / .env.example
│   ├── vite.config.ts              # /api、/local-files、/ws → 127.0.0.1:8081
│   ├── scripts/                    # gen-tokens / extract-icons / check-hardcoded-colors
│   └── src/
│       ├── main.tsx                # 挂载 AppRouter + providers
│       ├── app/                    # router.tsx / providers.tsx / ErrorBoundary / navigation
│       ├── design/                 # tokens.css / tokens.ts / icons.ts / README
│       ├── components/             # ui/（自建 22 个）/ common/ / layout/ / feature/
│       ├── pages/                  # Home、Auth、Timeline、Profile、Memorial ... 及 album/chat/loveqa/plan/admin
│       ├── hooks/ / lib/ / services/ / stores/ / types/ / utils/
│       └── styles/                 # index.css / fonts.css
├── lovespace-ui/                   # 设计稿 index.html（13 个 1440×960 画板）+ 变量信息.json（token 唯一来源）
├── lovespace-memory/               # 本目录：随 Git 提交的项目上下文文档
├── logs/ uploads/                  # 本地运行产物（被 .gitignore 忽略）
└── .workbuddy/ .idea/              # 本地工作记忆 / IDE 配置（被忽略）
```

> **部署文件缺口**：仓库未跟踪根目录 `docker-compose.yml` 与 `env.example`；仅有上述 Dockerfile、nginx.conf 与前端 `.env.example`。参见 [DEPLOYMENT.md](./DEPLOYMENT.md)。

## 二、后端 API 速查（前缀 `/api/v1`，共 74 个唯一端点字符串）

| 区域 | 路径模式 | 说明 |
|------|----------|------|
| 认证与资料 | `/auth/register`、`/auth/login`、`/auth/logout`；`/user/profile` GET/PUT、`/user/profile/avatar` POST、**`/user/profile/password` PUT** | 登录账号为手机号；改密码错误码 40020 / 40021 |
| 情侣 | `/couple/invite`（body `inviteePhone`）、`accept`、`info`、`start-date`、`separate`、`pending-invites`、`pending-invites/count` | bindingId 作业务 coupleId |
| 时间轴 | `/timeline/upload`；`/timeline/records` CRUD、`/memories`、`/records/{id}/like`、`/records/{id}/comments` | 支持区间筛选与可见性 |
| 公共媒体分片 | `/media/uploads/init`、`/{uploadId}/chunks/{i}`、`/{uploadId}/status`、`/{uploadId}/complete`、`/{uploadId}` DELETE | target=TIMELINE\|ALBUM；旧 `/timeline/uploads` 已废弃 |
| 相册 | `/albums` CRUD；`/albums/{id}/photos` GET/POST；`/albums/{id}/photos/from-url`；`/albums/{id}/photos/{photoId}` PUT/DELETE、`/{photoId}/favorite`；`PUT /albums/{id}` | 照片列表分页；元数据整单替换 |
| 私密消息 | `/messages/send`、`/messages` GET、`/{id}/read`、`/{id}/retract`、`/scheduled` | WS 未就绪时回退 REST |
| 共同计划 | `/plans` CRUD；`/plans/{id}/tasks`、`/tasks/{taskId}`；`/plans/{id}/expenses`、`/expenses/{expenseId}` | 任务/消费整单替换语义 |
| 纪念日 | `/memorial-days` CRUD；`/next`、`/upcoming` | Redis 缓存 + 每日预热 |
| AI | `/ai/chat`、`/ai/emotion`、`/ai/love-letter`、`/ai/love-qa/{ingest,documents,chat,chat/stream,conversations}`、`/ai/travel/plan` | RAG 需 Milvus/DashScope/Redis；SSE 走 `chat/stream` |
| 后台 | `/admin/{dashboard/stats,users,couples,timeline/records,albums,messages,plans,memorial-days,love-qa/*}` | 需 ADMIN 角色；8 个 CRUD 路由 + 仪表盘 |
| 静态文件 | `GET /local-files/{*path}` | 支持 Range / 206，Security 放行 |

**WebSocket**：`ws://<host>:8081/ws/chat?token=<JWT>`，先 `subscribe` 再收发；生产需 Nginx Upgrade 透传。

## 三、前端路由速查（`app/router.tsx`，24 个 lazy 路由）

| 路径 | 页面 | 备注 |
|------|------|------|
| `/` | 重定向到 `/couple` | 画板 02 为首页 |
| `/login` `/register` | `pages/Auth` | 双 Tab，公开 |
| `/couple` `/timeline` `/album` `/album/:albumId` | 情侣首页 / 时间轴 / 相册列表 / 相册详情 | RequireAuth + AppShell |
| `/chat` `/plan` `/memorial` `/love-letter` `/profile` `/inbox` `/emotion` | 私信 / 计划 / 纪念日 / 情书 / 个人中心 / 消息 / 情感洞察 | 情感洞察不在 9 项主导航内 |
| `/love-qa` | `pages/loveqa/LoveQAPage` | 三栏 + SSE + 知识库 |
| `/showcase` | `components/ui/_showcase` | 开发验收页，保留 |
| `/admin` `/admin/login` `/admin/forbidden` | 仪表盘 / 管理员登录 / 无权限 | RequireAdmin + AdminShell |
| `/admin/{users,couples,timeline,albums,messages,plans,memorial-days,love-qa}` | 8 个 CRUD 路由 | 问答含文档/会话双 Tab |

## 四、快速恢复上下文

1. [SESSION_BOOTSTRAP.md](./SESSION_BOOTSTRAP.md) — 状态快照与约束。
2. [CHANGELOG.md](./CHANGELOG.md) — 最近会话改动。
3. [TODO.md](./TODO.md) — 当前待办。
4. 按需路由见 [INDEX.md](./INDEX.md)；改接口看本文件与 [decisions.md](./decisions.md)，部署看 [DEPLOYMENT.md](./DEPLOYMENT.md)。
