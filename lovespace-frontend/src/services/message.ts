import { http } from './http'
import type { ApiResponse } from '../types/api'
import type {
  ChatMessage,
  MessageListParams,
  ScheduledMessagePayload,
  SendMessagePayload,
} from '../types/message'

/**
 * 消息契约层（P0 冻结）：路径、payload 与响应解析与改造前 pages/Chat.tsx 内的直连调用完全一致。
 * 页面与 hook 后续只能调用此文件导出的函数，不得重写端点路径。
 */

export async function getMessages(params: MessageListParams) {
  const { data } = await http.get<ApiResponse<ChatMessage[]>>('/api/v1/messages', { params })
  return data
}

export async function markMessageRead(messageId: string) {
  const { data } = await http.put<ApiResponse<null>>(`/api/v1/messages/${messageId}/read`)
  return data
}

export async function sendScheduledMessage(payload: ScheduledMessagePayload) {
  const { data } = await http.post<ApiResponse<ChatMessage>>('/api/v1/messages/scheduled', payload)
  return data
}

export async function sendMessage(payload: SendMessagePayload) {
  const { data } = await http.post<ApiResponse<ChatMessage>>('/api/v1/messages/send', payload)
  return data
}

export async function retractMessage(messageId: string) {
  const { data } = await http.post<ApiResponse<null>>(`/api/v1/messages/${messageId}/retract`)
  return data
}
