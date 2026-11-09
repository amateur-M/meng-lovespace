import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'

export type FieldProps = {
  label?: string
  htmlFor?: string
  required?: boolean
  error?: string
  hint?: string
  children: ReactNode
  className?: string
}

/** 标签 + 控件 + 错误/提示；错误信息用 role=alert 供读屏播报 */
export function Field({
  label,
  htmlFor,
  required = false,
  error,
  hint,
  children,
  className,
}: FieldProps) {
  return (
    <div className={cx('flex flex-col gap-2', className)}>
      {label ? (
        <label htmlFor={htmlFor} className="text-body font-medium text-ink">
          {label}
          {required ? (
            <span className="ml-1 text-error" aria-hidden="true">
              *
            </span>
          ) : null}
          {required ? <span className="sr-only">（必填）</span> : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p role="alert" className="text-caption text-error">
          {error}
        </p>
      ) : hint ? (
        <p className="text-caption text-muted">{hint}</p>
      ) : null}
    </div>
  )
}

export default Field
