import { forwardRef } from 'react'
import type { TextareaHTMLAttributes } from 'react'
import { cx } from '../../lib/cx'

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  invalid?: boolean
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { invalid = false, className, disabled, rows = 4, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      disabled={disabled}
      aria-invalid={invalid || undefined}
      className={cx(
        'w-full min-h-11 resize-y rounded-input border bg-surface px-4 py-3 text-body',
        'outline-none placeholder:text-muted focus:ring-2 focus:ring-brand disabled:opacity-60',
        invalid ? 'border-error' : 'border-subtle',
        className,
      )}
      {...props}
    />
  )
})

export default Textarea
