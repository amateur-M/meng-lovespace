import type { HTMLAttributes } from 'react'
import { cx } from '../../lib/cx'

export type CardProps = HTMLAttributes<HTMLDivElement> & {
  padding?: 'none' | 'sm' | 'md' | 'lg'
  interactive?: boolean
}

const paddingClass = {
  none: '',
  sm: 'p-4',
  md: 'p-card',
  lg: 'p-section',
}

/** 24px 圆角卡片，唯一阴影来自 tokens */
export function Card({ padding = 'md', interactive = false, className, ...props }: CardProps) {
  return (
    <div
      className={cx(
        'rounded-card border border-subtle bg-surface shadow-card',
        paddingClass[padding],
        interactive &&
          'transition-shadow hover:shadow-lg focus-within:ring-2 focus-within:ring-brand',
        className,
      )}
      {...props}
    />
  )
}

export default Card
