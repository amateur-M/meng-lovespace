import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Card } from '../../ui/Card'
import { Button } from '../../ui/Button'
import { Modal } from '../../ui/Modal'
import { Field } from '../../ui/Field'
import { Form } from '../../ui/Form'
import { Input } from '../../ui/Input'
import { InputNumber } from '../../ui/InputNumber'
import { Select } from '../../ui/Select'
import { DatePicker } from '../../ui/DatePicker'
import { Spinner } from '../../ui/Spinner'
import { Icon } from '../../common/Icon'
import { useToast } from '../../ui/Toast'
import { useConfirm } from '../../common/ConfirmDialog'
import { usePlanExpenses } from '../../../hooks/usePlanExpenses'
import { useForm } from '../../../hooks/useForm'
import {
  PLAN_EXPENSE_TYPE_OPTIONS,
  createPlanExpense,
  deletePlanExpense,
  expenseTypeLabel,
  updatePlanExpense,
} from '../../../services/plan'
import type { PlanExpense } from '../../../services/plan'
import { queryKeys } from '../../../lib/queryKeys'
import { unwrap } from '../../../lib/api'
import { formatMoney, formatShortDate } from '../../../lib/format'
import { toInputDateValue } from '../../../lib/date'

export type ExpensePanelProps = {
  planId: string
  budgetTotal: number
  onChanged: () => void
}

/** 画板 07「关联消费记录」：列表 + 新增/编辑/删除 */
export function ExpensePanel({ planId, budgetTotal, onChanged }: ExpensePanelProps) {
  const toast = useToast()
  const confirm = useConfirm()
  const queryClient = useQueryClient()
  const expensesQuery = usePlanExpenses(planId)
  const expenses = expensesQuery.data ?? []
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<PlanExpense | null>(null)

  const spent = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0)

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.plan.expenses(planId) }),
      queryClient.invalidateQueries({ queryKey: ['plan'] }),
    ])
    onChanged()
  }

  const remove = useMutation({
    mutationFn: async (id: string) => unwrap(await deletePlanExpense(planId, id), '删除失败'),
    onSuccess: async () => {
      toast.success('已删除消费记录')
      await invalidate()
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : '删除失败'),
  })

  return (
    <Card padding="lg">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-cardTitle text-ink">关联消费记录</h3>
          <p className="mt-1 text-caption text-secondary">
            已记录 {formatMoney(spent)}
            {budgetTotal > 0 ? ` / 预算 ${formatMoney(budgetTotal)}` : ''}
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          icon={<Icon name="plus" size={14} />}
          onClick={() => {
            setEditing(null)
            setFormOpen(true)
          }}
        >
          记一笔
        </Button>
      </div>

      <div className="mt-4">
        {expensesQuery.isPending ? (
          <p className="flex items-center gap-2 py-2 text-caption text-secondary">
            <Spinner size={14} /> 加载消费记录…
          </p>
        ) : expenses.length === 0 ? (
          <p className="py-2 text-body text-secondary">还没有消费记录</p>
        ) : (
          <ul className="flex flex-col">
            {expenses.map((expense) => (
              <li
                key={expense.id}
                className="group flex items-center gap-3 border-b border-subtle py-3 last:border-0"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-input bg-softPink text-brand-deep">
                  <Icon name="copy" size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-body text-ink">
                    {expense.note || expenseTypeLabel(expense.expenseType)}
                  </p>
                  <p className="text-caption text-muted">
                    {expense.spentDate ? `${formatShortDate(expense.spentDate)} · ` : ''}
                    {expenseTypeLabel(expense.expenseType)}
                  </p>
                </div>
                <span className="font-numeral text-body font-medium text-ink">
                  {formatMoney(expense.amount)}
                </span>
                <div className="flex opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(expense)
                      setFormOpen(true)
                    }}
                    aria-label="编辑消费记录"
                    className="flex min-h-11 min-w-11 items-center justify-center rounded-input text-muted hover:text-ink"
                  >
                    <Icon name="edit" size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await confirm({
                        title: '删除这条消费记录？',
                        confirmText: '删除',
                        danger: true,
                      })
                      if (ok) remove.mutate(expense.id)
                    }}
                    aria-label="删除消费记录"
                    className="flex min-h-11 min-w-11 items-center justify-center rounded-input text-muted hover:text-error"
                  >
                    <Icon name="trash" size={15} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {formOpen ? (
        <ExpenseFormModal
          planId={planId}
          expense={editing}
          onClose={() => {
            setFormOpen(false)
            setEditing(null)
          }}
          onSaved={() => void invalidate()}
        />
      ) : null}
    </Card>
  )
}

function ExpenseFormModal({
  planId,
  expense,
  onClose,
  onSaved,
}: {
  planId: string
  expense: PlanExpense | null
  onClose: () => void
  onSaved: () => void
}) {
  const toast = useToast()
  const isEdit = Boolean(expense)

  const form = useForm({
    initialValues: {
      expenseType: expense?.expenseType ?? 'dining',
      amount: expense?.amount != null ? String(expense.amount) : '',
      spentDate: toInputDateValue(expense?.spentDate ?? new Date()),
      note: expense?.note ?? '',
    },
    rules: {
      amount: {
        required: '请输入金额',
        validate: (value) => (Number(value) > 0 ? undefined : '金额需大于 0'),
      },
    },
    onSubmit: async (values) => {
      const payload = {
        expenseType: values.expenseType,
        amount: Number(values.amount),
        spentDate: values.spentDate || null,
        note: values.note.trim() || null,
      }
      if (isEdit && expense) {
        unwrap(await updatePlanExpense(planId, expense.id, payload), '保存失败')
        toast.success('消费记录已更新')
      } else {
        unwrap(await createPlanExpense(planId, payload), '保存失败')
        toast.success('已记录消费')
      }
      onSaved()
      onClose()
    },
  })

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? '编辑消费记录' : '记一笔消费'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            取消
          </Button>
          <Button onClick={() => void form.handleSubmit()} loading={form.isSubmitting}>
            保存
          </Button>
        </>
      }
    >
      <Form onSubmit={form.handleSubmit} noValidate>
        <div className="grid grid-cols-2 gap-4">
          <Field label="类型" htmlFor="expense-type">
            <Select
              id="expense-type"
              options={PLAN_EXPENSE_TYPE_OPTIONS.map((item) => ({ ...item }))}
              value={form.values.expenseType}
              onChange={(event) => form.setValue('expenseType', event.target.value)}
            />
          </Field>
          <Field label="金额（元）" htmlFor="expense-amount" required error={form.errors.amount}>
            <InputNumber
              id="expense-amount"
              min={0}
              step={1}
              placeholder="0"
              value={form.values.amount}
              onChange={(value) => form.setValue('amount', value == null ? '' : String(value))}
              invalid={Boolean(form.errors.amount)}
            />
          </Field>
        </div>
        <Field label="日期" htmlFor="expense-date">
          <DatePicker
            id="expense-date"
            value={form.values.spentDate}
            onChange={(value) => form.setValue('spentDate', value)}
          />
        </Field>
        <Field label="备注" htmlFor="expense-note">
          <Input
            id="expense-note"
            maxLength={60}
            placeholder="比如：往返高铁票"
            {...form.getInputProps('note')}
          />
        </Field>
        {form.submitError ? (
          <p role="alert" className="text-caption text-error">
            {form.submitError}
          </p>
        ) : null}
      </Form>
    </Modal>
  )
}

export default ExpensePanel
