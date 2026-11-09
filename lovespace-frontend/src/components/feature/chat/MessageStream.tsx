import { forwardRef } from 'react'
import { Button } from '../../ui/Button'
import { Spinner } from '../../ui/Spinner'
import { EmptyState } from '../../ui/EmptyState'
import { MessageBubble } from './MessageBubble'
import type { ChatMessage } from '../../../types/message'

export type MessageStreamProps = {
  messages: ChatMessage[]
  meId: string
  loading: boolean
  hasMore: boolean
  loadingMore: boolean
  partnerName: string
  onLoadMore: () => void
  onRetract: (id: string) => void
  onScroll?: () => void
}

/** 消息流：更早消息按需加载，滚动容器由页面持有 ref 以控制自动滚底 */
export const MessageStream = forwardRef<HTMLDivElement, MessageStreamProps>(function MessageStream(
  { messages, meId, loading, hasMore, loadingMore, partnerName, onLoadMore, onRetract, onScroll },
  ref,
) {
  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center gap-3 bg-canvas text-body text-secondary">
        <Spinner /> 正在打开你们的对话…
      </div>
    )
  }

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center bg-canvas">
        <EmptyState icon="chat" title="还没有消息" description={`和${partnerName}说第一句话吧`} />
      </div>
    )
  }

  return (
    <div ref={ref} onScroll={onScroll} className="flex-1 overflow-y-auto bg-canvas px-page py-6">
      {hasMore ? (
        <div className="mb-4 flex justify-center">
          <Button variant="ghost" size="sm" onClick={onLoadMore} loading={loadingMore}>
            加载更早的消息
          </Button>
        </div>
      ) : null}
      <div className="flex flex-col gap-3">
        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            isMine={message.senderId === meId}
            onRetract={onRetract}
          />
        ))}
      </div>
    </div>
  )
})

export default MessageStream
