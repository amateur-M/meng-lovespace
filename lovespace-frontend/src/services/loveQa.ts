import type { ApiResponse } from '../types/api'
import { http } from './http'
import type { RetrievedChunk } from '../lib/sse'

const CHAT_TIMEOUT_MS = 120_000

export type LoveQaChatBody = {
  message: string
  /** 多轮时由上轮响应带回 */
  conversationId?: string
  /** 与 couple/info 的 bindingId 一致，可选 */
  coupleId?: string
}

export type LoveQaChatResponseData = {
  reply: string
  conversationId: string
}

export type LoveQaConversationSummary = {
  conversationId: string
  title: string | null
  updatedAt: string
}

export type LoveQaConversationPageResponse = {
  total: number
  page: number
  pageSize: number
  items: LoveQaConversationSummary[]
}

export type LoveQaMessageLine = {
  id: number
  role: string
  content: string
  createdAt: string
  retrievedChunks?: RetrievedChunk[]
}

export type LoveQaMessagesResponse = {
  conversationId: string
  messages: LoveQaMessageLine[]
}

export type LoveQaIngestBody = {
  text: string
  title?: string
  sourceUrl?: string
  category?: string
  coupleId?: string
  metadata?: Record<string, unknown>
}

export type LoveQaIngestResponseData = {
  documentId: string
  status: string
  chunkCount: number
}

export type LoveQaDocumentSummary = {
  documentId: string
  coupleId: string | null
  title: string | null
  sourceUrl: string | null
  category: string | null
  scope: string
  status: string
  chunkCount: number
  createdAt: string
  updatedAt: string
}

export type LoveQaDocumentPageResponse = {
  total: number
  page: number
  pageSize: number
  items: LoveQaDocumentSummary[]
}

/** 文件上传入库（Multipart） */
export async function postLoveQaIngestFile(formData: FormData) {
  const { data } = await http.post<ApiResponse<LoveQaIngestResponseData>>(
    '/api/v1/ai/love-qa/ingest/file',
    formData,
    {
      timeout: 120_000,
      headers: { 'Content-Type': 'multipart/form-data' },
    },
  )
  return data
}

/** URL 抓取入库 */
export async function postLoveQaIngestUrl(body: {
  sourceUrl: string
  title?: string
  category?: string
  coupleId?: string
}) {
  const { data } = await http.post<ApiResponse<LoveQaIngestResponseData>>(
    '/api/v1/ai/love-qa/ingest/url',
    body,
    {
      timeout: 60_000,
    },
  )
  return data
}

/** 单轮 / 多轮恋爱问答（非流式；RAG + Redis 记忆；服务端再落 MySQL） */
export async function postLoveQaChat(body: LoveQaChatBody) {
  const { data } = await http.post<ApiResponse<LoveQaChatResponseData>>(
    '/api/v1/ai/love-qa/chat',
    body,
    {
      timeout: CHAT_TIMEOUT_MS,
    },
  )
  return data
}

/** 流式实现已移至 lib/sse.ts（清单 6.5）；此处保留同名导出，端点与事件格式不变 */
export { streamLoveQaChat as postLoveQaChatStream } from '../lib/sse'
export type { LoveQaStreamHandlers as LoveQaChatStreamHandlers, RetrievedChunk } from '../lib/sse'

/** 上传文本到知识库（MySQL 台账 + Milvus 分片入库） */
export async function postLoveQaIngest(body: LoveQaIngestBody) {
  const { data } = await http.post<ApiResponse<LoveQaIngestResponseData>>(
    '/api/v1/ai/love-qa/ingest',
    body,
    {
      timeout: 120_000,
    },
  )
  return data
}

/** 知识库文档分页列表 */
export async function getLoveQaDocuments(coupleId?: string, page = 1, pageSize = 10) {
  const { data } = await http.get<ApiResponse<LoveQaDocumentPageResponse>>(
    '/api/v1/ai/love-qa/documents',
    {
      params: { coupleId, page, pageSize },
    },
  )
  return data
}

export type LoveQaDocumentDetail = LoveQaDocumentSummary & {
  ownerUserId: string
  errorMessage: string | null
}

/** 知识库文档详情（轮询入库状态） */
export async function getLoveQaDocument(documentId: string) {
  const { data } = await http.get<ApiResponse<LoveQaDocumentDetail>>(
    `/api/v1/ai/love-qa/documents/${encodeURIComponent(documentId)}`,
  )
  return data
}

/** 删除知识库文档（Milvus 向量 + 台账） */
export async function deleteLoveQaDocument(documentId: string) {
  const { data } = await http.delete<ApiResponse<null>>(
    `/api/v1/ai/love-qa/documents/${encodeURIComponent(documentId)}`,
  )
  return data
}

/** 强制重入库 */
export async function postLoveQaReingest(documentId: string) {
  const { data } = await http.post<ApiResponse<LoveQaIngestResponseData>>(
    `/api/v1/ai/love-qa/documents/${encodeURIComponent(documentId)}/reingest`,
    null,
    { timeout: 30_000 },
  )
  return data
}

export async function getLoveQaConversations(page = 1, pageSize = 20) {
  const { data } = await http.get<ApiResponse<LoveQaConversationPageResponse>>(
    '/api/v1/ai/love-qa/conversations',
    {
      params: { page, pageSize },
    },
  )
  return data
}

export async function getLoveQaMessages(conversationId: string) {
  const { data } = await http.get<ApiResponse<LoveQaMessagesResponse>>(
    `/api/v1/ai/love-qa/conversations/${encodeURIComponent(conversationId)}/messages`,
  )
  return data
}
