import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Modal } from '../components/ui/Modal'
import { Field } from '../components/ui/Field'
import { Form } from '../components/ui/Form'
import { DatePicker } from '../components/ui/DatePicker'
import { EmptyState } from '../components/ui/EmptyState'
import { Spinner } from '../components/ui/Spinner'
import { useToast } from '../components/ui/Toast'
import { useConfirm } from '../components/common/ConfirmDialog'
import { Icon } from '../components/common/Icon'
import { AsyncBoundary } from '../components/common/AsyncBoundary'
import { PageHeader } from '../components/layout/PageHeader'
import { useForm } from '../hooks/useForm'
import { useCoupleInfo, usePendingInviteCount } from '../hooks/useCouple'
import { useTimelineRecords } from '../hooks/useTimeline'
import { useNextMemorial } from '../hooks/useMemorial'
import { usePlans } from '../hooks/usePlans'
import { inviteCouple, separateCouple, updateCoupleStartDate } from '../services/couple'
import { createPlanTask, getPlanTasks, updatePlanTask } from '../services/plan'
import type { PlanTask } from '../services/plan'
import { queryKeys } from '../lib/queryKeys'
import { unwrap } from '../lib/api'
import { formatDate, formatShortDate, isDueThisWeek } from '../lib/format'
import { toInputDateValue } from '../lib/date'
import { parseStringArray } from '../utils/timelineFields'
import { moodLabel } from '../utils/mood'
import { resolveMediaUrl } from '../utils/mediaUrl'
import { isTimelineVideoUrl } from '../utils/timelineMedia'
import { useAuthStore } from '../stores/authStore'
import type { IconName } from '../design/icons'

const QUICK_ACTIONS: { to: string; label: string; icon: IconName }[] = [
  { to: '/timeline?compose=1', label: '写回忆', icon: 'writeMemory' },
  { to: '/album', label: '传照片', icon: 'uploadPhoto' },
  { to: '/plan', label: '定计划', icon: 'makePlan' },
  { to: '/love-qa', label: '问一问', icon: 'ask' },
]

/** 画板 02 · 情侣首页：hero + 4 个快捷入口 + 最近回忆 + 下一个纪念日 + 本周一起做 */
export default function Home() {
  const coupleQuery = useCoupleInfo()
  const couple = coupleQuery.data ?? null
  const coupleId = couple?.bindingId ?? null

  if (coupleQuery.isPending) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-3 text-body text-secondary">
        <Spinner /> 正在打开你们的小世界…
      </div>
    )
  }

  if (coupleQuery.isError) {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <EmptyState
          icon="heart"
          title="没能加载情侣信息"
          description={
            coupleQuery.error instanceof Error ? coupleQuery.error.message : '请稍后重试'
          }
          action={<Button onClick={() => coupleQuery.refetch()}>重试</Button>}
        />
      </Card>
    )
  }

  if (!couple) return <BindPanel />

  return (
    <div className="flex flex-col gap-section pb-4">
      <HeroSection days={couple.relationshipDays} startDate={couple.startDate} />

      <section aria-label="快捷入口" className="grid grid-cols-4 gap-card">
        {QUICK_ACTIONS.map((action) => (
          <QuickAction key={action.to} {...action} />
        ))}
      </section>

      <div className="grid grid-cols-3 items-start gap-card">
        <div className="col-span-2">
          <RecentMemories coupleId={coupleId} />
        </div>
        <div className="flex flex-col gap-card">
          <NextMemorial coupleId={coupleId} />
          <WeeklyTasks coupleId={coupleId} />
        </div>
      </div>

      <SeparateSection />
    </div>
  )
}

/** 画板 02：白卡布局，左文右图（渐变占位，真实照片待产品提供） */
function HeroSection({ days, startDate }: { days: number; startDate: string | null }) {
  const navigate = useNavigate()
  return (
    <section
      aria-labelledby="home-hero-title"
      className="rounded-card border border-subtle bg-surface p-section"
    >
      <div className="flex items-stretch gap-section">
        <div className="flex min-w-0 flex-1 flex-col justify-center py-2">
          <p className="text-caption font-medium tracking-wide text-brand">我们在一起</p>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-numeral text-numeral font-semibold text-brand">{days}</span>
            <span className="text-body text-secondary">天</span>
          </div>
          <h2 id="home-hero-title" className="mt-2 text-body text-secondary">
            {startDate ? `${formatDate(startDate)} · 从这天开始记录` : '还没设置恋爱开始日'}
          </h2>
          <div className="mt-6 flex gap-3">
            <Button
              icon={<Icon name="writeMemory" size={18} />}
              onClick={() => navigate('/timeline?compose=1')}
            >
              写一篇回忆
            </Button>
            <Button variant="secondary" onClick={() => navigate('/timeline')}>
              看看时间轴
            </Button>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="relative hidden w-[46%] shrink-0 overflow-hidden rounded-image bg-gradient-to-br from-glowPeach via-glowPink to-brand-light lg:block"
        >
          <Icon name="heart" size={72} className="absolute right-8 top-8 text-surface opacity-40" />
          <Icon
            name="heart"
            size={36}
            className="absolute bottom-10 left-10 text-surface opacity-30"
          />
        </div>
      </div>
    </section>
  )
}

/** 画板 02：图标在上、文案在下的居中入口卡 */
function QuickAction({ to, label, icon }: { to: string; label: string; icon: IconName }) {
  const navigate = useNavigate()
  return (
    <button
      type="button"
      onClick={() => navigate(to)}
      className="flex min-h-[112px] flex-col items-center justify-center gap-3 rounded-card border border-subtle bg-surface p-card shadow-card transition-colors hover:bg-softPink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      <Icon name={icon} size={24} className="text-brand" />
      <span className="text-body text-ink">{label}</span>
    </button>
  )
}

/** 画板 02：标题在卡片外，每条回忆是一张独立白卡 */
function RecentMemories({ coupleId }: { coupleId: string | null }) {
  const user = useAuthStore((s) => s.user)
  const { data: couple } = useCoupleInfo()
  const query = useTimelineRecords(coupleId, 1, 2)

  return (
    <section aria-labelledby="recent-memories">
      <PageHeader
        title="最近回忆"
        actions={
          <Link
            to="/timeline"
            className="text-caption font-medium text-brand-deep hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            查看全部
          </Link>
        }
      />
      <div className="mt-4">
        <AsyncBoundary
          query={query}
          isEmpty={(page) => !page || page.records.length === 0}
          loadingText="正在翻开回忆…"
          empty={
            <Card>
              <EmptyState
                icon="writeMemory"
                title="还没有写下第一篇"
                description="今天发生了什么，值得被记住"
                action={
                  <Link to="/timeline?compose=1">
                    <Button>写第一篇回忆</Button>
                  </Link>
                }
              />
            </Card>
          }
        >
          <ul className="flex flex-col gap-4">
            {(query.data?.records ?? []).map((record) => {
              const images = parseStringArray(record.imagesJson)
              const cover = images[0]
              const isVideo = cover ? isTimelineVideoUrl(cover) : false
              const author =
                record.authorId === user?.id
                  ? (user?.username ?? '我')
                  : (couple?.partner?.username ?? 'TA')
              return (
                <li key={record.id}>
                  <Link
                    to="/timeline"
                    className="flex items-center gap-4 rounded-card border border-subtle bg-surface p-4 shadow-card transition-colors hover:bg-softPink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-image bg-brand-light text-brand">
                      {cover ? (
                        isVideo ? (
                          <Icon name="play" size={20} />
                        ) : (
                          <img
                            src={resolveMediaUrl(cover)}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        )
                      ) : (
                        <Icon name="image" size={20} />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body font-semibold text-ink">
                        {record.content || '（无正文）'}
                      </span>
                      <span className="mt-1 block truncate text-caption text-secondary">
                        {moodLabel(record.mood)} · {formatShortDate(record.recordDate)} · {author}
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </AsyncBoundary>
      </div>
    </section>
  )
}

function NextMemorial({ coupleId }: { coupleId: string | null }) {
  const query = useNextMemorial(coupleId)
  const payload = query.data
  const daysUntil = payload?.daysUntil ?? 0
  const cycleProgress = Math.min(100, Math.max(0, ((365 - daysUntil) / 365) * 100))

  return (
    <Card padding="lg">
      <PageHeader title="下一个纪念日" />
      <div className="mt-4">
        <AsyncBoundary
          query={query}
          isEmpty={() => !payload?.memorial}
          loadingText="正在倒数…"
          empty={
            <EmptyState
              icon="memorial"
              title="还没有纪念日"
              description="建一个值得一起倒数的日子"
              action={
                <Link to="/memorial">
                  <Button variant="secondary">去创建</Button>
                </Link>
              }
            />
          }
        >
          <p className="flex items-baseline gap-2">
            <span className="text-body text-secondary">还有</span>
            <span className="font-numeral text-numeral font-semibold text-brand">{daysUntil}</span>
            <span className="text-body text-secondary">天</span>
          </p>
          <p className="mt-1 text-caption text-secondary">
            {payload?.memorial?.name} · {formatShortDate(payload?.nextOccurrenceDate)}
          </p>
          <div className="mt-3 h-1 w-full overflow-hidden rounded-chip bg-softPink">
            <div className="h-full rounded-chip bg-brand" style={{ width: `${cycleProgress}%` }} />
          </div>
          <Link
            to="/memorial"
            className="mt-4 inline-flex items-center gap-1 text-caption font-medium text-brand-deep hover:text-ink"
          >
            查看全部纪念日
            <Icon name="arrowRight" size={14} />
          </Link>
        </AsyncBoundary>
      </div>
    </Card>
  )
}

function WeeklyTasks({ coupleId }: { coupleId: string | null }) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const plansQuery = usePlans(coupleId)
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')

  const plans = useMemo(() => plansQuery.data ?? [], [plansQuery.data])
  const targetPlan = plans.find((plan) => plan.status !== 'completed') ?? plans[0]

  const weekly = useMemo(() => {
    return plans
      .flatMap((plan) =>
        getPlanTasks(plan)
          .filter((task) => isDueThisWeek(task.dueDate))
          .map((task) => ({ task, planId: plan.id })),
      )
      .sort((a, b) => Number(a.task.completed) - Number(b.task.completed))
      .slice(0, 3)
  }, [plans])

  const invalidatePlans = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.plan.list(coupleId ?? '') })

  const addMutation = useMutation({
    mutationFn: async (taskTitle: string) =>
      unwrap(await createPlanTask(targetPlan!.id, { title: taskTitle }), '添加失败'),
    onSuccess: () => {
      toast.success('已加进本周清单')
      setTitle('')
      setAdding(false)
      void invalidatePlans()
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : '添加失败'),
  })

  const toggleMutation = useMutation({
    mutationFn: async ({ planId, task }: { planId: string; task: PlanTask }) =>
      unwrap(
        await updatePlanTask(planId, task.id, {
          title: task.title,
          assigneeId: task.assigneeId ?? null,
          dueDate: task.dueDate ?? null,
          completed: !task.completed,
        }),
        '更新任务失败',
      ),
    onSuccess: () => void invalidatePlans(),
    onError: (error) => toast.error(error instanceof Error ? error.message : '更新任务失败'),
  })

  return (
    <Card padding="lg">
      <PageHeader title="本周一起做" />
      <div className="mt-3">
        {plansQuery.isPending ? (
          <p className="flex items-center gap-2 py-2 text-body text-secondary">
            <Spinner size={16} /> 加载计划…
          </p>
        ) : weekly.length === 0 ? (
          <p className="py-2 text-body text-secondary">这周还没有安排，挑一件小事一起做吧。</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {weekly.map(({ task, planId }) => (
              <li key={task.id}>
                <button
                  type="button"
                  onClick={() => toggleMutation.mutate({ planId, task })}
                  disabled={toggleMutation.isPending}
                  className="flex min-h-11 w-full items-center gap-3 rounded-input px-1 text-left text-body text-ink hover:bg-softPink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <span
                    aria-hidden="true"
                    className={
                      task.completed
                        ? 'flex h-5 w-5 shrink-0 items-center justify-center rounded-chip bg-success text-surface'
                        : 'flex h-5 w-5 shrink-0 items-center justify-center rounded-chip border border-muted'
                    }
                  >
                    {task.completed ? <Icon name="check" size={12} /> : null}
                  </span>
                  <span
                    className={
                      task.completed
                        ? 'min-w-0 flex-1 truncate text-muted line-through'
                        : 'min-w-0 flex-1 truncate'
                    }
                  >
                    {task.title}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {targetPlan ? (
          adding ? (
            <form
              className="mt-2 flex items-center gap-2"
              onSubmit={(event) => {
                event.preventDefault()
                if (!title.trim()) return
                addMutation.mutate(title.trim())
              }}
            >
              <Input
                autoFocus
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="想一起做的一件小事"
                aria-label="新的共同计划任务"
              />
              <Button type="submit" size="sm" loading={addMutation.isPending}>
                添加
              </Button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="mt-2 flex min-h-11 items-center gap-1 px-1 text-caption font-medium text-brand-deep hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <Icon name="plus" size={14} />
              添加一件小事
            </button>
          )
        ) : (
          <Link
            to="/plan"
            className="mt-2 inline-flex items-center gap-1 text-caption font-medium text-brand-deep hover:text-ink"
          >
            <Icon name="plus" size={14} /> 先去创建一个计划
          </Link>
        )}
      </div>
    </Card>
  )
}

/** 未绑定：邀请 TA（保留原流程：邀请 → 对方在消息中接受） */
function BindPanel() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const { data: pendingCount = 0 } = usePendingInviteCount()

  const form = useForm({
    initialValues: { phone: '' },
    rules: {
      phone: {
        required: '请输入对方的手机号',
        pattern: { value: /^1[3-9]\d{9}$/, message: '请输入 11 位手机号' },
      },
    },
    onSubmit: async (values) => {
      const resp = await inviteCouple(values.phone)
      if (resp.code !== 0) throw new Error(resp.message || '邀请失败')
      toast.success('邀请已发送，对方在「消息」里一键接受即可')
      await queryClient.invalidateQueries({ queryKey: queryKeys.inbox.pendingCount() })
    },
  })

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-card">
      <Card padding="lg" className="text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-card bg-brand-light text-brand">
          <Icon name="heart" size={28} />
        </span>
        <h2 className="mt-4 text-pageTitle text-ink">绑定情侣，解锁你们的小世界</h2>
        <p className="mx-auto mt-2 max-w-md text-body text-secondary">
          向 TA 发出邀请，对方在「消息」里一键接受即可开始记录时间轴、相册与共同计划。
        </p>

        <Form className="mx-auto mt-6 max-w-sm text-left" onSubmit={form.handleSubmit} noValidate>
          <Field
            label="对方的手机号"
            htmlFor="invite-phone"
            required
            error={form.errors.phone}
            hint="需为对方在 LoveSpace 注册使用的手机号"
          >
            <Input
              id="invite-phone"
              type="tel"
              inputMode="tel"
              maxLength={11}
              placeholder="11 位手机号"
              {...form.getInputProps('phone')}
              invalid={Boolean(form.errors.phone)}
            />
          </Field>
          <Button type="submit" block loading={form.isSubmitting}>
            发送邀请
          </Button>
        </Form>

        {pendingCount > 0 ? (
          <p className="mt-4 text-caption text-secondary">
            你有 <span className="font-medium text-brand-deep">{pendingCount}</span> 条待处理邀请，
            <Link to="/inbox" className="ls-link">
              去消息里看看
            </Link>
          </p>
        ) : null}
      </Card>

      <Card padding="lg">
        <PageHeader title="绑定后可以做什么" />
        <ul className="mt-4 grid grid-cols-2 gap-3">
          {[
            { icon: 'timeline' as IconName, text: '按天记录回忆与心情' },
            { icon: 'album' as IconName, text: '一起整理情侣相册' },
            { icon: 'plan' as IconName, text: '把想做的事列成计划' },
            { icon: 'memorial' as IconName, text: '重要日子一起倒数' },
          ].map((item) => (
            <li key={item.text} className="flex items-center gap-3 text-body text-secondary">
              <span className="flex h-9 w-9 items-center justify-center rounded-input bg-softPink text-brand-deep">
                <Icon name={item.icon} size={18} />
              </span>
              {item.text}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}

/** 恋爱开始日设置 + 解除绑定（低频危险操作，放在页尾） */
function SeparateSection() {
  const toast = useToast()
  const confirm = useConfirm()
  const queryClient = useQueryClient()
  const coupleQuery = useCoupleInfo()
  const couple = coupleQuery.data ?? null
  const [dateOpen, setDateOpen] = useState(false)

  const form = useForm({
    initialValues: { startDate: toInputDateValue(couple?.startDate) },
    rules: { startDate: { required: '请选择恋爱开始日' } },
    onSubmit: async (values) => {
      const resp = await updateCoupleStartDate(values.startDate)
      if (resp.code !== 0) throw new Error(resp.message || '更新失败')
      toast.success('恋爱开始日已更新')
      setDateOpen(false)
      await queryClient.invalidateQueries({ queryKey: queryKeys.couple.info() })
    },
  })

  const separate = useMutation({
    mutationFn: async () => {
      const resp = await separateCouple()
      if (resp.code !== 0) throw new Error(resp.message || '解除失败')
    },
    onSuccess: async () => {
      toast.success('已解除情侣关系')
      await queryClient.invalidateQueries({ queryKey: queryKeys.couple.info() })
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : '解除失败'),
  })

  const onSeparate = async () => {
    const ok = await confirm({
      title: '确定解除情侣关系？',
      content: '解除后时间轴等数据将按服务端处理，此操作不可撤销。',
      confirmText: '确定解除',
      danger: true,
    })
    if (ok) separate.mutate()
  }

  return (
    <div className="flex items-center justify-between rounded-card border border-dashed border-subtle bg-surface px-page py-4">
      <div className="text-caption text-muted">
        恋爱开始日：{couple?.startDate ? formatDate(couple.startDate) : '未设置'}
      </div>
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => setDateOpen(true)}>
          修改开始日
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted hover:text-error"
          onClick={() => void onSeparate()}
          loading={separate.isPending}
        >
          解除情侣关系
        </Button>
      </div>

      <Modal
        open={dateOpen}
        onClose={() => setDateOpen(false)}
        title="恋爱开始日"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDateOpen(false)}>
              取消
            </Button>
            <Button onClick={() => void form.handleSubmit()} loading={form.isSubmitting}>
              保存
            </Button>
          </>
        }
      >
        <Form onSubmit={form.handleSubmit} noValidate>
          <Field label="开始日期" htmlFor="start-date" required error={form.errors.startDate}>
            <DatePicker
              id="start-date"
              value={form.values.startDate}
              onChange={(value) => form.setValue('startDate', value)}
              max={toInputDateValue(new Date())}
              invalid={Boolean(form.errors.startDate)}
            />
          </Field>
          {form.submitError ? <p className="text-caption text-error">{form.submitError}</p> : null}
        </Form>
      </Modal>
    </div>
  )
}
