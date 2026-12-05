import { cx } from '../../lib/cx'
import { Input } from './Input'
import { Icon } from '../common/Icon'

export type DatePickerProps = {
  /** 原生控件值：YYYY-MM-DD 或 YYYY-MM-DDTHH:mm */
  value?: string
  onChange?: (value: string) => void
  /** true 使用 datetime-local，false 使用 date */
  withTime?: boolean
  min?: string
  max?: string
  disabled?: boolean
  invalid?: boolean
  id?: string
  className?: string
  'aria-label'?: string
}

/**
 * D6：原生 input[type=date] / datetime-local 的 Tailwind 包装。
 * 不实现自定义日历面板；浏览器自带本地化、键盘与可访问性。
 * 格式化工具见 lib/date.ts。
 */
export function DatePicker({
  value = '',
  onChange,
  withTime = false,
  min,
  max,
  disabled,
  invalid,
  id,
  className,
  'aria-label': ariaLabel,
}: DatePickerProps) {
  return (
    <Input
      id={id}
      type={withTime ? 'datetime-local' : 'date'}
      value={value}
      min={min}
      max={max}
      disabled={disabled}
      invalid={invalid}
      aria-label={ariaLabel}
      prefix={<Icon name={withTime ? 'clock' : 'calendar'} size={16} />}
      onChange={(event) => onChange?.(event.target.value)}
      className={cx('font-numeral', className)}
    />
  )
}

export default DatePicker
