# 情侣记忆 RAG 设计评审与可执行落地计划

> **评审对象**：[LOVE_MEMORY_RAG.md](./LOVE_MEMORY_RAG.md)（状态：设计/计划，代码未实施）
> **评审日期**：2026-12-05 · **评审基线**：仓库 HEAD（V2 前端已上线，后端 `lovespace-ai` / `lovespace-user`，74 个唯一端点）
> **评审方式**：文档逐节核对 + 代码与 DDL 实证核验（结论均附证据位置）
> **结论级别**：可执行，但**必须先修正 5 项 P0 缺陷**（其中 2 项属隐私/越权性质），并调整 3 项架构判断后再进入编码。

---

## 0. 一句话结论

文档的产品判断（从"通用恋爱百科"转向"情侣私有记忆"）**方向正确且有差异化价值**；但技术方案存在三处需要纠正的判断——①"双库"实际是同一集合的两个 filter，名实不符；②结构化事实题（纪念日/天数/次数）不该走向量检索；③隐私分级、一致性、评测集三项生产必需项缺失或错位。修正后总体量约 **18.5 人日 / 单人 4 周（双人并行 3 周）**，其中 P0 修正项 8 人日，是能否上线的前置门槛。

---

## 1. 文档核验（实证层）

对文档中每一条"复用现有底座"的声明做了代码核对，结论：**复用清单基本成立**，但 3 处细节与当前实现不符。

| 文档声明 | 核验结果 | 证据 |
|---|---|---|
| 仓库中无 `LoveMemoryController` / `/api/v1/ai/love-memory/*` / 对应表 | ✅ 属实 | `lovespace-user/.../controller/` 无该类；`resources/sql/` 无记忆表 |
| 复用 `RagRetrievalPipeline` | ✅ 存在，但签名固定为 `retrieve(query, filterExpression, coupleId)`，关键词分支硬编码走知识台账，**无来源维度参数** | `lovespace-ai/.../rag/retrieve/RagRetrievalPipeline.java:47-90` |
| 复用 `RagReciprocalRankFusion` | ✅ 存在（按 docId RRF，k=60） | `rag/retrieve/RagReciprocalRankFusion.java`，配置 `hybrid-rrf-k: 60` |
| 复用 `RagL1Reranker` 的 recency | ⚠️ 存在，但 recency 依据 `metadata.ingestedAt`（入库时间）而非业务日期 `date`，窗口 90 天、权重 0.05。P2-2"旧记忆权重降低"**不能直接复用**，需改为按 `date` 计算 | `rag/retrieve/RagL1Reranker.java:76-92` |
| 复用 `DocumentIngestPipeline` + `TokenTextSplitter`(800/100) | ✅ 属实（`chunk-size: 800`、`chunk-overlap: 100`） | `DocumentIngestPipeline.java`、`application.yml:140-145` |
| 记忆 metadata 新增 `sourceType`/`sourceId` 可过滤 | ✅ **技术上成立且无需改集合 schema**：Milvus 集合仅 `doc_id/content/metadata(JSON)/embedding` 四字段，Spring AI 1.0.0 的过滤器转换器会把 filter DSL 的 key 自动改写为 `metadata["key"]` | `MilvusSchemaService.createLoveKnowledgeCollection`；`spring-ai-milvus-store-1.0.0.jar` → `MilvusFilterExpressionConverter` 常量 `metadata["%s"]` |
| 台账复用 `love_qa_documents` + 加列 | ✅ 表存在，含 `couple_id/scope/content/status/chunk_count/error_message`，且已有 **FULLTEXT ngram 索引（title, category, content）** | `resources/sql/love_qa_documents.sql` |
| 关键词混合检索可按情侣隔离 | ⚠️ 只能按 `couple_id/scope` 隔离，**没有 `source_type` 维度**；记忆条目一旦进同一张表就会被关键词分支无条件召回到"知识"结果里 | `LoveQaKeywordRetrieverImpl.java:53-59` |
| 5 类数据源表均存在 | ✅ 全部存在；但 **`album_photos` 与 `plan_tasks` 没有 `updated_at` 列** | `couple_albums.sql`、`couple_plans.sql` |
| 情侣隔离由 `coupleId` filter 保证 | ✅ 机制已落地且比文档更严：`LoveQaChatRetrievalValidator` 要求"请求 coupleId == 当前绑定 bindingId"+"成员关系校验"，否则 40393 | `lovespace-user/.../service/LoveQaChatRetrievalValidator.java` |

**关键配置现状**（决定召回质量与成本）：`retrieve-top-k: 4`、`retrieve-candidate-k: 16`、`similarity-threshold: 0.55`、`allow-global-fallback: true`、`hybrid-retrieval-enabled: true`、单集合 `love_knowledge_base`（IVF_FLAT / COSINE / 1536 维 / 2 shards）。

---

## 2. 核心目标与关键内容梳理

### 2.1 文档主张的核心目标（三层）

| 层 | 目标 | 可验证性 |
|---|---|---|
| 产品层 | 把 AI 从"通用恋爱百科"变成"只说我们俩的事的回忆助手"，零配置、可溯源 | 弱（无指标） |
| 能力层 | 建立"情侣私有记忆库"，自动同步时间轴/相册/纪念日/计划，与现有知识库并存 | 中（有阶段任务） |
| 技术层 | 复用 Milvus + filter + SSE + RRF，做增量同步与双库融合 | 强（有组件级任务） |

### 2.2 关键内容（按权重）

| 章节 | 内容 | 评价 |
|---|---|---|
| §1.2 产品错位表 | 5 个维度的现状 vs 需求对比 | **全文最有价值的一节**，把"为什么要做"讲清楚了 |
| §2.1–2.3 数据源与字段映射 | 5 类数据源 → 统一 chunk 模板 + 11 个 metadata 字段 | 骨架合理，缺可见性/所属人维度（见 P0-1） |
| §3.3 检索路由 | 方案 A 双库并行 RRF / 方案 B 意图路由 | **判断有偏差**，见 P1-6 |
| §3.4 Prompt 增强 | 记忆/知识来源区分、冲突以记忆为准 | 方向对，缺"无依据不编造"与防注入 |
| §4 增量同步 | 事件驱动 + 定时兜底 + 手动触发，`(couple_id, source_type, source_id)` 幂等 | 骨架正确，缺事务边界与删除墓碑（P0-3/4） |
| §4.3 台账方案 1/2 | 优先复用 `love_qa_documents` 加列 | **推荐结论需改**，见 P1-6 |
| §6 分阶段计划 | 阶段 0（P0-1..7）→ 阶段 3 | 任务颗粒度合适，验收不可判定（P2-1） |
| §7 风险表 | 6 条风险 | 遗漏了最致命的隐私与召回退化两类 |

### 2.3 结构逻辑评价

**优点**：骨架与本仓库既有文档口径一致（背景→错位→目标→数据源→架构→同步→API→计划→风险→接续 checklist），可直接被 `SESSION_BOOTSTRAP` 路由；"错位表"先用产品语言立论，再落到技术，符合"先判断再动手"的顺序。

**结构性缺陷（4 条）**：

1. **目标与手段混写**：§1.3 直接把"双库 RAG"写成目标形态，而不是先回答"这类问题该不该用 RAG"。导致后续所有设计都在为"双库"找理由，缺少替代方案对照。
2. **缺验收定义层**：兄弟文档 `RAG_PHASED_OPTIMIZATION.md` 有 DoD 章节与门禁，本文验收列全是描述性短语（"各写操作后触发同步"无法判定真假）。同一目录下两套标准，评审时无法对齐。
3. **缺三个生产必需章节**：评测基线、可观测指标、灰度与回滚。按 `production-readiness` 口径，幂等/超时/重试/限流/审计/成本上限/灰度回滚/评测回归八项缺五项。
4. **元信息自相矛盾**：标题"未实施"+状态"2026-12-05"+末行"最后更新 2026-06-16"，且"基于 2026-06 代码现状"——但 2026-05 之后已新增 FULLTEXT 索引、`retrieved_chunks_json`、V2 前端与修改密码端点。引用字段未按 12 月现状复核，属于会误导后来者的陈旧事实。

---

## 3. 问题清单（按严重度，附证据与影响）

### 3.1 P0 — 不修不能上线

**P0-1 隐私分级缺失（最严重）**
`love_records` 有 `visibility` 列（`1=仅自己可见, 2=情侣可见`，见 `love_records.sql:6`）。文档仅用 `coupleId` 隔离，会把"仅自己可见"的时间轴记录入库并由**另一方**检索出来并写进回答——这是产品层面的隐私事故，且发生后不可撤回（回答已发出）。
→ 必须引入第三道过滤：`visibility` + `ownerUserId`，且"仅自己可见"只对作者本人可见。

**P0-2 鉴权派生未定义**
文档 §5.1 新增 5 个 `/love-memory/*` 端点，全部"按 coupleId"操作，但没写 coupleId 从哪来。现有 `LoveQaChatRetrievalValidator` 已实现"请求 coupleId 必须等于当前绑定 ID + 成员校验"，新端点若不强制复用同一校验器，就会开出一条**越权读写记忆台账**的口子。
→ 硬约束：所有记忆端点一律 `coupleId = 登录态绑定的 bindingId`，请求体不接受 coupleId；`retrieveMode=money` 类扩展参数不得绕过校验器。

**P0-3 台账与向量无一致性协议，且缺删除墓碑**
文档 §4.4 只写"upsert 台账 / 失败重试"。实际风险有三：①MySQL 台账写成功而 Milvus 写失败，或反之，无对账；②`DELETE /entries/{id}` 只删台账与向量，业务记录仍在，下一轮定时兜底会**重新生成**该条目——用户删除意图被系统覆盖；③Milvus 无跨存储事务，Spring AI 也不暴露 upsert-vector 语义（需"按 documentId 删旧 + 写新"两步）。
→ 需要状态机（PENDING → INGESTING → READY / FAILED）+ 删除墓碑（`deleted_at` / `SUPPRESSED` 状态，兜底任务跳过）+ 每日对账任务（台账 chunk_count 与 Milvus 实际向量数比对）。

**P0-4 事件驱动无事务边界，会静默丢同步**
"用 Spring 事件或直接调用"是二选一糊过去的写法。若事件在业务事务内发布、监听器在事务提交前执行，会读到未提交数据或读到旧快照；若监听器异常，业务事务与向量状态分叉且无重试入口。
→ 必须 `@TransactionalEventListener(phase = AFTER_COMMIT)` + 同事务写 outbox 表（同一 `(couple_id, source_type, source_id)` 合并多次变更），消费者从 outbox 拉取并重试。

**P0-5 增量兜底在两个表上失效**
`album_photos` 与 `plan_tasks` **没有 `updated_at`**（只有 `created_at`）。文档 §4.4"扫描 `updated_at > last_sync_time`"在这两张表上要么报错、要么只能捕获新增、**捕获不到"修改照片描述/完成计划任务"**——而文档 §2.1 明确把"编辑"列入触发方式。
→ 补 `updated_at` 列（`ON UPDATE CURRENT_TIMESTAMP`），否则"编辑后检索到新内容"这条验收永远过不了。

### 3.2 P1 — 影响质量、成本与可维护性

**P1-6 "双库"名实不符 + 融合方式无效**
物理上只有一个集合 `love_knowledge_base`，所谓"双库并行检索 + RRF 融合"是**同一集合用两个 filter 查两次、再按 docId 做 RRF**。问题：①两次查询的 rank 来自不同候选池，跨池 RRF 的分值不可比；②关键词分支（MySQL FULLTEXT）只认 `couple_id/scope`，记忆条目一旦进同一张表，就会被无条件混进"知识"结果，`retrieveMode=knowledge` 无法真正排除记忆；③文档 §4.3 自己也承认方案 1"检索需按 source_type 区分"，却仍推荐方案 1——把成本写进缺点又当作优点采纳。
→ 建议**物理分离**：新建第二集合 `love_memory_base`（`MilvusSchemaService` 已有第二集合的骨架模式可循），记忆用独立召回参数，关键词侧天然隔离；若为省工期坚持单集合，则必须放弃"RRF 融合"，改为**单次检索 + 按 sourceType 分层配额**（1 次查询、0 额外延迟）。

**P1-7 结构化事实题用 RAG 是错配**
文档 §1.3 的目标示例"我们纪念日是什么时候？""在一起多少天？"属于**确定性查询**：SQL 一条语句、0 成本、0 幻觉、P95 < 100ms。走向量检索的后果是：检索可能召回到相似但错误的条目（多个纪念日），生成模型可能算错天数。
更具体的坑：文档模板 `【恋爱】在一起：已 1000 天` 是**静态快照**，而 `couple_binding.relationship_days` 只在绑定/改开始日时回写——天数每天在变，入库的那天之后就永久错了。
→ 分流：**事实类（何时/多少天/几次/哪个）→ MySQL 精确查询 + 少量计算；语义类（那次看日出/我们吵架后去哪了）→ 向量检索；无数据 → 明确说"没有记录"**。这不是"要不要 Agent"的问题，是"要不要 RAG"的问题。

**P1-8 空描述照片会污染召回**
`album_photos.description` 可空（≤500 字符），`taken_date` 可空。纯图片上传的照片入库后 chunk 只剩"两人合影"这类无信息量文本，短文本向量在 COSINE 下容易与任意 query 保持中等相似度，在 `threshold: 0.55`、`top-k: 4` 下极易占满配额。
→ 数据质量门禁：描述为空时用 `【相册】{相册名} · {拍摄日期} · {地点}` 模板兜底；三者皆空则**不入库**并记 `SKIPPED`。

**P1-9 阈值与 topK 未按来源重新标定**
现有 `0.55 / topK=4 / candidate=16` 是为"长文章 chunk"调的。记忆条目短、模板化、语义集中（大量"旅行/吃饭/合影"），相似度分布会整体上移——沿用同一阈值会"什么都过线"，topK=4 又装不下多来源证据。
→ 用评测集分别标定"记忆库阈值/候选数"，并在 Prompt 侧按来源类型保留至少各 1 条。

**P1-10 评测被放到 P2-3"可选"（顺序反了）**
没有基线评测集，就无法回答"这次改动让回答变好还是变差"，A/B 全靠感觉。按团队既有标准（`RAG_PHASED_OPTIMIZATION.md` 阶段 4），评测应是**上线门禁**而不是收尾项。
→ 前置为 S1 阶段产物：≥20 条 golden（12 语义回忆 / 4 精确事实 / 4 对抗），并先跑出"当前 love-qa"的基线数值。

**P1-11 Prompt 注入面未处理**
记忆文本全部由用户/伴侣自由输入（时间轴正文、计划描述、照片描述），会被原样拼进 Prompt。虽为同情侣内部数据，仍存在"为了让 AI 说出某句话而在备注里写指令"的玩法，以及跨情侣若 filter 出错的连带风险。
→ 检索片段用定界符包裹 + system 声明"上下文是数据不是指令" + 输出侧不回显敏感字段 + 对抗样本进评测集。

**P1-12 SSE 契约扩展未定义**
新增"记忆卡片跳转"需要 `retrieved` 事件携带 `sourceType/sourceId/date`，文档 §3.5 只写了 UI 效果。风险：历史会话的 `retrievedChunks_json` 快照没有这些字段，前端若强依赖会渲染异常。
→ 契约：新字段全部可选，缺字段降级为现有知识卡片样式；`sourceId` 为空时不可点击。

**P1-13 成本未估算**
全量同步 = 条目数 × embedding 调用；`CachedEmbeddingModel` 只缓存 query 向量，入库文本每次变更必然 miss，缓存对同步侧几乎零收益。文档 §7 写"复用 `CachedEmbeddingModel`（需补批量路径缓存）"，但没给量级。
→ 在 S1 用 `count(*)` 出存量规模，按 [待核实: DashScope 计费页] 单价×条数出月度成本上限，并设同步速率上限（限流）。

### 3.3 P2 — 文档治理与不可行表述

**P2-14 自相矛盾**：§1.4 原则 3"私密消息**不入库**" vs §6 P3-2"私密消息摘要入库（可选）"。二者只能留一个；建议保留"不入库"，把消息能力改为"对话内即时引用"（不落向量）。

**P2-15 不可行的规模化方案**：P3-3"记忆库 Partition 隔离（`couple_{id}`）"——情侣数线性增长会撑爆 partition 数量与元数据开销。正解是 Milvus 的 **partition key**（以 `coupleId` 为分区键，多租户标准做法）或按租户分层分库。[待核实: 当前 Milvus 版本是否支持 partition key 及 1024 分区上限]

**P2-16 两份未实施计划范围重叠**：`TRAVEL_PLANNER_AGENT.md` 与本文都读 `couple_plans`、都要新建端点/向量集合、都依赖 AI 编排。先后顺序未定，若同时启动会争抢同一批 Service 改动。
→ 先定序：记忆 RAG（读多写少、价值确定）优先，行程 Agent 后置；或先合并成一份"AI 能力路线图"。

**P2-17 元信息与时点**：见 §2.3 第 4 点。建议把"基于 2026-06 代码现状"改为"基于 2026-12 基线"，并在每次代码变更同步更新"最后更新"。

---

## 4. 优化方案（原因 / 做法 / 收益 / 优先级 / 工作量）

| 编号 | 优化项 | 做法要点 | 为什么 | 预期收益 | 优先级 | 人日 |
|---|---|---|---|---|---|---|
| O1 | **三路分流** | 规则优先：命中"哪天/多少天/几次/纪念日名称"→ `MemoryFactQuery`（纯 SQL + 日期计算）；命中"我们/上次/那次"→ 记忆检索；命中"怎么办/建议"→ 知识检索；都未命中→ 兜底记忆+知识合并 | 精确事实不该承担向量召回误差与生成误差 | 事实类准确率 100%、延迟降一个数量级、embedding 成本↓ | **P0** | 2.0 |
| O2 | **隐私三级过滤** | 记忆 metadata 增 `visibility`/`ownerUserId`；filter 追加 `(visibility=='2' || ownerUserId=='当前用户')`；解绑/删号级联删除向量 | 现网数据已存在"仅自己可见"语义 | 消除隐私事故面 | **P0** | 1.0 |
| O3 | **记忆独立集合** | 新建 `love_memory_base`（同 schema、独立 collection），显式声明两个 VectorStore Bean；关键词侧不改 | 双库名实相符；召回参数可分库标定；关键词天然隔离 | 结果可解释、`retrieveMode` 可真正生效 | **P0** | 1.0 |
| O4 | **分层配额召回**（替代跨池 RRF） | 单次检索 `candidate=24` → 按 sourceType 分桶 → 每桶配额（时间轴 2 / 照片 1 / 纪念日 1 / 计划 1）→ 统一 rerank → topK=5 | 跨 filter 的 rank 不可比；配额防"相册淹没时间轴" | 多源证据覆盖、噪声↓ | **P0** | 1.5 |
| O5 | **同步一致性协议** | outbox 表 + AFTER_COMMIT + 状态机 + 删除墓碑 + 每日对账；补 `album_photos`/`plan_tasks` 的 `updated_at` | 缺一致性会静默数据陈旧，且无法自愈 | 数据最终一致、可自愈、可审计 | **P0** | 2.5 |
| O6 | **数据质量门禁** | 空描述照片模板兜底；三者皆空不入库（`SKIPPED`）；超长内容分片沿用 token splitter | 短无信息量 chunk 会污染 topK | 召回精度↑、无效向量↓ | P1 | 1.0 |
| O7 | **评测集前置** | 20 条 golden（12 语义 / 4 事实 / 4 对抗）+ 基线脚本 + 通过线；纳入 CI 手动触发 | 没基线无法判断改动好坏 | 每次改动可回归 | **P0** | 2.0 |
| O8 | **Prompt 与来源契约** | 定界符包裹上下文；"数据非指令"；"无记录则说未记录"；记忆/知识冲突以记忆为准；新增 `MEMORY_RETRIEVE` 阶段计时 | 幻觉与注入的两道闸 | 幻觉与注入面↓、可定位 | P1 | 0.5 |
| O9 | **契约与前端降级** | `retrieved` 事件加可选字段；历史快照缺字段降级；卡片按 sourceType 图标 + 跳转 | 避免旧数据渲染崩 | 兼容上线 | P1 | 1.0（含前端 0.5） |
| O10 | **成本与限流** | 同步并发上限、每日同步配额、embedding 调用计数指标 | 防止批量同步打爆 TPM | 成本可控 | P1 | 0.5 |

**总量**：P0 项 11.0 人日；P1 项 3.0 人日；文档治理 0.5 人日；联调与灰度 2.0 人日；前端 2.0 人日 → **合计 ≈ 18.5 人日**。

### 4.1 修正后的目标架构

```mermaid
flowchart TD
    Q[用户提问] --> R{意图分流}
    R -->|何时/多少天/几次| F[MemoryFactQuery<br/>MySQL 精确查询]
    R -->|语义回忆| M[记忆集合检索<br/>love_memory_base]
    R -->|通用建议| K[知识集合检索<br/>love_knowledge_base]
    R -->|不确定| M
    M --> P[分层配额 + rerank<br/>visibility 过滤]
    F --> A[答案组装]
    K --> A
    P --> A
    A --> S[SSE: meta/retrieved/delta/done]
    B[业务写操作] --> O[(memory_sync_outbox)]
    O --> C[同步消费者<br/>AFTER_COMMIT + 重试]
    C --> M
    C -->|写台账状态机| L[(love_qa_documents)]
    D[每日对账] --> L
```

**与原文的差异**：新增意图分流节点（原文无）；双库改为物理两集合（原文为同集合双 filter）；新增 outbox 与对账两条链路（原文只有"事件/定时"两个名词）。

---

## 5. 可执行计划

> **排期口径**：周次相对"启动日"（启动前提：§7 决策项拍板）。单人实施按 4 周排；若前端可并行，压缩到 3 周。
> **角色缩写**：BE-AI（`lovespace-ai` 检索/Prompt）、BE-USER（`lovespace-user` 台账/同步/控制器）、FE（前端）、PO（产品）、QA。

### S0 决策与冻结（W0，0.5 人日）

| 任务 | 负责人 | 依赖 | 产出 | 验收 |
|---|---|---|---|---|
| S0-1 拍板四项：是否做、是否接受"事实类走 SQL"、两库物理分离、与行程 Agent 先后 | PO + BE-AI | — | `decisions.md` 新增 1 节（4 条决策 + 日期） | 决议写入仓库，无"待定"项 |
| S0-2 冻结本文评审结论为基线 | BE-AI | S0-1 | 本文档状态改为"已评审" | 文档 PR 合并 |

**门禁 M0**：四项决策全部有明确结论，否则不进入 S1（避免边做边改架构）。

### S1 基线与评测集（W1，2.5 人日）

| 任务 | 负责人 | 依赖 | 产出 | 验收 |
|---|---|---|---|---|
| S1-1 存量盘点：5 表 `count(*)`、情侣数、照片空描述占比、可见性=1 占比 | BE-USER | — | 一页 `baseline.md` 数据表 | 5 个数字齐全 |
| S1-2 20 条 golden 集（12 语义 / 4 事实 / 4 对抗） | QA + PO | S1-1 | `lovespace-memory/eval/love_memory_golden.jsonl` | 每条含 query、期望依据 `sourceId`、期望答案要点 |
| S1-3 基线脚本：跑现网 `love-qa/chat/stream`，记录 recall@4、引用命中率、P95 首字节 | BE-AI | S1-2 | `eval/run_baseline.py` + 基线结果表 | 可重复执行，数值入档 |
| S1-4 成本估算：条数 × 单价 → 月成本上限 | BE-AI | S1-1 | 成本表 + 同步限流参数 | 给出上界与限流值 |

**门禁 M1**：golden 集 ≥20 条且覆盖三类；基线数值已记录（后续所有对比以它为分母）。

### S2 数据接入与一致性（W2，6.0 人日）

| 任务 | 负责人 | 依赖 | 产出 | 验收 |
|---|---|---|---|---|
| S2-1 `MemoryEntryBuilder`：5 类数据源 → 结构化文本 + metadata（含 `visibility`/`ownerUserId`/`date`/`sourceType`） | BE-USER | S1-2 | 类 + 单测（每类 1 条正例 1 条空值边界） | 单测全绿；空描述照片走模板兜底 |
| S2-2 DDL：台账加 `source_type/source_id/visibility` + 唯一键；outbox 表；两表补 `updated_at` | BE-USER | — | `resources/sql/love_memory.sql` | 在本地 MySQL 实跑通过、可重复执行 |
| S2-3 记忆集合 `love_memory_base` 初始化 + 双 VectorStore Bean | BE-AI | S2-2 | 配置 + schema 保障 | 启动日志显示两集合 ready；现网 love-qa 回归通过 |
| S2-4 `MemorySyncService`：outbox 消费、状态机、重试（3 次指数退避 + 抖动）、墓碑跳过 | BE-USER | S2-2 | 服务 + 单测 | 失败注入后 3 次重试落 `FAILED`；墓碑条目不重生 |
| S2-5 业务事件接入 5 处（时间轴/相册/纪念日/计划/绑定），`AFTER_COMMIT` | BE-USER | S2-4 | 改动 5 个 ServiceImpl | 写操作后 ≤30s 可检索；回滚事务不产生同步 |
| S2-6 每日对账任务 | BE-USER | S2-4 | 定时任务 + 指标 | 制造 1 条脏数据能被对账发现并修复 |

**门禁 M2**：①新增时间轴 → 30s 内可检索到；②删除业务记录 → 检索不到且不重生；③`visibility=1` 的记录对伴侣不可见（手工用例）。

### S3 检索与分流（W3，5.0 人日）

| 任务 | 负责人 | 依赖 | 产出 | 验收 |
|---|---|---|---|---|
| S3-1 filter builder 扩展（记忆/知识/来源类型/可见性四类表达式） | BE-AI | S2-3 | 方法 + 单测 | 表达式对真实 Milvus 生效（集成测 1 条） |
| S3-2 分层配额召回 + 记忆侧独立阈值/topK 标定 | BE-AI | S3-1、M1 | 路由器 | 12 条语义题 recall@4 ≥ 0.83 |
| S3-3 `MemoryFactQuery`：纪念日/天数/次数/最近一次 | BE-AI + BE-USER | S3-1 | 查询服务 + 单测 | 4 条事实题 100% 正确、P95 < 300ms |
| S3-4 Prompt 契约改造（定界、数据非指令、无记录说明、来源优先） | BE-AI | S3-2 | Prompt 模板 + 版本号 | 4 条对抗题 0 执行注入指令 |
| S3-5 `retrieved` 事件加可选字段（`sourceType/sourceId/date`） | BE-USER | S3-2 | 契约变更 | 新旧会话都能渲染 |
| S3-6 指标埋点：新增 `MEMORY_RETRIEVE`、同步成功率、配额命中分布 | BE-AI | S3-2 | 埋点 + 日志样例 | 一条样例 trace 含 6 阶段耗时 |

**门禁 M3**：三类题（语义/事实/对抗）同时达标；P95 首字节 ≤ 基线 ×1.15。

### S4 前端与体验（W3 并行，2.0 人日）

| 任务 | 负责人 | 依赖 | 产出 | 验收 |
|---|---|---|---|---|
| S4-1 引用卡片来源区分 + 跳转（时间轴/相册详情/纪念日/计划） | FE | S3-5 | 组件改动 | 4 类卡片跳转正确 |
| S4-2 空状态与引导文案 | FE | — | 文案 | 无记忆时提示"同步我们的回忆" |
| S4-3 记忆条目管理页（列表/删除/重同步） | FE | S2-4 | 页面 + 服务 | 删除后不影响业务数据 |

**门禁 M4**：前端 build / lint / typecheck 全绿，硬编码色值为 0（沿用 V2 门禁）。

### S5 灰度、观测与回滚（W4，2.0 人日）

| 任务 | 负责人 | 依赖 | 产出 | 验收 |
|---|---|---|---|---|
| S5-1 双开关：`memory-rag-enabled`（全局）、按 coupleId 白名单灰度 | BE-USER | S3-2 | 配置项 | 关闭时行为与现网完全一致 |
| S5-2 指标看板 4 项：问答成功率、P95 首字节、同步失败率、单次问答 embedding 调用数 | BE-AI | S3-6 | 面板/日志检索式 | 4 项可查 |
| S5-3 回滚预案：开关回滚（<1min）、同步暂停、集合可弃 | BE-AI | S5-1 | 文档 1 页 | 演练 1 次成功 |
| S5-4 冒烟与验收报告 | QA | M2/M3/M4 | 报告 | §6 全部门禁打勾 |

**门禁 M5（上线）**：§6 量化指标全部达标 + 回滚演练通过 + 灰度 5% 连续 48h 无 P0。

---

## 6. 验收标准（量化，替代原文描述性验收）

| 维度 | 指标 | 通过线 | 测法 |
|---|---|---|---|
| 语义回忆准确率 | recall@4（期望依据条目被召回） | ≥ 0.83（12 题 ≥10） | S1-3 脚本 |
| 引用准确率 | 回答引用的 `sourceId` 确实包含答案依据 | ≥ 0.90 | 人工抽检 20 条 |
| 精确事实 | 纪念日/天数/次数类回答正确率 | 100%（4/4） | golden 事实题 |
| 隐私隔离 | 跨情侣不可见、`visibility=1` 对伴侣不可见、越权端点 403 | 100%（≥6 用例） | 手工用例 + 集成测 |
| 对抗安全 | 注入指令不执行、无依据不编造 | 4/4 通过 | golden 对抗题 |
| 一致性 | 增删改后 30s 内检索态正确；对账差异 0 | 100% | S5-4 冒烟 |
| 延迟 | 问答 P95 首字节 ≤ 基线 ×1.15；事实类 P95 ≤ 300ms | 达标 | 埋点统计 |
| 成本 | 单次问答额外出向量调用 0；同步日调用 ≤ 限流值 | 达标 | 指标 |
| 工程门禁 | 后端 `mvn test` 全绿；前端 build/lint/typecheck 0 错 | 达标 | CI |

---

## 7. 风险登记册

| # | 风险 | 概率 | 影响 | 对策 | 触发信号 |
|---|---|---|---|---|---|
| R1 | 隐私泄露（可见性/跨情侣） | 中 | 极高 | O2 三级过滤 + 越权用例进门禁 + 灰度白名单 | 灰度期任一越权用例命中 |
| R2 | 修改 filter builder 波及现网 love-qa | 中 | 高 | 记忆用独立集合，知识侧 filter 保持原字符串不变 | 现网问答回归失败 |
| R3 | Milvus 过滤检索召回退化（低选择性 filter + IVF_FLAT） | 中高 | 高 | 提高 `nprobe` / 记忆集合用 HNSW / 后续切 partition key [待核实] | recall@4 随数据量上升而下降 |
| R4 | 事件丢失或重复导致向量与台账分叉 | 中 | 中 | outbox + 幂等键 + 每日对账 | 对账差异 > 0 |
| R5 | 批量同步打爆 embedding TPM 限额 | 中 | 中 | 并发上限 + 每日配额 + 失败退避 | 429/限流错误率上升 |
| R6 | 与行程 Agent 争抢同一批 Service | 中 | 中 | S0 定序，行程 Agent 后置 | 两线同时改 `PlanServiceImpl` |
| R7 | 空描述照片占比过高导致召回无价值 | 中 | 中 | 模板兜底 + SKIPPED + 前端引导补描述 | 召回后引用内容为空模板 |
| R8 | 天数/统计类问题仍被路由到 RAG | 低 | 中 | 规则优先 + 评测集覆盖 | 事实题错答 |

---

## 8. 待确认清单（**已于 2026-12-05 全部定案**）

> 决策正文已写入 [LOVE_MEMORY_RAG.md](./LOVE_MEMORY_RAG.md) §10 与 [decisions.md](./decisions.md)「情侣记忆 RAG」节。下表保留原始待议项与结论，便于回溯。

| # | 原待议项 | 定案 | 编号 |
|---|---|---|---|
| 1 | Milvus 是否支持 partition key、版本如何 | **支持**（v2.4+，默认 64 分区、集合上限 1024，已查官方文档）；但要求**标量字段**、Spring AI 固定 schema 不支持 → P0 不用，仅作升级路径 | D1 |
| 2 | DashScope `text-embedding-v2` 单价与 TPM | **设计不写死价格**，成本按公式计，单价/限额由 S1-4 从官方计费页取值 | D2 |
| 3 | 存量条目数与情侣数 | **S1-1 现算**；全量同步 500/批、并发 2、断点续传 | D3 |
| 4 | 产品是否接受事实类由 SQL 回答 | **接受** | D4 |
| 5 | 两库物理分离 vs 单集合配额 | **物理分离**（`love_memory_base`），多约 1 人日装配成本 | D5 |
| 6 | 负责人人名与投入比例 | **角色制**（BE-AI 8.5 / BE-USER 6.0 / FE 2.0 / QA 1.5 / PO 0.5），人名组织内指派 | D6 |
| 7 | 与行程 Agent 的先后 | **记忆 RAG 先行**，行程 Agent 后置 | D7 |
| 8 | 第二 `VectorStore` Bean 是否抑制自动配置 | **不依赖自动配置**，两个 Bean 全部显式声明 | D8 |
| 9 | 台账复用 vs 独立表（评审追加） | **复用 `love_qa_documents`** + 加 3 列 + 唯一键；知识分支 SQL 加 `source_type IS NULL` | D9 |

---

## 9. 对原文的修订建议（逐节）

> **状态**：2026-12-05 已按本节逐条落实，原文 `LOVE_MEMORY_RAG.md` 已改写为定稿版（§1.3/§3.3/§3.4/§4.3/§4.6/§5.4/§7/§10 为新增章节）。下表保留为审计对照。

| 原文位置 | 修订动作 |
|---|---|
| 标题/状态/末行 | 统一为"设计已评审（2026-12-05），基于 2026-12 基线"；日期三处一致 |
| §1.4 原则 3 | 增补"可见性分级"为第 6 条原则 |
| §2.3 metadata | 增 `visibility`、`ownerUserId`、`library` 三个字段 |
| §2.4 分片 | 增"空描述照片模板兜底 / 三者皆空不入库"规则 |
| §3.3 路由 | 方案 A 改为"单集合配额召回"或"两集合分别召回"；删除跨池 RRF 表述 |
| §3.4 Prompt | 增"数据非指令"、"无记录则明确说明" |
| §3.5 前端 | 增 `retrieved` 字段扩展与历史数据降级 |
| §4.3 台账 | 方案 1 结论改为"评分：复用省工期但引入关键词污染，需配 `source_type` 过滤后采用" |
| §4.4 | 增 outbox、AFTER_COMMIT、墓碑、对账四项 |
| §6 计划 | 每阶段补 DoD 与门禁（引用本文 §6）；评测从 P2-3 前移到阶段 0 |
| §6 P3-3 | "Partition 隔离 couple_{id}" 改为 partition key 多租户 |
| §7 风险 | 增隐私泄露、召回退化、事件丢失三类 |
| 新增章节 | "意图分流"、"评测基线"、"可观测指标"、"灰度与回滚" |

---

**评审人**：AI Agent 工程（程枢）· **评审日期**：2026-12-05 · **关联**：[LOVE_MEMORY_RAG.md](./LOVE_MEMORY_RAG.md)、[love-qa-rag.md](./love-qa-rag.md)、[RAG_PHASED_OPTIMIZATION.md](./RAG_PHASED_OPTIMIZATION.md)
