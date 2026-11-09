import { useState } from 'react'
import type { FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Modal } from '../../ui/Modal'
import { Button } from '../../ui/Button'
import { Field } from '../../ui/Field'
import { Form } from '../../ui/Form'
import { Input } from '../../ui/Input'
import { Textarea } from '../../ui/Textarea'
import { Select } from '../../ui/Select'
import { DatePicker } from '../../ui/DatePicker'
import { MediaUploader } from '../../common/MediaUploader'
import { useToast } from '../../ui/Toast'
import { useForm } from '../../../hooks/useForm'
import { queryKeys } from '../../../lib/queryKeys'
import { unwrap } from '../../../lib/api'
import { MOOD_OPTIONS } from '../../../utils/mood'
import { parseLocation, parseStringArray } from '../../../utils/timelineFields'
import {
  VISIBILITY_COUPLE,
  VISIBILITY_SELF,
  createTimelineRecord,
  updateTimelineRecord,
} from '../../../services/timeline'
import type { LoveRecord } from '../../../services/timeline'
import {
  MEDIA_CHUNK_THRESHOLD_BYTES,
  uploadTimelineMediaAuto,
} from '../../../services/mediaChunkUpload'
import { validateTimelineUploadFile } from '../../../utils/timelineMedia'
import { toInputDateValue } from '../../../lib/date'
import { cx } from '../../../lib/cx'

export type TimelineFormProps = {
  coupleId: string
  open: boolean
  editingRecord?: LoveRecord | null
  onClose: () => void
  onSuccess?: () => void
}

/** 新建 / 编辑回忆（D6：useForm + 原生 date；上传统一走 MediaUploader） */
export function TimelineForm({ open, ...rest }: TimelineFormProps) {
  if (!open) return null
  return <TimelineFormBody {...rest} />
}

function TimelineFormBody({
  coupleId,
  editingRecord,
  onClose,
  onSuccess,
}: Omit<TimelineFormProps, 'open'>) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const isEdit = Boolean(editingRecord)

  const [media, setMedia] = useState<string[]>(() => parseStringArray(editingRecord?.imagesJson))
  const location = parseLocation(editingRecord?.locationJson ?? null)

  const form = useForm({
    initialValues: {
      recordDate: toInputDateValue(editingRecord?.recordDate ?? new Date()),
      content: editingRecord?.content ?? '',
      mood: editingRecord?.mood ?? 'happy',
      visibility: editingRecord?.visibility ?? VISIBILITY_COUPLE,
      locationName: location?.name ?? '',
      tags: parseStringArray(editingRecord?.tagsJson).join('、'),
    },
    rules: {
      recordDate: { required: '请选择日期' },
      content: { required: '写点什么再保存吧', max: 2000 },
    },
    onSubmit: async (values) => {
      const tags = values.tags
        .split(/[、,，\s]+/)
        .map((tag) => tag.trim())
        .filter(Boolean)
      const locationJson = values.locationName.trim()
        ? JSON.stringify({ name: values.locationName.trim() })
        : null
      const payload = {
        recordDate: values.recordDate,
        content: values.content.trim(),
        mood: values.mood,
        visibility: values.visibility,
        locationJson,
        tagsJson: tags.length ? JSON.stringify(tags) : null,
        imagesJson: media.length ? JSON.stringify(media) : null,
      }

      if (isEdit && editingRecord) {
        unwrap(await updateTimelineRecord(editingRecord.id, payload), '更新失败')
        toast.success('回忆已更新')
      } else {
        unwrap(await createTimelineRecord({ coupleId, ...payload }), '保存失败')
        toast.success('回忆已保存')
      }
      await queryClient.invalidateQueries({ queryKey: queryKeys.timeline.all(coupleId) })
      onSuccess?.()
      onClose()
    },
  })

  const submit = (event?: FormEvent<HTMLFormElement>) => {
    void form.handleSubmit(event)
  }

  return (
    <Modal
      open
      onClose={onClose}
      width={640}
      title={isEdit ? '编辑这篇回忆' : '写下今天'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            取消
          </Button>
          <Button onClick={() => submit()} loading={form.isSubmitting}>
            {isEdit ? '保存修改' : '保存'}
          </Button>
        </>
      }
    >
      <Form onSubmit={submit} noValidate>
        <div className="grid grid-cols-2 gap-4">
          <Field label="记录日期" htmlFor="record-date" required error={form.errors.recordDate}>
            <DatePicker
              id="record-date"
              value={form.values.recordDate}
              onChange={(value) => form.setValue('recordDate', value)}
              max={toInputDateValue(new Date())}
              invalid={Boolean(form.errors.recordDate)}
            />
          </Field>
          <Field label="心情" htmlFor="record-mood">
            <Select
              id="record-mood"
              options={MOOD_OPTIONS.map((option) => ({ ...option }))}
              value={form.values.mood}
              onChange={(event) => form.setValue('mood', event.target.value)}
            />
          </Field>
        </div>

        <Field
          label="写点什么"
          htmlFor="record-content"
          required
          error={form.errors.content}
          hint={`${form.values.content.length} / 2000`}
        >
          <Textarea
            id="record-content"
            rows={5}
            maxLength={2000}
            placeholder="今天想记下的事…"
            value={form.values.content}
            onChange={(event) => form.setValue('content', event.target.value)}
            onBlur={() => form.handleBlur('content')}
            invalid={Boolean(form.errors.content)}
          />
        </Field>

        <Field label="谁可见">
          <div className="flex gap-2">
            {[
              { value: VISIBILITY_COUPLE, label: '双方可见' },
              { value: VISIBILITY_SELF, label: '仅自己可见' },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => form.setValue('visibility', option.value)}
                aria-pressed={form.values.visibility === option.value}
                className={cx(
                  'min-h-11 rounded-input border px-4 text-body transition-colors',
                  form.values.visibility === option.value
                    ? 'border-brand bg-brand-light text-brand-deep'
                    : 'border-subtle bg-surface text-secondary hover:bg-softPink',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="地点（可选）" htmlFor="record-location">
            <Input
              id="record-location"
              placeholder="如：江滩公园"
              value={form.values.locationName}
              onChange={(event) => form.setValue('locationName', event.target.value)}
            />
          </Field>
          <Field label="标签（可选）" htmlFor="record-tags" hint="用顿号或逗号分隔">
            <Input
              id="record-tags"
              placeholder="约会、旅行"
              value={form.values.tags}
              onChange={(event) => form.setValue('tags', event.target.value)}
            />
          </Field>
        </div>

        <Field label="照片 / 视频（可选）">
          <MediaUploader
            value={media}
            onChange={setMedia}
            maxCount={9}
            upload={(file, options) =>
              uploadTimelineMediaAuto(file, MEDIA_CHUNK_THRESHOLD_BYTES, options)
            }
            validate={validateTimelineUploadFile}
            hint="图片单张 ≤20MB，视频 ≤100MB；大于 4MB 自动分片上传"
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

export default TimelineForm
