import { env } from './env'
import { readToken } from './token'

export type RetrievedChunk = {
  id: string
  textPreview: string
  score?: number
  source?: string
  metadata?: Record<string, unknown>
}

export type LoveQaChatBody = {
  message: string
  conversationId?: string
  coupleId?: string
}

export type LoveQaStreamHandlers = {
  onMeta: (conversationId: string) => void
  onRetrieved?: (chunks: RetrievedChunk[]) => void
  onDelta: (chunk: string) => void
  onDone: (payload: { reply: string; conversationId: string }) => void
  onError: (code: number, message: string) => void
}

/** SSE 分块解析（事件名 meta / retrieved / delta / done / error，data 为 JSON） */
export function splitSseBlocks(buffer: string): { blocks: string[]; rest: string } {
  const blocks: string[] = []
  let rest = buffer
  for (;;) {
    let sepIdx = rest.indexOf('\r\n\r\n')
    let sepLen = 4
    if (sepIdx < 0) {
      sepIdx = rest.indexOf('\n\n')
      sepLen = 2
    }
    if (sepIdx < 0) break
    blocks.push(rest.slice(0, sepIdx))
    rest = rest.slice(sepIdx + sepLen)
  }
  return { blocks, rest }
}

export function parseSseBlock(block: string): { event: string; data: string } | null {
  let event = 'message'
  const dataLines: string[] = []
  for (const rawLine of block.split(/\r?\n/)) {
    if (rawLine === '') continue
    if (rawLine.startsWith('event:')) {
      event = rawLine.slice(6).trim()
    } else if (rawLine.startsWith('data:')) {
      dataLines.push(rawLine.slice(5).replace(/^\s/, ''))
    }
  }
  if (dataLines.length === 0) return null
  return { event, data: dataLines.join('\n') }
}

/**
 * 流式恋爱问答（SSE）。端点与事件格式为冻结契约，仅把解析器从 service 层移到 lib。
 * 支持 AbortSignal：组件卸载 / 用户停止时中止请求，不再写入状态。
 */
export async function streamLoveQaChat(
  body: LoveQaChatBody,
  handlers: LoveQaStreamHandlers,
  signal?: AbortSignal,
): Promise<void> {
  const token = readToken()
  const response = await fetch(`${env.apiBaseUrl}/api/v1/ai/love-qa/chat/stream`, {
    method: 'POST',
    credentials: env.sessionDistributed ? 'include' : 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
    signal,
  })

  if (!response.ok) {
    let message = `请求失败 (${response.status})`
    try {
      const payload = (await response.json()) as { message?: string }
      if (payload?.message) message = payload.message
    } catch {
      /* 非 JSON 错误体 */
    }
    handlers.onError(response.status, message)
    return
  }

  if (!response.body) {
    handlers.onError(0, '响应体为空')
    return
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let carry = ''
  let doneEvent = false
  let streamFailed = false

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    carry += decoder.decode(value, { stream: true })
    const { blocks, rest } = splitSseBlocks(carry)
    carry = rest

    for (const block of blocks) {
      const parsed = parseSseBlock(block)
      if (!parsed) continue
      try {
        if (parsed.event === 'meta') {
          const payload = JSON.parse(parsed.data) as { conversationId?: string }
          if (payload.conversationId) handlers.onMeta(payload.conversationId)
        } else if (parsed.event === 'retrieved') {
          const payload = JSON.parse(parsed.data) as { chunks?: RetrievedChunk[] }
          if (payload.chunks && handlers.onRetrieved) handlers.onRetrieved(payload.chunks)
        } else if (parsed.event === 'delta') {
          const payload = JSON.parse(parsed.data) as { t?: string }
          if (payload.t) handlers.onDelta(payload.t)
        } else if (parsed.event === 'done') {
          const payload = JSON.parse(parsed.data) as { reply?: string; conversationId?: string }
          doneEvent = true
          handlers.onDone({
            reply: payload.reply ?? '',
            conversationId: payload.conversationId ?? '',
          })
        } else if (parsed.event === 'error') {
          streamFailed = true
          const payload = JSON.parse(parsed.data) as { code?: number; message?: string }
          const message = payload.message ?? '未知错误'
          handlers.onError(payload.code ?? 500, message)
          throw new Error(message)
        }
      } catch (error) {
        if (streamFailed) throw error
        streamFailed = true
        handlers.onError(500, '解析流数据失败')
        throw new Error('解析流数据失败')
      }
    }
  }

  if (!doneEvent && !streamFailed) {
    handlers.onError(500, '流意外结束')
    throw new Error('流意外结束')
  }
}
