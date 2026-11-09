/** 消息领域类型：从 components/MessageBubble 收敛至类型层，供 services/ 与页面共用（P0 契约冻结层）。 */
export type ChatMessage = {
  id: string
  senderId: string
  receiverId: string
  content: string
  messageType: 'text' | 'image' | 'voice' | 'letter'
  isRead: number
  readTime: string | null
  isRetracted: number
  createdAt: string
  isScheduled: number
  scheduledTime: string | null
}

export type MessageListParams = {
  coupleId: string
  page: number
  pageSize: number
}

export type SendMessagePayload = {
  coupleId: string
  receiverId: string
  content: string
  messageType: 'text'
}

export type ScheduledMessagePayload = SendMessagePayload & {
  scheduledTime: string
}
