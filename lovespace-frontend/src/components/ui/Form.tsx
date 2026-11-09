import type { FormHTMLAttributes } from 'react'
import { cx } from '../../lib/cx'

export type FormProps = FormHTMLAttributes<HTMLFormElement>

/** 自建表单容器；提交统一由 useForm().handleSubmit 接管（D6） */
export function Form({ className, children, ...props }: FormProps) {
  return (
    <form className={cx('flex flex-col gap-4', className)} noValidate {...props}>
      {children}
    </form>
  )
}

export default Form
