import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from '../../lib/cx'

export type SpaceProps = HTMLAttributes<HTMLDivElement> & {
  direction?: 'horizontal' | 'vertical'
  /** 8 / 16 / 24 / 32 / 48，来自 tokens */
  gap?: 2 | 4 | 6 | 8 | 12 | 'card' | 'section' | 'page'
  align?: 'start' | 'center' | 'end' | 'baseline'
  wrap?: boolean
  children: ReactNode
}

const gapClass = {
  2: 'gap-2',
  4: 'gap-4',
  6: 'gap-6',
  8: 'gap-8',
  12: 'gap-12',
  card: 'gap-card',
  section: 'gap-section',
  page: 'gap-page',
}

const alignClass = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  baseline: 'items-baseline',
}

export function Space({
  direction = 'horizontal',
  gap = 4,
  align = 'center',
  wrap = false,
  className,
  children,
  ...props
}: SpaceProps) {
  return (
    <div
      className={cx(
        'flex',
        direction === 'vertical' ? 'flex-col' : 'flex-row',
        gapClass[gap],
        alignClass[align],
        wrap && 'flex-wrap',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export default Space
