import { cx } from '../../lib/cx'

export type ProgressProps = {
  /** 0–100 */
  value: number
  label?: string
  showValue?: boolean
  tone?: 'brand' | 'success' | 'warning'
  className?: string
}

const toneClass = {
  brand: 'bg-brand',
  success: 'bg-success',
  warning: 'bg-warning',
}

export function Progress({
  value,
  label,
  showValue = false,
  tone = 'brand',
  className,
}: ProgressProps) {
  const clamped = Math.min(100, Math.max(0, value))
  return (
    <div className={cx('flex flex-col gap-2', className)}>
      {label || showValue ? (
        <div className="flex items-center justify-between text-caption text-secondary">
          <span>{label}</span>
          {showValue ? <span className="font-numeral">{clamped}%</span> : null}
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        className="h-2 w-full overflow-hidden rounded-chip bg-softPink"
      >
        <div
          className={cx('h-full rounded-chip transition-[width]', toneClass[tone])}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  )
}

export default Progress
