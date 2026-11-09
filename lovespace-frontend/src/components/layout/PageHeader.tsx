import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'

export type PageHeaderProps = {
  title: string
  description?: string
  actions?: ReactNode
  className?: string
}

/** 内容区小节标题（顶栏已有页面标题，这里用于卡片区/列表区标题与右侧操作） */
export function PageHeader({ title, description, actions, className }: PageHeaderProps) {
  return (
    <div className={cx('flex items-start justify-between gap-6', className)}>
      <div className="min-w-0">
        <h2 className="text-cardTitle font-semibold text-ink">{title}</h2>
        {description ? <p className="mt-1 text-caption text-secondary">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-3">{actions}</div> : null}
    </div>
  )
}

export default PageHeader
