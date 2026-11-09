import type { ChatMessage } from '../types/message'
import { readToken } from './token'
import { resolveWsUrl } from './env'

export type ChatSocketStatus = 'connecting' | 'open' | 'closed'

export type ChatSocketEvent =
  | { type: 'privateMessage'; data: ChatMessage }
  | { type: 'error'; message?: string }

export type ChatSocket = {
  send: (payload: Record<string, unknown>) => boolean
  close: () => void
}

type Options = {
  coupleId: string
  onEvent: (event: ChatSocketEvent) => void
  onStatus: (status: ChatSocketStatus) => void
}

/**
 * 私密消息 WebSocket（契约：`/ws/chat?token=` + `{type:'subscribe',coupleId}`）。
 * 修复点（清单 6.10 / P4）：指数退避重连、卸载时清理定时器、不重复建连、
 * 连接关闭后不再发送。
 */
export function createChatSocket({ coupleId, onEvent, onStatus }: Options): ChatSocket {
  let socket: WebSocket | null = null
  let retryTimer: number | null = null
  let attempt = 0
  let closedByUser = false

  const connect = () => {
    if (closedByUser) return
    onStatus('connecting')
    try {
      socket = new WebSocket(resolveWsUrl(readToken()))
    } catch {
      onStatus('closed')
      scheduleRetry()
      return
    }

    socket.onopen = () => {
      attempt = 0
      onStatus('open')
      socket?.send(JSON.stringify({ type: 'subscribe', coupleId }))
    }

    socket.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data) as {
          type?: string
          data?: ChatMessage
          message?: string
        }
        if (payload.type === 'privateMessage' && payload.data) {
          onEvent({ type: 'privateMessage', data: payload.data })
        } else if (payload.type === 'error') {
          onEvent({ type: 'error', message: payload.message })
        }
      } catch {
        /* 忽略非 JSON 帧 */
      }
    }

    socket.onclose = () => {
      onStatus('closed')
      if (!closedByUser) scheduleRetry()
    }

    socket.onerror = () => {
      onStatus('closed')
    }
  }

  const scheduleRetry = () => {
    if (closedByUser || retryTimer != null) return
    attempt += 1
    const delay = Math.min(30_000, 1000 * 2 ** Math.min(attempt - 1, 4))
    retryTimer = window.setTimeout(() => {
      retryTimer = null
      connect()
    }, delay)
  }

  connect()

  return {
    send: (payload) => {
      if (socket?.readyState !== WebSocket.OPEN) return false
      socket.send(JSON.stringify(payload))
      return true
    },
    close: () => {
      closedByUser = true
      if (retryTimer != null) {
        window.clearTimeout(retryTimer)
        retryTimer = null
      }
      socket?.close()
      socket = null
      onStatus('closed')
    },
  }
}
