import { useCallback, useEffect, useRef, useState } from 'react'
import { streamLoveQaChat } from '../lib/sse'
import type { RetrievedChunk } from '../lib/sse'

export type SseChatBody = {
  message: string
  conversationId?: string
  coupleId?: string
}

/**
 * D2 / P4：SSE 流式问答。
 * - 增量 delta 累积到本地 state（不做乐观缓存写入，避免与 MySQL 落库记录重复）
 * - done 后由调用方 invalidate 会话与消息缓存
 * - 卸载或调用 stop() 时通过 AbortController 中止请求
 */
export function useSseChat({ onDone }: { onDone: (conversationId: string) => void }) {
  const [streaming, setStreaming] = useState(false)
  const [content, setContent] = useState('')
  const [retrieved, setRetrieved] = useState<RetrievedChunk[]>([])
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const doneRef = useRef(onDone)

  useEffect(() => {
    doneRef.current = onDone
  }, [onDone])

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  const send = useCallback(async (body: SseChatBody) => {
    if (abortRef.current) return
    const controller = new AbortController()
    abortRef.current = controller
    setStreaming(true)
    setContent('')
    setRetrieved([])
    setError(null)

    let conversationId = body.conversationId ?? ''

    try {
      await streamLoveQaChat(
        body,
        {
          onMeta: (id) => {
            conversationId = id
          },
          onRetrieved: setRetrieved,
          onDelta: (chunk) => setContent((prev) => prev + chunk),
          onDone: (payload) => {
            setContent((prev) => prev || payload.reply)
            doneRef.current(payload.conversationId || conversationId)
          },
          onError: (_code, message) => setError(message),
        },
        controller.signal,
      )
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setError(err instanceof Error ? err.message : '问答失败，请稍后再试')
      }
    } finally {
      setStreaming(false)
      abortRef.current = null
    }
  }, [])

  const stop = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setStreaming(false)
  }, [])

  /** 清空本地流式副本：done 后回复已由服务端消息列表接管，调用方 invalidate 完成后调用，避免同一条回复渲染两次 */
  const reset = useCallback(() => {
    setContent('')
    setRetrieved([])
    setError(null)
  }, [])

  return { streaming, content, retrieved, error, send, stop, reset }
}
