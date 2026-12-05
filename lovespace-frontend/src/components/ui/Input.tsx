import { forwardRef } from 'react'
import type { InputHTMLAttributes, ReactNode } from 'react'
import { cx } from '../../lib/cx'

export type InputSize = 'sm' | 'md' | 'lg'

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'prefix'> & {
  size?: InputSize
  invalid?: boolean
  prefix?: ReactNode
  suffix?: ReactNode
}

const sizeClass: Record<InputSize, string> = {
  sm: 'min-h-11 px-3 text-caption',
  md: 'min-h-11 px-4 text-body',
  lg: 'min-h-12 px-5 text-cardTitle',
}

/** 16px 圆角输入框；受控与非受控均走原生 input 语义，44px 最小热区 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { size = 'md', invalid = false, prefix, suffix, className, disabled, id, ...props },
  ref,
) {
  return (
    <div
      className={cx(
        'flex w-full items-center overflow-hidden rounded-input border bg-surface transition-colors duration-200',
        'focus-within:ring-2',
        invalid
          ? 'border-error focus-within:border-error focus-within:ring-error'
          : 'border-subtle hover:border-brand focus-within:border-brand focus-within:ring-brand',
        disabled && 'opacity-60',
        className,
      )}
    >
      {prefix ? <span className="flex items-center pl-4 text-muted">{prefix}</span> : null}
      <input
        ref={ref}
        id={id}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        className={cx(
          'w-full bg-transparent outline-none placeholder:text-muted disabled:cursor-not-allowed',
          sizeClass[size],
        )}
        {...props}
      />
      {suffix ? <span className="flex items-center pr-4 text-muted">{suffix}</span> : null}
    </div>
  )
})

export default Input
