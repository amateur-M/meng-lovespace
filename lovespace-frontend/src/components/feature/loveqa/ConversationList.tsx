import { Button } from '../../ui/Button'
import { Icon } from '../../common/Icon'
import type { LoveQaConversationSummary } from '../../../services/loveQa'
import { formatRelativeDate } from '../../../lib/format'
import { cx } from '../../../lib/cx'

export type ConversationListProps = {
  conversations: LoveQaConversationSummary[]
  activeId: string | null
  onSelect: (id: string) => void
  onNew: () => void
}

/** 画板 09 左列：历史对话 + 开启新对话 */
export function ConversationList({
  conversations,
  activeId,
  onSelect,
  onNew,
}: ConversationListProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-cardTitle text-ink">小满答答</h2>
          <p className="text-caption text-muted">基于你们的回忆回答 · 随时在线</p>
        </div>
      </div>

      <Button variant="secondary" block icon={<Icon name="plus" size={16} />} onClick={onNew}>
        开启新对话
      </Button>

      {conversations.length === 0 ? (
        <p className="py-4 text-caption text-muted">还没有对话，从下面的问题开始吧</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {conversations.map((conversation) => (
            <li key={conversation.conversationId}>
              <button
                type="button"
                onClick={() => onSelect(conversation.conversationId)}
                aria-current={activeId === conversation.conversationId ? 'true' : undefined}
                className={cx(
                  'w-full min-h-11 rounded-input px-3 py-2 text-left transition-colors',
                  activeId === conversation.conversationId
                    ? 'bg-brand-light text-brand-deep'
                    : 'text-secondary hover:bg-softPink hover:text-ink',
                )}
              >
                <span className="block truncate text-body">
                  {conversation.title || '未命名对话'}
                </span>
                <span className="block text-caption text-muted">
                  {formatRelativeDate(conversation.updatedAt)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default ConversationList
