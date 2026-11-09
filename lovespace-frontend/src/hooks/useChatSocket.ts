import { useEffect, useRef, useState } from 'react'
import { createChatSocket } from '../lib/ws'
import type { ChatSocket, ChatSocketEvent, ChatSocketStatus } from '../lib/ws'

/**
 * 订阅当前情侣会话的实时消息；返回连接状态与发送函数。
 * 回调通过 ref 保存，避免父组件重渲染导致反复建连。
 */
export function useChatSocket(
  coupleId: string | null,
  onEvent: (event: ChatSocketEvent) => void,
): { status: ChatSocketStatus; send: (payload: Record<string, unknown>) => boolean } {
  const [status, setStatus] = useState<ChatSocketStatus>('closed')
  const socketRef = useRef<ChatSocket | null>(null)
  const handlerRef = useRef(onEvent)
  useEffect(() => {
    handlerRef.current = onEvent
  }, [onEvent])

  useEffect(() => {
    if (!coupleId) return
    const socket = createChatSocket({
      coupleId,
      onEvent: (event) => handlerRef.current(event),
      onStatus: setStatus,
    })
    socketRef.current = socket
    return () => {
      socket.close()
      socketRef.current = null
    }
  }, [coupleId])

  return {
    status,
    send: (payload) => socketRef.current?.send(payload) ?? false,
  }
}
