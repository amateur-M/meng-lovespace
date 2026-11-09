import { forwardRef } from 'react'
import type { InputHTMLAttributes } from 'react'
import { cx } from '../../lib/cx'
import { Input } from './Input'

export type InputNumberProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'value' | 'onChange' | 'size' | 'prefix'
> & {
  value?: number | string
  onChange?: (value: number | undefined) => void
  size?: 'sm' | 'md' | 'lg'
  invalid?: boolean
}

/** 数字输入：保持原生 input[type=number] 语义，向业务层回传 number | undefined */
export const InputNumber = forwardRef<HTMLInputElement, InputNumberProps>(function InputNumber(
  { value, onChange, min, max, step, className, ...props },
  ref,
) {
  return (
    <Input
      ref={ref}
      type="number"
      inputMode="decimal"
      value={value ?? ''}
      min={min}
      max={max}
      step={step}
      onChange={(event) => {
        const raw = event.target.value
        onChange?.(raw === '' ? undefined : Number(raw))
      }}
      className={cx('font-numeral', className)}
      {...props}
    />
  )
})

export default InputNumber
