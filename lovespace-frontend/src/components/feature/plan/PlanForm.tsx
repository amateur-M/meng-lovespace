import { Modal } from '../../ui/Modal'
import { Button } from '../../ui/Button'
import { Field } from '../../ui/Field'
import { Form } from '../../ui/Form'
import { Input } from '../../ui/Input'
import { InputNumber } from '../../ui/InputNumber'
import { Textarea } from '../../ui/Textarea'
import { Select } from '../../ui/Select'
import { DatePicker } from '../../ui/DatePicker'
import { useToast } from '../../ui/Toast'
import { useForm } from '../../../hooks/useForm'
import { createPlan, updatePlan } from '../../../services/plan'
import type { Plan } from '../../../services/plan'
import { PLAN_STATUS_OPTIONS, PLAN_TYPE_OPTIONS } from '../../../utils/planMeta'
import { toInputDateValue } from '../../../lib/date'
import { unwrap } from '../../../lib/api'

export type PlanFormProps = {
  open: boolean
  coupleId: string
  plan?: Plan | null
  onClose: () => void
  onSaved: () => void
}

/** 新建 / 编辑计划（D6：useForm + 原生 date） */
export function PlanForm({ open, coupleId, plan, onClose, onSaved }: PlanFormProps) {
  if (!open) return null
  return <PlanFormBody coupleId={coupleId} plan={plan} onClose={onClose} onSaved={onSaved} />
}

function PlanFormBody({ coupleId, plan, onClose, onSaved }: Omit<PlanFormProps, 'open'>) {
  const toast = useToast()
  const isEdit = Boolean(plan)

  const form = useForm({
    initialValues: {
      title: plan?.title ?? '',
      description: plan?.description ?? '',
      planType: plan?.planType ?? 'goal',
      status: plan?.status ?? 'active',
      priority: plan?.priority != null ? String(plan.priority) : '0',
      startDate: toInputDateValue(plan?.startDate),
      endDate: toInputDateValue(plan?.endDate),
      budgetTotal: plan?.budgetTotal != null ? String(plan.budgetTotal) : '',
    },
    rules: {
      title: { required: '请输入计划标题', max: 60 },
      endDate: {
        validate: (value, values) =>
          !value || !values.startDate || value >= values.startDate
            ? undefined
            : '结束日期不能早于开始日期',
      },
    },
    onSubmit: async (values) => {
      const payload = {
        title: values.title.trim(),
        description: values.description.trim() || null,
        planType: values.planType,
        status: values.status,
        priority: Number(values.priority || 0),
        startDate: values.startDate || null,
        endDate: values.endDate || null,
        budgetTotal: values.budgetTotal === '' ? null : Number(values.budgetTotal),
      }
      if (isEdit && plan) {
        unwrap(await updatePlan(plan.id, payload), '保存失败')
        toast.success('计划已更新')
      } else {
        unwrap(await createPlan({ coupleId, ...payload }), '创建失败')
        toast.success('计划已创建')
      }
      onSaved()
      onClose()
    },
  })

  return (
    <Modal
      open
      onClose={onClose}
      width={600}
      title={isEdit ? '编辑计划' : '新建共同计划'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            取消
          </Button>
          <Button onClick={() => void form.handleSubmit()} loading={form.isSubmitting}>
            {isEdit ? '保存修改' : '创建'}
          </Button>
        </>
      }
    >
      <Form onSubmit={form.handleSubmit} noValidate>
        <Field label="标题" htmlFor="plan-title" required error={form.errors.title}>
          <Input
            id="plan-title"
            maxLength={60}
            placeholder="比如：年底去看海"
            {...form.getInputProps('title')}
            invalid={Boolean(form.errors.title)}
          />
        </Field>

        <Field label="描述" htmlFor="plan-description">
          <Textarea
            id="plan-description"
            rows={3}
            maxLength={500}
            placeholder="想怎么一起完成它"
            value={form.values.description}
            onChange={(event) => form.setValue('description', event.target.value)}
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="类型" htmlFor="plan-type">
            <Select
              id="plan-type"
              options={PLAN_TYPE_OPTIONS.map((item) => ({ ...item }))}
              value={form.values.planType}
              onChange={(event) => form.setValue('planType', event.target.value)}
            />
          </Field>
          <Field label="状态" htmlFor="plan-status">
            <Select
              id="plan-status"
              options={PLAN_STATUS_OPTIONS.map((item) => ({ ...item }))}
              value={form.values.status}
              onChange={(event) => form.setValue('status', event.target.value)}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="开始日期" htmlFor="plan-start">
            <DatePicker
              id="plan-start"
              value={form.values.startDate}
              onChange={(value) => form.setValue('startDate', value)}
            />
          </Field>
          <Field label="结束日期" htmlFor="plan-end" error={form.errors.endDate}>
            <DatePicker
              id="plan-end"
              value={form.values.endDate}
              onChange={(value) => form.setValue('endDate', value)}
              invalid={Boolean(form.errors.endDate)}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="优先级" htmlFor="plan-priority" hint="0–3，数字越大越靠前">
            <InputNumber
              id="plan-priority"
              min={0}
              max={3}
              value={form.values.priority}
              onChange={(value) => form.setValue('priority', String(value ?? 0))}
            />
          </Field>
          <Field label="预算总额（元）" htmlFor="plan-budget">
            <InputNumber
              id="plan-budget"
              min={0}
              placeholder="选填"
              value={form.values.budgetTotal}
              onChange={(value) => form.setValue('budgetTotal', value == null ? '' : String(value))}
            />
          </Field>
        </div>

        {form.submitError ? (
          <p role="alert" className="text-caption text-error">
            {form.submitError}
          </p>
        ) : null}
      </Form>
    </Modal>
  )
}

export default PlanForm
