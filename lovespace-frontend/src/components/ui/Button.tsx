import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cx } from '../../lib/cx'
import { Spinner } from './Spinner'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

export type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  block?: boolean
  icon?: ReactNode
  type?: 'button' | 'submit' | 'reset'
}

// 00 规范：50px 胶囊按钮、44px 最小热区；色值全部来自 tokens 映射的 Tailwind 类。
const variantClass: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-surface hover:bg-brand-deep active:bg-brand-deep',
  secondary: 'bg-brand-light text-brand-deep hover:bg-glow-pink',
  ghost: 'bg-transparent text-secondary hover:bg-softPink hover:text-ink',
  danger: 'bg-error text-surface hover:brightness-95',
}

const sizeClass: Record<ButtonSize, string> = {
  sm: 'min-h-11 px-4 text-caption',
  md: 'min-h-11 px-6 text-body',
  lg: 'min-h-12 px-8 text-cardTitle',
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  block = false,
  icon,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-button font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2',
        'disabled:opacity-50',
        variantClass[variant],
        sizeClass[size],
        block && 'w-full',
        className,
      )}
      {...props}
    >
      {loading ? <Spinner size={16} /> : icon}
      {children}
    </button>
  )
}

export default Button
