import { useState } from 'react'
import { cx } from '../../lib/cx'

export type SwitchProps = {
  checked?: boolean
  defaultChecked?: boolean
  onChange?: (checked: boolean) => void
  disabled?: boolean
  label?: string
  id?: string
  className?: string
}

/** 定时发送等二元开关（D6）；44px 热区、role=switch、aria-checked */
export function Switch({
  checked,
  defaultChecked = false,
  onChange,
  disabled = false,
  label = '开关',
  id,
  className,
}: SwitchProps) {
  const [internal, setInternal] = useState(defaultChecked)
  const controlled = checked !== undefined
  const current = controlled ? Boolean(checked) : internal

  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={current}
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        const next = !current
        if (!controlled) setInternal(next)
        onChange?.(next)
      }}
      className={cx(
        'inline-flex min-h-11 min-w-11 items-center rounded-chip px-1 transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
        disabled && 'opacity-50',
        current ? 'bg-brand-light' : 'bg-subtle',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cx(
          'h-5 w-5 rounded-chip transition-transform',
          current ? 'translate-x-4 bg-brand' : 'translate-x-0 bg-muted',
        )}
      />
    </button>
  )
}

export default Switch
