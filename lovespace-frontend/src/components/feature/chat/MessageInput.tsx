import { useState } from 'react'
import { Button } from '../../ui/Button'
import { Textarea } from '../../ui/Textarea'
import { Switch } from '../../ui/Switch'
import { DatePicker } from '../../ui/DatePicker'
import { Icon } from '../../common/Icon'
import { useToast } from '../../ui/Toast'
import { toApiDateTime, toInputDateValue } from '../../../lib/date'

export type SendPayload = { content: string; scheduledTime: string | null }

export type MessageInputProps = {
  sending: boolean
  onSend: (payload: SendPayload) => void
}

/** 画板 06：胶囊输入 + 圆形发送；定时发送用 Switch + 原生 datetime-local（D6） */
export function MessageInput({ sending, onSend }: MessageInputProps) {
  const toast = useToast()
  const [text, setText] = useState('')
  const [scheduled, setScheduled] = useState(false)
  const [scheduledAt, setScheduledAt] = useState('')

  const canSubmit = text.trim().length > 0 && !sending && (!scheduled || Boolean(scheduledAt))

  const submit = () => {
    if (!canSubmit) {
      if (scheduled && !scheduledAt) toast.warning('请选择定时发送时间')
      return
    }
    onSend({
      content: text.trim(),
      scheduledTime: scheduled ? toApiDateTime(scheduledAt, true) : null,
    })
    setText('')
    setScheduled(false)
    setScheduledAt('')
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Switch checked={scheduled} onChange={setScheduled} label="定时发送" />
        <span className="text-caption text-secondary">定时发送</span>
        {scheduled ? (
          <DatePicker
            withTime
            value={scheduledAt}
            onChange={setScheduledAt}
            min={toInputDateValue(new Date(), true)}
            aria-label="定时发送时间"
            className="max-w-xs"
          />
        ) : null}
      </div>

      <div className="flex items-end gap-3 rounded-card border border-subtle bg-surface p-2">
        <Textarea
          rows={2}
          maxLength={5000}
          value={text}
          placeholder="说点什么吧…"
          aria-label="消息内容"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              submit()
            }
          }}
          className="min-h-11 resize-none border-0 bg-transparent px-3 py-2 focus:ring-0"
        />
        <Button
          onClick={submit}
          disabled={!canSubmit}
          loading={sending}
          aria-label="发送消息"
          className="h-11 w-11 shrink-0 rounded-chip px-0"
        >
          {sending ? null : <Icon name="send" size={18} />}
        </Button>
      </div>
    </div>
  )
}

export default MessageInput
