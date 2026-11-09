import { useState } from 'react'
import { Button } from '../../ui/Button'
import { Textarea } from '../../ui/Textarea'
import { Icon } from '../../common/Icon'

export type ComposerProps = {
  streaming: boolean
  disabled?: boolean
  onSend: (text: string) => void
  onStop: () => void
}

/** 画板 09 底部输入区：Enter 发送、Shift+Enter 换行，流式时切换为停止 */
export function Composer({ streaming, disabled = false, onSend, onStop }: ComposerProps) {
  const [text, setText] = useState('')

  const submit = () => {
    const value = text.trim()
    if (!value || streaming || disabled) return
    onSend(value)
    setText('')
  }

  return (
    <div className="flex items-end gap-3 rounded-card border border-subtle bg-surface p-2">
      <Textarea
        rows={2}
        maxLength={1000}
        value={text}
        placeholder="问点什么吧，比如「我们最近一次吵架是因为什么」…"
        aria-label="提问内容"
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault()
            submit()
          }
        }}
        className="min-h-11 resize-none border-0 bg-transparent px-3 py-2 focus:ring-0"
      />
      {streaming ? (
        <Button variant="secondary" onClick={onStop} className="shrink-0">
          停止
        </Button>
      ) : (
        <Button
          onClick={submit}
          disabled={!text.trim() || disabled}
          aria-label="发送提问"
          className="h-11 shrink-0 rounded-chip px-5"
        >
          <Icon name="send" size={16} />
          发送
        </Button>
      )}
    </div>
  )
}

export default Composer
