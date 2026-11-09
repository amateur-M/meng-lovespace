# 小满 · LoveSpace 前端

情侣生活空间前端：React 18 + Vite 5 + TypeScript 5.9 + Tailwind 3，UI 完全自建（V2 重构分支 `refactor/ui-v2`）。

## 启动

```bash
npm ci                 # 换机环境请追加 --registry=https://registry.npmjs.org --replace-registry-host=always
npm run dev            # http://localhost:5173
npm run build          # tsc -b && vite build
npm run lint
npm run check:colors   # 校验新增文件无硬编码色值
npm run gen:tokens     # 由设计稿 JSON 重新生成 design/tokens.*
npm run gen:icons      # 由设计稿 HTML 重新生成 design/icons.ts
```

开发服务器把 `/api`、`/local-files`、`/ws` 代理到 `http://127.0.0.1:8081`（见 `vite.config.ts`），生产环境由 `nginx.conf` 同源代理。

## 环境变量

见 [`.env.example`](./.env.example)：`VITE_API_BASE_URL`（留空走同源代理）、`VITE_SESSION_DISTRIBUTED`。

## 目录

| 目录                      | 职责                                                                    |
| ------------------------- | ----------------------------------------------------------------------- |
| `src/app/`                | Provider 汇聚、路由与守卫（V2 目标结构）                                |
| `src/design/`             | **生成物**：`tokens.css` / `tokens.ts` / `icons.ts`，单一色值与图标来源 |
| `src/styles/`             | Fontsource 字体入口与全局样式                                           |
| `src/components/ui/`      | 自建基础组件（Button / Input / Form / Modal / Toast …）                 |
| `src/components/common/`  | `Icon` / `AsyncBoundary` / `ToastHost` / `ConfirmDialog` 等             |
| `src/components/layout/`  | 布局壳（P2 起）                                                         |
| `src/components/feature/` | 按业务域拆分的组件（P3 起）                                             |
| `src/services/`           | **契约冻结层**：`/api/v1` 端点与 payload 禁止改动                       |
| `src/lib/`                | `queryClient` / `queryKeys` / `http` 等基础设施                         |
| `src/hooks/`              | `useForm`（D6）、列表与实时通道 hooks                                   |
| `scripts/`                | token 与图标生成器、色值检查                                            |

## 设计基准

- 画板：[`lovespace-ui/index.html`](../lovespace-ui/index.html)（13 个 1440×960 画板，含 `00 · 设计系统规范`）。
- Token 唯一来源：[`lovespace-ui/变量信息.json`](../lovespace-ui/变量信息.json)，映射说明见 [`src/design/README.md`](./src/design/README.md)。
- 视觉验收基准 1440×960，最低支持 1280；窄屏为只读降级（D3）。
- UI 验收页：`/showcase`（P1 临时接线，P2 路由改造后收敛）。

## 字体许可（D5）

本项目不请求任何第三方字体 CDN，字体由 npm 本地打包：

- **Noto Sans SC**（中文）：`@fontsource/noto-sans-sc`，[SIL Open Font License 1.1](https://openfontlicense.org/)；版权归 Google Inc. 及 Noto 项目贡献者。
- **Outfit**（数字与英文）：`@fontsource/outfit`，[SIL Open Font License 1.1](https://openfontlicense.org/)；版权归 Outfit 项目贡献者。

两款字体均为 OFL-1.1，允许嵌入与再分发；完整许可证文本随 npm 包位于 `node_modules/@fontsource/*/LICENSE`。字体文件由 Vite 输出到 `dist/assets/`，不修改字体名称、不单独售卖字体文件。

## 阶段

前端 V2 重构的阶段划分、逐文件清单与门禁见 [`lovespace-memory/FRONTEND_REFACTOR_V2_CHECKLIST.md`](../lovespace-memory/FRONTEND_REFACTOR_V2_CHECKLIST.md)，进度见 [`lovespace-memory/TODO.md`](../lovespace-memory/TODO.md)。
