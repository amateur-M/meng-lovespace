import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'

export type BadgeProps = {
  count?: number
  dot?: boolean
  max?: number
  children?: ReactNode
  className?: string
}

export function Badge({ count, dot = false, max = 99, children, className }: BadgeProps) {
  const showCount = typeof count === 'number' && count > 0
  const label = showCount ? (count > max ? `${max}+` : String(count)) : ''

  return (
    <span className={cx('relative inline-flex', className)}>
      {children}
      {dot || showCount ? (
        <span
          role="status"
          aria-label={showCount ? `${count} 条未读` : '有新内容'}
          className={cx(
            'absolute -right-1 -top-1 flex items-center justify-center rounded-chip bg-error text-surface',
            showCount ? 'min-w-5 px-1 text-caption' : 'h-2 w-2',
          )}
        >
          {showCount ? label : null}
        </span>
      ) : null}
    </span>
  )
}

export default Badge
