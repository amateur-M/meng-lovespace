# LoveSpace 部署说明（参考）

> **现状**：仓库已跟踪 `lovespace-backend/Dockerfile`、`lovespace-frontend/Dockerfile`、`lovespace-frontend/nginx.conf`、`lovespace-frontend/.env.example`；**未跟踪**根目录 `docker-compose.yml` 与 `env.example`。本文给出参考目录结构与检查清单，不能直接执行 `docker compose up`；需先按本节补齐编排文件与 `.env`。

## 1. 参考目录结构（需补齐的文件标注 ⚠）

```text
/projects/lovespace/
├── docker-compose.yml          ⚠ 未纳入仓库，需自行编写
├── .env                        ⚠ 由 env.example 复制并改密钥/端口
├── lovespace-backend/
│   ├── Dockerfile              ✅
│   ├── app.jar 或 target/*.jar  ⚠ 本地构建产物（仅一个可执行 jar）
├── lovespace-frontend/
│   ├── Dockerfile              ✅
│   ├── nginx.conf              ✅
│   ├── .env.example            ✅
│   └── dist/                   ⚠ npm run build 产物
└── data/{mysql,redis,minio,milvus/{etcd,standalone},uploads}/   # 挂载目录
```

宿主机通常无需单独安装 Nginx：前端镜像内已使用 `nginx:1.27-alpine`；同机多站点或 HTTPS 场景再考虑外层网关。

## 2. 构建产物

```bash
# 后端：在 lovespace-backend/ 执行
mvn -pl lovespace-user -am package -DskipTests
# 将 lovespace-user/target/lovespace-user-*.jar 复制为 lovespace-backend/app.jar 或 target/ 下唯一 jar

# 前端：在 lovespace-frontend/ 执行
npm run build       # dist/ 供镜像 COPY
```

`lovespace-user` 的 jar 必须包含 Spring Boot `JarLauncher`（父 POM 已为 `spring-boot-maven-plugin` 指定版本并执行 `repackage`）；出现 `no main manifest attribute` 多为拷错模块 jar（common/ai）或未完整 `package`。

## 3. 环境变量与数据库

- 前端 `.env.example` 只有 `VITE_API_BASE_URL`、`VITE_SESSION_DISTRIBUTED`；留空 baseURL 时走同源 `/api`、`/ws`；启用分布式 Session 时需 `VITE_SESSION_DISTRIBUTED=true` 并重启 dev server。
- 后端通过环境变量覆盖 `application.yml`：数据源、Redis、`MILVUS_HOST` / `MILVUS_PORT`、`SPRING_AI_DASHSCOPE_API_KEY`（聊天与嵌入共用）、`SPRING_AI_VECTORSTORE_MILVUS_*`、`LOVESPACE_MILVUS_ENSURE_LOVE_KNOWLEDGE_SCHEMA`、`LOVESPACE_MINIO_*` 等。具体键名以 `application.yml` 为准，勿把密钥提交进 Git。
- Compose 变量插值使用 `${VAR:-默认值}`（`:-`），不要写成 `${VAR:值}`。
- 首次部署按 `lovespace-user/src/main/resources/sql/` 执行建表脚本；存量库升级顺序见 [blockers.md](./blockers.md)。

## 4. 参考服务编排

| 服务 | 说明 |
|---|---|
| `milvus-etcd` / `milvus` | 向量库元数据与 gRPC 19530 / HTTP 9091；对象存储复用业务 MinIO |
| `mysql` / `redis` | 业务数据与黑名单/缓存/可选 Session；健康检查通过后再启 backend |
| `minio` | API 9000、控制台 9001；桶需与 `LOVESPACE_MINIO_BUCKET` 一致并配置匿名读策略 |
| `backend` | 8081，加载 fat jar；环境变量覆盖 `application.yml` |
| `frontend` | 镜像内 Nginx 反代 `/api`、`/local-files`、`/ws` → `backend:8081`，`client_max_body_size 10G` |

编排文件补齐后可按需执行：

```bash
docker compose up -d milvus-etcd minio milvus mysql redis
docker compose build && docker compose up -d
docker compose logs backend --tail 80
```

## 5. 前端与 WebSocket

`nginx.conf` 的 `/ws/` 已配置 `Upgrade` / `Connection` 透传，并对应 Vite 开发代理的 `/ws → 8081`。`/api` 与 `/local-files` 同理走同源；`VITE_API_BASE_URL` 留空时前端用 `window.location.host` 推导 WS 地址。

**SSE 注意**：当前 `nginx.conf` 仅在 `/local-files` 设置 `proxy_buffering off`，`/api` 未关闭响应缓冲；生产使用 `love-qa/chat/stream` 时建议在 `/api` 或专用 SSE location 增加 `proxy_buffering off`，并把 `proxy_read_timeout` 设为 ≥120s，否则增量可能被攒包或中途断连。

## 6. 恋爱问答 RAG 检查

1. 后端 `mvn -pl lovespace-user -am package` 已默认包含 `lovespace-ai`（含 RAG/Milvus），**不依赖** `-Plovespace-rag`。
2. 配置 `SPRING_AI_DASHSCOPE_API_KEY`；Milvus 需 `EmbeddingModel`，`spring.ai.vectorstore.milvus.embedding-dimension` 与 `lovespace.ai.embedding.dimensions` 一致。
3. 设 `MILVUS_HOST=milvus`、`SPRING_AI_VECTORSTORE_MILVUS_INITIALIZE_SCHEMA=true`、`LOVESPACE_MILVUS_ENSURE_LOVE_KNOWLEDGE_SCHEMA=true`，避免集合未创建导致入库失败。
4. 首次启动后依次验证 `POST /api/v1/ai/love-qa/ingest`、`POST /api/v1/ai/love-qa/chat`、`POST /api/v1/ai/love-qa/chat/stream`。
5. 若报 `collection not found`，查看日志中 `MilvusSchemaService` / `Creating Milvus collection` 与异常栈，核对 Milvus 服务与上述变量。

## 7. MinIO 与图片 403

- `MinioAvatarStorageService.buildUrl`：配置 `lovespace.minio.public-base-url` 时返回 `{publicBaseUrl}/{bucket}/{objectKey}`（base URL 末尾不要带桶名）；未配置时用 `http://{endpoint主机}/{bucket}/{objectKey}`，`endpoint=http://minio:9000` 时浏览器无法解析 `minio`，生产必须配置 `LOVESPACE_MINIO_PUBLIC_BASE_URL`。
- 浏览器直链对象默认桶为私有，会 403；需在控制台设置匿名下载（或 `mc anonymous set download`），或后续扩展预签名 URL。仅加 Nginx 反代不能消除 403。

## 8. 故障排查

| 现象 | 处理 |
|---|---|
| `no main manifest attribute` | 确认使用 `lovespace-user` 的 fat jar 且已 `repackage` |
| Compose 插值报错 | 使用 `${VAR:-default}` 语法 |
| 入库失败 / collection 不存在 | Milvus 未就绪、维度不一致，或未启用集合自检 |
| 图片 403 | 桶未开放匿名读；或 URL 缺少 `/{bucket}/` 段 |
| 图片无法加载 | 配置公网可达的 `LOVESPACE_MINIO_PUBLIC_BASE_URL` |
| SSE 攒包/断连 | 检查 `/api` 的 `proxy_buffering` 与读超时 |

相关代码：`MinioAvatarStorageService` / `MinioProperties`（`lovespace.minio.*`）、`lovespace-frontend/src/utils/mediaUrl.ts`（`resolveMediaUrl`）、两个 Dockerfile、前端 `nginx.conf`。
