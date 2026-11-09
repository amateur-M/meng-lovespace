import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from '../../lib/cx'

export type TypographyProps = HTMLAttributes<HTMLElement> & { children: ReactNode }

/** 00 规范字阶：display 32 / pageTitle 26-34 / cardTitle 18-26 / body 14-24 / caption 12-18 */
export function Display({ className, children, ...props }: TypographyProps) {
  return (
    <h1 className={cx('text-display text-ink', className)} {...props}>
      {children}
    </h1>
  )
}

export function PageTitle({ className, children, ...props }: TypographyProps) {
  return (
    <h2 className={cx('text-pageTitle text-ink', className)} {...props}>
      {children}
    </h2>
  )
}

export function CardTitle({ className, children, ...props }: TypographyProps) {
  return (
    <h3 className={cx('text-cardTitle text-ink', className)} {...props}>
      {children}
    </h3>
  )
}

export function Text({ className, children, ...props }: TypographyProps) {
  return (
    <p className={cx('text-body text-ink', className)} {...props}>
      {children}
    </p>
  )
}

export function Caption({ className, children, ...props }: TypographyProps) {
  return (
    <span className={cx('text-caption text-secondary', className)} {...props}>
      {children}
    </span>
  )
}

/** 44px 数字，Outfit 字族 */
export function Numeral({ className, children, ...props }: TypographyProps) {
  return (
    <span className={cx('font-numeral text-numeral text-brand', className)} {...props}>
      {children}
    </span>
  )
}
