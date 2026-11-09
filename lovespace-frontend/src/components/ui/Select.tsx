import { forwardRef } from 'react'
import type { SelectHTMLAttributes } from 'react'
import { cx } from '../../lib/cx'

export type SelectOption = {
  label: string
  value: string | number
  disabled?: boolean
}

export type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> & {
  options: readonly SelectOption[]
  placeholder?: string
  invalid?: boolean
}

/** 原生 select + token 外观，不自建下拉浮层（D6：不引入日历/下拉库） */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { options, placeholder, invalid = false, className, disabled, value, ...props },
  ref,
) {
  return (
    <select
      ref={ref}
      value={value ?? ''}
      disabled={disabled}
      aria-invalid={invalid || undefined}
      className={cx(
        'min-h-11 w-full rounded-input border bg-surface px-4 text-body',
        'outline-none focus:ring-2 focus:ring-brand disabled:opacity-60',
        invalid ? 'border-error' : 'border-subtle',
        className,
      )}
      {...props}
    >
      {placeholder ? (
        <option value="" disabled>
          {placeholder}
        </option>
      ) : null}
      {options.map((option) => (
        <option key={String(option.value)} value={option.value} disabled={option.disabled}>
          {option.label}
        </option>
      ))}
    </select>
  )
})

export default Select
