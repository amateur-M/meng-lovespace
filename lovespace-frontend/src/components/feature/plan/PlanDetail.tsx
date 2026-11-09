import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'
import { Tag } from '../../ui/Tag'
import { Progress } from '../../ui/Progress'
import { Icon } from '../../common/Icon'
import { useToast } from '../../ui/Toast'
import { useConfirm } from '../../common/ConfirmDialog'
import { TaskItem } from './TaskItem'
import { TaskForm } from './TaskForm'
import { ExpensePanel } from './ExpensePanel'
import { deletePlanTask, getPlanTasks, updatePlanTask } from '../../../services/plan'
import type { Plan, PlanTask } from '../../../services/plan'
import { unwrap } from '../../../lib/api'
import { formatDate, formatMoney } from '../../../lib/format'
import { computeTaskProgressPercent, displayPlanProgress } from '../../../utils/planProgress'
import { planStatusLabel, planStatusTone, planTypeLabel } from '../../../utils/planMeta'

export type PlanDetailProps = {
  plan: Plan
  meId: string
  meName: string
  partnerId?: string
  partnerName?: string
  onEditPlan: () => void
  onDeletePlan: () => void
  onChanged: () => void
}

/** 画板 07 右列：计划 hero + 预算/进度 + 任务清单 + 消费记录 */
export function PlanDetail({
  plan,
  meId,
  meName,
  partnerId,
  partnerName,
  onEditPlan,
  onDeletePlan,
  onChanged,
}: PlanDetailProps) {
  const toast = useToast()
  const confirm = useConfirm()
  const queryClient = useQueryClient()
  const [taskFormOpen, setTaskFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<PlanTask | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  const tasks = getPlanTasks(plan)
  const done = tasks.filter((task) => task.completed).length
  const progress = displayPlanProgress(plan)
  const fromTasks = computeTaskProgressPercent(tasks)
  const budgetTotal = Number(plan.budgetTotal ?? 0)
  const budgetSpent = Number(plan.budgetSpent ?? plan.expenseSummary?.total ?? 0)

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['plan'] })
    onChanged()
  }

  const toggle = useMutation({
    mutationFn: async (task: PlanTask) =>
      unwrap(
        await updatePlanTask(plan.id, task.id, {
          title: task.title,
          assigneeId: task.assigneeId ?? null,
          dueDate: task.dueDate ?? null,
          completed: !task.completed,
        }),
        '操作失败',
      ),
    onSuccess: () => void invalidate(),
    onError: (error) => toast.error(error instanceof Error ? error.message : '操作失败'),
    onSettled: () => setTogglingId(null),
  })

  const removeTask = useMutation({
    mutationFn: async (taskId: string) => unwrap(await deletePlanTask(plan.id, taskId), '删除失败'),
    onSuccess: () => void invalidate(),
    onError: (error) => toast.error(error instanceof Error ? error.message : '删除失败'),
  })

  const assigneeName = (assigneeId?: string | null) => {
    if (!assigneeId) return null
    if (assigneeId === meId) return `${meName}（我）`
    if (assigneeId === partnerId) return partnerName ?? 'TA'
    return null
  }

  return (
    <div className="flex flex-col gap-card">
      <Card padding="lg">
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Tag tone="brand" className="min-h-7 px-3">
                {planTypeLabel(plan.planType)}
              </Tag>
              <Tag tone={planStatusTone(plan.status)} className="min-h-7 px-3">
                {planStatusLabel(plan.status)}
              </Tag>
            </div>
            <h2 className="mt-3 text-pageTitle text-ink">{plan.title}</h2>
            <p className="mt-2 max-w-2xl text-body leading-relaxed text-secondary">
              {plan.description || '还没有描述'}
            </p>
            {plan.startDate || plan.endDate ? (
              <p className="mt-2 text-caption text-muted">
                {plan.startDate ? formatDate(plan.startDate) : '…'} —{' '}
                {plan.endDate ? formatDate(plan.endDate) : '…'}
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onEditPlan}>
              编辑计划
            </Button>
            <button
              type="button"
              onClick={onDeletePlan}
              aria-label="删除计划"
              className="flex min-h-11 min-w-11 items-center justify-center rounded-input text-muted hover:bg-softPink hover:text-error"
            >
              <Icon name="trash" size={16} />
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-4">
          <Stat label="总预算" value={budgetTotal > 0 ? formatMoney(budgetTotal) : '未设置'} />
          <Stat label="已关联消费" value={formatMoney(budgetSpent)} />
          <Stat label="任务进度" value={`${done} / ${tasks.length}`} />
        </div>

        <div className="mt-5">
          <Progress
            value={progress}
            label={fromTasks == null ? '服务端进度' : '按任务完成度'}
            showValue
          />
        </div>
      </Card>

      <Card padding="lg">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-cardTitle text-ink">任务清单</h3>
          <Button
            size="sm"
            icon={<Icon name="plus" size={14} />}
            onClick={() => {
              setEditingTask(null)
              setTaskFormOpen(true)
            }}
          >
            添加任务
          </Button>
        </div>

        <div className="mt-3">
          {tasks.length === 0 ? (
            <p className="py-2 text-body text-secondary">还没有任务，把大计划拆成小事吧</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {tasks.map((task) => (
                <li key={task.id}>
                  <TaskItem
                    task={task}
                    assigneeName={assigneeName(task.assigneeId)}
                    toggling={togglingId === task.id || toggle.isPending}
                    onToggle={() => {
                      setTogglingId(task.id)
                      toggle.mutate(task)
                    }}
                    onEdit={() => {
                      setEditingTask(task)
                      setTaskFormOpen(true)
                    }}
                    onDelete={async () => {
                      const ok = await confirm({
                        title: '删除这个任务？',
                        confirmText: '删除',
                        danger: true,
                      })
                      if (ok) removeTask.mutate(task.id)
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      <ExpensePanel planId={plan.id} budgetTotal={budgetTotal} onChanged={onChanged} />

      {taskFormOpen ? (
        <TaskForm
          open
          planId={plan.id}
          task={editingTask}
          meId={meId}
          meName={meName}
          partnerId={partnerId}
          partnerName={partnerName}
          onClose={() => {
            setTaskFormOpen(false)
            setEditingTask(null)
          }}
          onSaved={() => void invalidate()}
        />
      ) : null}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-input bg-softPink px-4 py-3">
      <p className="text-caption text-secondary">{label}</p>
      <p className="mt-1 text-cardTitle text-ink">{value}</p>
    </div>
  )
}

export default PlanDetail
