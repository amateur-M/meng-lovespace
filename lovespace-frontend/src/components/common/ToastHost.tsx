import { createPortal } from 'react-dom'
import type { ToastItem } from '../ui/Toast'
import { cx } from '../../lib/cx'
import { Icon } from './Icon'
import type { IconName } from '../../design/icons'

const toneClass = {
  success: 'bg-glow-peach text-success',
  error: 'bg-brand-light text-error',
  warning: 'bg-glow-peach text-warning',
  info: 'bg-softPink text-brand-deep',
}

const toneIcon: Record<string, IconName> = {
  success: 'check',
  error: 'close',
  warning: 'bell',
  info: 'message',
}

export function ToastHost({
  items,
  onDismiss,
}: {
  items: readonly ToastItem[]
  onDismiss: (id: number) => void
}) {
  if (typeof document === 'undefined') return null

  return createPortal(
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-8 top-8 z-[60] flex flex-col gap-4"
    >
      {items.map((item) => (
        <div
          key={item.id}
          role="status"
          className={cx(
            'pointer-events-auto flex min-h-11 items-center gap-3 rounded-input px-5 py-3 text-body shadow-card',
            toneClass[item.tone],
          )}
        >
          <Icon name={toneIcon[item.tone]} size={18} />
          <span>{item.message}</span>
          <button
            type="button"
            aria-label="关闭提示"
            onClick={() => onDismiss(item.id)}
            className="ml-2 flex min-h-11 min-w-11 items-center justify-center rounded-chip hover:opacity-70"
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      ))}
    </div>,
    document.body,
  )
}

export default ToastHost
