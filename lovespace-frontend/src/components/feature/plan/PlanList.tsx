import { useMemo, useState } from 'react'
import { Button } from '../../ui/Button'
import { Icon } from '../../common/Icon'
import { Tag } from '../../ui/Tag'
import { EmptyState } from '../../ui/EmptyState'
import type { Plan } from '../../../services/plan'
import { getPlanTasks } from '../../../services/plan'
import { displayPlanProgress } from '../../../utils/planProgress'
import { planStatusLabel, planStatusTone } from '../../../utils/planMeta'
import { formatShortDate } from '../../../lib/format'
import { cx } from '../../../lib/cx'

type Filter = 'all' | 'active' | 'done'

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'active', label: '进行中' },
  { key: 'done', label: '已完成' },
]

const isDone = (plan: Plan) => plan.status === 'completed'
const isActive = (plan: Plan) => !isDone(plan) && plan.status !== 'cancelled'

export type PlanListProps = {
  plans: Plan[]
  selectedId: string | null
  onSelect: (plan: Plan) => void
  onCreate: () => void
}

/** 画板 07 左列：全部 / 进行中 / 已完成 + 计划卡（选中态描边） */
export function PlanList({ plans, selectedId, onSelect, onCreate }: PlanListProps) {
  const [filter, setFilter] = useState<Filter>('all')

  const activeCount = plans.filter(isActive).length
  const visible = useMemo(() => {
    if (filter === 'active') return plans.filter(isActive)
    if (filter === 'done') return plans.filter(isDone)
    return plans
  }, [filter, plans])

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-cardTitle text-ink">共同计划 · {activeCount} 个进行中</h2>
        <p className="mt-1 text-caption text-muted">一起想去的地方，想完成的小事</p>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="计划筛选"
          className="flex gap-1 rounded-chip bg-softPink p-1"
        >
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={filter === item.key}
              onClick={() => setFilter(item.key)}
              className={cx(
                'min-h-11 rounded-chip px-3 text-caption transition-colors',
                filter === item.key
                  ? 'bg-surface font-medium text-brand-deep shadow-card'
                  : 'text-secondary hover:text-ink',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <Button size="sm" icon={<Icon name="plus" size={14} />} onClick={onCreate}>
          新建计划
        </Button>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon="makePlan"
          title={filter === 'all' ? '还没有共同计划' : '这个分类下暂无计划'}
          description="把想一起做的事写下来，一件件完成"
          action={<Button onClick={onCreate}>新建计划</Button>}
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {visible.map((plan) => {
            const tasks = getPlanTasks(plan)
            const done = tasks.filter((task) => task.completed).length
            const selected = plan.id === selectedId
            return (
              <li key={plan.id}>
                <button
                  type="button"
                  onClick={() => onSelect(plan)}
                  aria-current={selected ? 'true' : undefined}
                  className={cx(
                    'w-full rounded-card border p-4 text-left transition-colors',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                    selected
                      ? 'border-brand bg-surface shadow-card'
                      : 'border-subtle bg-surface hover:border-brand-light hover:bg-softPink',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="min-w-0 flex-1 truncate text-body font-semibold text-ink">
                      {plan.title}
                    </span>
                    <Tag tone={planStatusTone(plan.status)} className="min-h-7 shrink-0 px-2">
                      {planStatusLabel(plan.status)}
                    </Tag>
                  </div>
                  <p className="mt-2 text-caption text-secondary">
                    {plan.endDate ? `${formatShortDate(plan.endDate)} · ` : ''}
                    {tasks.length} 项任务 · {done} 项完成
                  </p>
                  <div className="mt-3 h-1 w-full overflow-hidden rounded-chip bg-softPink">
                    <div
                      className="h-full rounded-chip bg-brand"
                      style={{ width: `${displayPlanProgress(plan)}%` }}
                    />
                  </div>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default PlanList
