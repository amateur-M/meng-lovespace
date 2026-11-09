import { useState } from 'react'
import { Icon } from '../../common/Icon'
import type { ChatMessage } from '../../../types/message'
import { formatDateTime } from '../../../lib/format'
import { cx } from '../../../lib/cx'

export type MessageBubbleProps = {
  message: ChatMessage
  isMine: boolean
  onRetract: (id: string) => void
}

/** 画板 06：左侧浅粉气泡、右侧实心玫瑰气泡；2 分钟内可撤回 */
export function MessageBubble({ message, isMine, onRetract }: MessageBubbleProps) {
  // 渲染期不读 Date.now()（react-hooks/purity）：挂载时取一次，用于判断 2 分钟撤回窗口
  const [mountedAt] = useState(() => Date.now())

  if (message.isRetracted === 1) {
    return (
      <div className="flex justify-center py-1">
        <span className="rounded-chip bg-softPink px-3 py-1 text-caption text-muted">
          这条消息已撤回
        </span>
      </div>
    )
  }

  const canRetract = isMine && mountedAt - new Date(message.createdAt).getTime() <= 2 * 60 * 1000

  return (
    <div className={cx('flex gap-2', isMine ? 'justify-end' : 'justify-start')}>
      <div className={cx('flex max-w-[72%] flex-col gap-1', isMine && 'items-end')}>
        <div
          className={cx(
            'whitespace-pre-wrap break-words rounded-card px-4 py-3 text-body leading-relaxed',
            isMine
              ? 'rounded-br-input bg-brand text-surface'
              : 'rounded-bl-input border border-subtle bg-surface text-ink',
          )}
        >
          {message.content}
        </div>
        <div className="flex items-center gap-2 px-1 text-caption text-muted">
          <span>{formatDateTime(message.createdAt)}</span>
          {message.isScheduled === 1 ? <span>定时</span> : null}
          {canRetract ? (
            <button
              type="button"
              onClick={() => onRetract(message.id)}
              className="flex items-center gap-0.5 hover:text-error"
            >
              <Icon name="close" size={12} />
              撤回
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export default MessageBubble
