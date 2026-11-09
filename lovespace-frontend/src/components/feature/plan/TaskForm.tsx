import { Modal } from '../../ui/Modal'
import { Button } from '../../ui/Button'
import { Field } from '../../ui/Field'
import { Form } from '../../ui/Form'
import { Input } from '../../ui/Input'
import { Select } from '../../ui/Select'
import { DatePicker } from '../../ui/DatePicker'
import { Switch } from '../../ui/Switch'
import { useToast } from '../../ui/Toast'
import { useForm } from '../../../hooks/useForm'
import { createPlanTask, updatePlanTask } from '../../../services/plan'
import type { PlanTask } from '../../../services/plan'
import { toInputDateValue } from '../../../lib/date'
import { unwrap } from '../../../lib/api'

export type TaskFormProps = {
  open: boolean
  planId: string
  task?: PlanTask | null
  meId: string
  meName: string
  partnerId?: string
  partnerName?: string
  onClose: () => void
  onSaved: () => void
}

/** 添加 / 编辑任务（D6：useForm + 原生 date + Switch） */
export function TaskForm({ open, ...rest }: TaskFormProps) {
  if (!open) return null
  return <TaskFormBody {...rest} />
}

function TaskFormBody({
  planId,
  task,
  meId,
  meName,
  partnerId,
  partnerName,
  onClose,
  onSaved,
}: Omit<TaskFormProps, 'open'>) {
  const toast = useToast()
  const isEdit = Boolean(task)

  const assigneeOptions = [
    { value: '', label: '未指定' },
    { value: meId, label: `${meName}（我）` },
    ...(partnerId ? [{ value: partnerId, label: partnerName ?? 'TA' }] : []),
  ]

  const form = useForm({
    initialValues: {
      title: task?.title ?? '',
      assigneeId: task?.assigneeId ?? '',
      dueDate: toInputDateValue(task?.dueDate),
      completed: task?.completed ?? false,
    },
    rules: {
      title: { required: '请输入任务内容', max: 80 },
    },
    onSubmit: async (values) => {
      if (isEdit && task) {
        unwrap(
          await updatePlanTask(planId, task.id, {
            title: values.title.trim(),
            assigneeId: values.assigneeId || null,
            dueDate: values.dueDate || null,
            completed: values.completed,
          }),
          '保存失败',
        )
        toast.success('任务已更新')
      } else {
        unwrap(
          await createPlanTask(planId, {
            title: values.title.trim(),
            assigneeId: values.assigneeId || null,
            dueDate: values.dueDate || null,
          }),
          '添加失败',
        )
        toast.success('已添加任务')
      }
      onSaved()
      onClose()
    },
  })

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? '编辑任务' : '添加任务'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            取消
          </Button>
          <Button onClick={() => void form.handleSubmit()} loading={form.isSubmitting}>
            {isEdit ? '保存' : '添加'}
          </Button>
        </>
      }
    >
      <Form onSubmit={form.handleSubmit} noValidate>
        <Field label="任务内容" htmlFor="task-title" required error={form.errors.title}>
          <Input
            id="task-title"
            autoFocus
            maxLength={80}
            placeholder="比如：订往返高铁票"
            {...form.getInputProps('title')}
            invalid={Boolean(form.errors.title)}
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="负责人" htmlFor="task-assignee">
            <Select
              id="task-assignee"
              options={assigneeOptions}
              value={form.values.assigneeId}
              onChange={(event) => form.setValue('assigneeId', event.target.value)}
            />
          </Field>
          <Field label="截止日期" htmlFor="task-due">
            <DatePicker
              id="task-due"
              value={form.values.dueDate}
              onChange={(value) => form.setValue('dueDate', value)}
            />
          </Field>
        </div>

        {isEdit ? (
          <div className="flex items-center justify-between rounded-input bg-softPink px-4 py-3">
            <span className="text-body text-ink">已完成</span>
            <Switch
              checked={form.values.completed}
              onChange={(checked) => form.setValue('completed', checked)}
              label="任务已完成"
            />
          </div>
        ) : null}

        {form.submitError ? (
          <p role="alert" className="text-caption text-error">
            {form.submitError}
          </p>
        ) : null}
      </Form>
    </Modal>
  )
}

export default TaskForm
