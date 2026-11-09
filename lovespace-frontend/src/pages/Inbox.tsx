import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Avatar } from '../components/ui/Avatar'
import { Modal } from '../components/ui/Modal'
import { Field } from '../components/ui/Field'
import { DatePicker } from '../components/ui/DatePicker'
import { EmptyState } from '../components/ui/EmptyState'
import { useToast } from '../components/ui/Toast'
import { Icon } from '../components/common/Icon'
import { AsyncBoundary } from '../components/common/AsyncBoundary'
import { usePendingInvites } from '../hooks/useInbox'
import { acceptCouple } from '../services/couple'
import type { CouplePendingInvite } from '../services/couple'
import { queryKeys } from '../lib/queryKeys'
import { unwrap } from '../lib/api'
import { formatDateTime, formatRelativeDate } from '../lib/format'
import { resolveMediaUrl } from '../utils/mediaUrl'
import { cx } from '../lib/cx'

type Filter = 'all' | 'interaction' | 'reminder' | 'system'

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'interaction', label: '互动' },
  { key: 'reminder', label: '提醒' },
  { key: 'system', label: '系统' },
]

/** 画板 12 · 个人消息：筛选 + 邀请处理（数据源为待处理邀请，不发明通知接口） */
export default function Inbox() {
  const [filter, setFilter] = useState<Filter>('all')
  const [active, setActive] = useState<CouplePendingInvite | null>(null)
  const [startDate, setStartDate] = useState('')
  const toast = useToast()
  const queryClient = useQueryClient()
  const query = usePendingInvites()

  const accept = useMutation({
    mutationFn: async ({ bindingId, startDate }: { bindingId: string; startDate: string }) =>
      unwrap(await acceptCouple(bindingId, startDate || null), '接受邀请失败'),
    onSuccess: async () => {
      toast.success('已成功绑定，去首页看看吧')
      setActive(null)
      setStartDate('')
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.couple.info() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.couple.pendingInvites() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.inbox.pendingCount() }),
      ])
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : '接受邀请失败'),
  })

  const invitations = query.data ?? []
  // 邀请属于「提醒」类；互动与系统暂无数据源，如实展示空态
  const visible = filter === 'all' || filter === 'reminder' ? invitations : []

  return (
    <div className="flex flex-col gap-card pb-4">
      <div className="flex items-center justify-between gap-6">
        <div
          role="tablist"
          aria-label="消息筛选"
          className="flex gap-2 rounded-chip bg-softPink p-1"
        >
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={filter === item.key}
              onClick={() => setFilter(item.key)}
              className={cx(
                'min-h-11 rounded-chip px-4 text-body transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                filter === item.key
                  ? 'bg-surface font-medium text-brand-deep shadow-card'
                  : 'text-secondary hover:text-ink',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <Button variant="ghost" size="sm" onClick={() => toast.info('邀请需要处理后才会计为已读')}>
          全部标为已读
        </Button>
      </div>

      <Card padding="lg">
        <AsyncBoundary query={query} isEmpty={() => false} loadingText="正在加载消息…">
          {visible.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {visible.map((invite) => (
                <li key={invite.bindingId}>
                  <div className="flex items-center gap-4 rounded-input px-2 py-3 transition-colors hover:bg-softPink">
                    <Avatar
                      src={resolveMediaUrl(invite.inviter.avatarUrl) || undefined}
                      name={invite.inviter.username}
                      size={44}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-body font-medium text-ink">
                        {invite.inviter.username} 邀请你成为情侣
                      </p>
                      <p className="mt-1 truncate text-caption text-secondary">
                        {invite.invitedAt
                          ? `${formatRelativeDate(invite.invitedAt)} · ${formatDateTime(invite.invitedAt)}`
                          : '刚刚'}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => {
                        setActive(invite)
                        setStartDate('')
                      }}
                    >
                      接受邀请
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={filter === 'reminder' || filter === 'all' ? 'bell' : 'message'}
              title={filter === 'reminder' || filter === 'all' ? '暂无待处理消息' : '暂无这类消息'}
              description={
                filter === 'reminder' || filter === 'all'
                  ? '有人邀请你成为情侣时会出现在这里'
                  : '互动与系统通知会在后续版本接入'
              }
              action={
                <Link to="/couple">
                  <Button variant="secondary">返回情侣首页</Button>
                </Link>
              }
            />
          )}
        </AsyncBoundary>
      </Card>

      <Card padding="lg">
        <div className="flex items-start gap-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-input bg-softPink text-brand-deep">
            <Icon name="heart" size={18} />
          </span>
          <div>
            <h3 className="text-cardTitle text-ink">关于消息</h3>
            <p className="mt-1 text-body leading-relaxed text-secondary">
              这里只展示需要你处理的事情：情侣邀请、互动与提醒。两个人之间的对话在「私密消息」里，
              仅你们两人可见。
            </p>
            <Link
              to="/chat"
              className="mt-2 inline-flex items-center gap-1 text-caption font-medium text-brand-deep hover:text-ink"
            >
              去私密消息
              <Icon name="arrowRight" size={14} />
            </Link>
          </div>
        </div>
      </Card>

      <Modal
        open={Boolean(active)}
        onClose={() => setActive(null)}
        title="接受情侣邀请"
        footer={
          <>
            <Button variant="ghost" onClick={() => setActive(null)}>
              取消
            </Button>
            <Button
              loading={accept.isPending}
              onClick={() => active && accept.mutate({ bindingId: active.bindingId, startDate })}
            >
              确认绑定
            </Button>
          </>
        }
      >
        <p className="text-body text-secondary">
          与 <span className="font-medium text-ink">{active?.inviter.username}</span>{' '}
          绑定后即可使用时间轴、相册与共同计划。可指定恋爱开始日，留空则从今天算起。
        </p>
        <div className="mt-4">
          <Field label="恋爱开始日（可选）" htmlFor="accept-start-date">
            <DatePicker
              id="accept-start-date"
              value={startDate}
              onChange={setStartDate}
              max={new Date().toISOString().slice(0, 10)}
            />
          </Field>
        </div>
      </Modal>
    </div>
  )
}
