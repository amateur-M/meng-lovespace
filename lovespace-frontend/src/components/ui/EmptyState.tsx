import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import { Icon } from '../common/Icon'
import type { IconName } from '../../design/icons'

export type EmptyStateProps = {
  icon?: IconName
  title?: string
  description?: string
  action?: ReactNode
  className?: string
}

export function EmptyState({
  icon = 'image',
  title = '这里还空空的',
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cx(
        'flex flex-col items-center justify-center gap-4 py-section text-center',
        className,
      )}
    >
      <span className="flex h-16 w-16 items-center justify-center rounded-chip bg-softPink text-brand">
        <Icon name={icon} size={32} />
      </span>
      <p className="text-cardTitle text-ink">{title}</p>
      {description ? <p className="text-body text-secondary">{description}</p> : null}
      {action}
    </div>
  )
}

export default EmptyState
