# LoveSpace 编码规则

> 后续开发请遵守本规范；与 `decisions.md` 架构约定一并生效。

## 代码风格

### 后端（Java / Spring Boot）
- **版本与模块**：Java 21；包名 `com.meng.lovespace.*`；业务在 `lovespace-user`，公共类型在 `lovespace-common`
- **分层**：controller（参数校验+编排）→ service/impl（业务）→ entity+mapper（持久化）；入参出参用 dto/record
- **命名**：类大驼峰、方法字段小驼峰、常量全大写下划线；数据库列 snake_case，实体用 `@TableField` 映射
- **格式**：4空格缩进；优先使用 Lombok `@Data`；Spring MVC 路径变量与 `@RequestParam` 写显式名称（如 `@RequestParam("coupleId")`）
- **响应**：对外 JSON 用 `ApiResponse`；业务错误用领域异常（继承 `lovespace-common` 的 `ApiBusinessException`），由 `UserGlobalExceptionHandler` 等 `@RestControllerAdvice` 统一转换

### 前端（TypeScript / React，V2）
- **栈**：React 18 函数组件 + Hooks；类型明确避免滥用 `any`；路由在 `app/router.tsx`，布局壳在 `components/layout/{AppShell,AdminShell,AuthShell}`，无 `App.tsx` / `AppLayout`
- **UI**：零 UI 组件库；统一用 `components/ui/*` + Tailwind，token 唯一来源 `lovespace-ui/变量信息.json` → `design/tokens.css`（禁止新增硬编码色值，`npm run check:colors`）；图标只用 `design/icons.ts` + `common/Icon.tsx`
- **列表与反馈**：服务端列表用 `useQuery` / `useInfiniteQuery` + `queryKeys`；删除确认用 `useConfirm()` Promise 弹窗，行内操作用图标按钮；成功/失败提示用 `useToast()`
- **请求**：经 `services/http.ts` 的 Axios 实例；端点字符串只允许在 `services/` 中出现（冻结基线 74 个）；AI 长耗时接口（情感分析、情书、SSE）timeout ≥120s；登录账号为手机号
- **表单与控件**：统一 `hooks/useForm.ts` + `ui/Form`/`Field`；日期用自建 `ui/DatePicker.tsx` 日历弹层，下拉用自建 `ui/Select.tsx` 浮层；均不引入第三方日历/下拉/表单库，对外 API 保持兼容
- **上传**：大文件分片用 `services/mediaChunkUpload.ts`（`/api/v1/media/uploads`，target: TIMELINE|ALBUM），保留取消、进度与失败清 key 语义
- **WebSocket / SSE**：优先用 `lib/ws.ts` + `useChatSocket`、`lib/sse.ts` + `useSseChat`；WS token 以 query 传递且禁止打印完整 token；卸载必须清理连接/定时器与 `AbortController`；实时增量用 `queryClient.setQueryData`，避免在渲染期引入随机数
- **状态**：服务端数据一律进 TanStack Query；Zustand 仅保留 `authStore`（含 `authHydrated`）与 `coupleStore` 的客户端状态；`RequireAuth` 在 hydrate 完成前渲染加载态，不挂载子路由
- **样式**：字体 Noto Sans SC + Outfit 本地自托管；`prefers-reduced-motion` 规则仅作用于 `#root`，避免影响 portal 到 body 的浮层动画（ESC 层级关闭走捕获阶段）
- **媒体 URL**：`/local-files/**` 相对路径（头像、时间轴、相册、纪念日）展示前须经 `utils/mediaUrl.resolveMediaUrl`；相册大图与照片墙用自建 `PhotoViewer` / `PhotoWall`，不依赖 antd `Image` / `Drawer`

## 注释规范

### 后端
- **类与公开接口**：公共 Controller、Service 接口、业务强相关领域模型使用 JavaDoc 说明职责、关键参数与异常语义
- **复杂逻辑**：非一眼能看懂的校验、状态机、并发或日期规则，用简短行注释说明「为什么」，避免复述代码「做什么」
- **不宜**：显而易见的 getter/setter、重复文档式的废话注释；不要删掉他人已有注释除非已失效

### 前端
- **导出组件/工具**：对非自解释的 props 或副作用，用 JSDoc 或文件头一两句说明用途
- **复杂交互**：如拖拽刷新、乐观更新回滚等，在关键 useEffect/事件处理旁注明业务意图

## 日志规范

### 后端（SLF4J + @Slf4j）
- **级别**：debug（分页查询、高频只读）、info（写操作成功、上传完成、状态迁移等可审计节点）、warn（业务异常进入 ExceptionHandler 前或预期外但可恢复）、error（未捕获异常或需告警的失败，慎用）
- **内容**：包含业务主键（userId、albumId 等无敏感信息的 trace 信息）；禁止打印密码、token、完整证件号等敏感字段
- **风格**：使用占位符 `{}`，避免字符串拼接

### 前端
- **生产环境**：不依赖 console.log 做功能；必要时仅 console.error 上报开发期问题，合并前尽量移除
- **用户提示**：成功/失败统一走 `useToast()`（与 V2 自建组件一致），不在页面内自行拼装提示 UI

## 修订

本文件随项目演进可增补小节；重大风格变更应同步更新 `decisions.md` 并在 PR/提交说明中点名。

