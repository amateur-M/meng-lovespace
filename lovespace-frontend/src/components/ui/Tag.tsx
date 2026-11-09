import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from '../../lib/cx'

export type TagTone = 'brand' | 'success' | 'warning' | 'error' | 'neutral' | 'peach' | 'sage'

export type TagProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: TagTone
  children: ReactNode
}

const toneClass: Record<TagTone, string> = {
  brand: 'bg-brand-light text-brand-deep',
  success: 'bg-glow-peach text-success',
  warning: 'bg-glow-peach text-warning',
  error: 'bg-brand-light text-error',
  neutral: 'bg-softPink text-secondary',
  peach: 'bg-glow-peach text-peach',
  sage: 'bg-softPink text-sage',
}

/** 50px 胶囊状态标签（00 规范「进行中」） */
export function Tag({ tone = 'brand', className, children, ...props }: TagProps) {
  return (
    <span
      className={cx(
        'inline-flex min-h-11 items-center rounded-chip px-4 text-caption font-medium',
        toneClass[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  )
}

export default Tag
