import { cx } from '../../lib/cx'

export type SpinnerProps = {
  /** 直径，默认 20px */
  size?: number
  className?: string
  label?: string
}

/** 加载态：颜色继承 currentColor，由父级 text-* 控制 */
export function Spinner({ size = 20, className, label = '加载中' }: SpinnerProps) {
  return (
    <span
      role="status"
      aria-label={label}
      className={cx(
        'inline-block animate-spin rounded-chip border-2 border-current border-t-transparent',
        className,
      )}
      style={{ width: size, height: size }}
    />
  )
}

export default Spinner
