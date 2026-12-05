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
        'group inline-flex min-h-11 min-w-11 items-center justify-center rounded-chip',
        'transition-transform active:scale-95 disabled:active:scale-100',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
        disabled && 'opacity-50',
        className,
      )}
    >
      {/* 胶囊轨道：开=品牌色，关=中性色；圆钮随开合平移并带回弹 */}
      <span
        aria-hidden="true"
        className={cx(
          'flex h-6 w-11 items-center rounded-full px-0.5 transition-colors duration-200',
          current ? 'bg-brand' : 'bg-subtle',
        )}
      >
        <span
          className={cx(
            'h-5 w-5 rounded-full bg-surface shadow-card transition-transform duration-200 ease-out',
            'group-active:scale-90',
            current ? 'translate-x-5' : 'translate-x-0',
          )}
        />
      </span>
    </button>
  )
}

export default Switch
