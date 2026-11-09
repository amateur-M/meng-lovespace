import { Avatar } from '../../ui/Avatar'
import { Card } from '../../ui/Card'
import { Badge } from '../../ui/Badge'
import { Icon } from '../../common/Icon'
import type { User } from '../../../services/auth'
import type { ChatMessage } from '../../../types/message'
import type { ChatSocketStatus } from '../../../lib/ws'
import { formatRelativeDate } from '../../../lib/format'
import { resolveMediaUrl } from '../../../utils/mediaUrl'

const QUICK_PHRASES = ['今天想你了', '到家了吗？', '晚安，早点睡']

export type ConversationPanelProps = {
  partner: User
  days: number
  unreadCount: number
  latest: ChatMessage | null
  status: ChatSocketStatus
  onQuickSend: (text: string) => void
  disabled: boolean
}

/** 画板 06：会话信息 + 快捷发送 + 隐私说明 */
export function ConversationPanel({
  partner,
  days,
  unreadCount,
  latest,
  status,
  onQuickSend,
  disabled,
}: ConversationPanelProps) {
  const online = status === 'open'

  return (
    <div className="flex flex-col gap-card">
      <Card padding="lg">
        <div className="flex items-center gap-3">
          <Badge dot={unreadCount > 0}>
            <Avatar
              src={resolveMediaUrl(partner.avatarUrl) || undefined}
              name={partner.username}
              size={48}
            />
          </Badge>
          <div className="min-w-0">
            <p className="truncate text-cardTitle text-ink">{partner.username}</p>
            <p className="flex items-center gap-1 text-caption text-secondary">
              <span
                aria-hidden="true"
                className={
                  online
                    ? 'h-1.5 w-1.5 rounded-chip bg-success'
                    : 'h-1.5 w-1.5 rounded-chip bg-muted'
                }
              />
              {online ? '在线' : '重新连接中'}
            </p>
          </div>
        </div>

        <p className="mt-4 text-caption text-secondary">在一起 {days} 天</p>
        {latest ? (
          <p className="mt-2 truncate text-caption text-muted">
            {latest.isRetracted === 1 ? '一条消息已撤回' : latest.content}
            {' · '}
            {formatRelativeDate(latest.createdAt)}
          </p>
        ) : null}
      </Card>

      <Card padding="lg">
        <h3 className="text-cardTitle text-ink">快捷发送</h3>
        <ul className="mt-3 flex flex-col gap-2">
          {QUICK_PHRASES.map((phrase) => (
            <li key={phrase}>
              <button
                type="button"
                onClick={() => onQuickSend(phrase)}
                disabled={disabled}
                className="flex min-h-11 w-full items-center gap-2 rounded-input bg-softPink px-3 text-left text-body text-ink hover:bg-brand-light disabled:opacity-50"
              >
                <Icon name="send" size={14} className="text-brand" />
                {phrase}
              </button>
            </li>
          ))}
        </ul>
      </Card>

      <p className="px-1 text-caption leading-relaxed text-muted">
        只有你们两个人能看见这里的每一句话。消息保存在你们自己的服务器上，不会同步给任何第三方。
      </p>
    </div>
  )
}

export default ConversationPanel
