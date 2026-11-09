import { Icon } from '../../common/Icon'
import type { PlanTask } from '../../../services/plan'
import { formatShortDate } from '../../../lib/format'
import { cx } from '../../../lib/cx'

export type TaskItemProps = {
  task: PlanTask
  assigneeName: string | null
  toggling: boolean
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
}

/** 画板 07：圆形复选框 + 任务标题 + 负责人/截止日 */
export function TaskItem({
  task,
  assigneeName,
  toggling,
  onToggle,
  onEdit,
  onDelete,
}: TaskItemProps) {
  return (
    <div className="group flex min-h-11 items-center gap-3 rounded-input px-2 py-1 hover:bg-softPink">
      <button
        type="button"
        onClick={onToggle}
        disabled={toggling}
        aria-pressed={task.completed}
        aria-label={task.completed ? '标记为未完成' : '标记为完成'}
        className={cx(
          'flex h-5 w-5 shrink-0 items-center justify-center rounded-chip border transition-colors',
          task.completed
            ? 'border-success bg-success text-surface'
            : 'border-muted text-transparent',
        )}
      >
        <Icon name="check" size={12} />
      </button>

      <div className="min-w-0 flex-1">
        <p
          className={cx(
            'truncate text-body',
            task.completed ? 'text-muted line-through' : 'text-ink',
          )}
        >
          {task.title}
        </p>
        {task.dueDate || assigneeName ? (
          <p className="text-caption text-muted">
            {assigneeName ? `${assigneeName}` : ''}
            {assigneeName && task.dueDate ? ' · ' : ''}
            {task.dueDate ? `截止 ${formatShortDate(task.dueDate)}` : ''}
          </p>
        ) : null}
      </div>

      <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        <button
          type="button"
          onClick={onEdit}
          aria-label="编辑任务"
          className="flex min-h-11 min-w-11 items-center justify-center rounded-input text-muted hover:text-ink"
        >
          <Icon name="edit" size={16} />
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label="删除任务"
          className="flex min-h-11 min-w-11 items-center justify-center rounded-input text-muted hover:text-error"
        >
          <Icon name="trash" size={16} />
        </button>
      </div>
    </div>
  )
}

export default TaskItem
