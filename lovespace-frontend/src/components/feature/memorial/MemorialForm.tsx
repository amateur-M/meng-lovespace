import { Modal } from '../../ui/Modal'
import { Button } from '../../ui/Button'
import { Field } from '../../ui/Field'
import { Form } from '../../ui/Form'
import { Input } from '../../ui/Input'
import { Textarea } from '../../ui/Textarea'
import { DatePicker } from '../../ui/DatePicker'
import { useToast } from '../../ui/Toast'
import { useForm } from '../../../hooks/useForm'
import { createMemorial, updateMemorial } from '../../../services/memorial'
import type { MemorialDay } from '../../../services/memorial'
import { toInputDateValue } from '../../../lib/date'
import { unwrap } from '../../../lib/api'

export type MemorialFormProps = {
  open: boolean
  coupleId: string
  memorial?: MemorialDay | null
  onClose: () => void
  onSaved: () => void
}

/** 创建 / 编辑纪念日（D6：useForm + 原生 date） */
export function MemorialForm({ open, ...rest }: MemorialFormProps) {
  if (!open) return null
  return <MemorialFormBody {...rest} />
}

function MemorialFormBody({
  coupleId,
  memorial,
  onClose,
  onSaved,
}: Omit<MemorialFormProps, 'open'>) {
  const toast = useToast()
  const isEdit = Boolean(memorial)

  const form = useForm({
    initialValues: {
      name: memorial?.name ?? '',
      description: memorial?.description ?? '',
      memorialDate: toInputDateValue(memorial?.memorialDate ?? new Date()),
    },
    rules: {
      name: { required: '请输入纪念日名称', max: 40 },
      memorialDate: { required: '请选择日期' },
    },
    onSubmit: async (values) => {
      const payload = {
        name: values.name.trim(),
        description: values.description.trim() || null,
        memorialDate: values.memorialDate,
      }
      if (isEdit && memorial) {
        unwrap(await updateMemorial(memorial.id, payload), '更新失败')
        toast.success('纪念日已更新')
      } else {
        unwrap(await createMemorial({ coupleId, ...payload }), '创建失败')
        toast.success('纪念日已创建')
      }
      onSaved()
      onClose()
    },
  })

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? '编辑纪念日' : '创建纪念日'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            取消
          </Button>
          <Button onClick={() => void form.handleSubmit()} loading={form.isSubmitting}>
            {isEdit ? '保存' : '创建'}
          </Button>
        </>
      }
    >
      <Form onSubmit={form.handleSubmit} noValidate>
        <Field label="名称" htmlFor="memorial-name" required error={form.errors.name}>
          <Input
            id="memorial-name"
            autoFocus
            maxLength={40}
            placeholder="比如：相恋 500 天"
            {...form.getInputProps('name')}
            invalid={Boolean(form.errors.name)}
          />
        </Field>
        <Field
          label="日期"
          htmlFor="memorial-date"
          required
          error={form.errors.memorialDate}
          hint="每年这一天都会提醒你们"
        >
          <DatePicker
            id="memorial-date"
            value={form.values.memorialDate}
            onChange={(value) => form.setValue('memorialDate', value)}
            invalid={Boolean(form.errors.memorialDate)}
          />
        </Field>
        <Field label="备注" htmlFor="memorial-description">
          <Textarea
            id="memorial-description"
            rows={3}
            maxLength={200}
            placeholder="打算怎么过"
            value={form.values.description}
            onChange={(event) => form.setValue('description', event.target.value)}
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

export default MemorialForm
