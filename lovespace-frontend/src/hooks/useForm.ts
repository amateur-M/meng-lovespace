import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'

/** D6：自建表单校验，零第三方表单/校验库（约 140 行） */
export type FieldRule<V, T> = {
  required?: boolean | string
  pattern?: { value: RegExp; message: string }
  /** 数字按值比较，字符串/数组按长度比较 */
  min?: number
  max?: number
  validate?: (value: V, values: T) => string | undefined
}

export type FormRules<T> = { [K in keyof T]?: FieldRule<T[K], T> }
export type FormErrors<T> = Partial<Record<keyof T, string>>
export type FormTouched<T> = Partial<Record<keyof T, boolean>>

export type UseFormOptions<T extends object> = {
  initialValues: T
  rules?: FormRules<T>
  onSubmit?: (values: T) => void | Promise<void>
}

export type UseFormReturn<T extends object> = {
  values: T
  errors: FormErrors<T>
  touched: FormTouched<T>
  submitError: string | null
  isSubmitting: boolean
  setValue: <K extends keyof T>(name: K, value: T[K]) => void
  setValues: (patch: Partial<T>) => void
  setError: (name: keyof T, message?: string) => void
  validateField: <K extends keyof T>(name: K) => string | undefined
  validate: () => boolean
  handleBlur: (name: keyof T) => void
  handleSubmit: (event?: FormEvent<HTMLFormElement>) => Promise<void>
  reset: (patch?: Partial<T>) => void
  /** 原生 input / textarea / select 的便捷绑定 */
  getInputProps: <K extends keyof T>(
    name: K,
  ) => {
    value: string
    onChange: (
      event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
    ) => void
    onBlur: () => void
    'aria-invalid': boolean
  }
}

function isEmpty(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    value === '' ||
    (Array.isArray(value) && value.length === 0)
  )
}

export function useForm<T extends object>({
  initialValues,
  rules = {},
  onSubmit,
}: UseFormOptions<T>): UseFormReturn<T> {
  const [values, setValuesState] = useState<T>(initialValues)
  const [errors, setErrors] = useState<FormErrors<T>>({})
  const [touched, setTouched] = useState<FormTouched<T>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const validateField = <K extends keyof T>(name: K): string | undefined => {
    const rule = rules[name]
    const value = values[name]
    if (!rule) return undefined
    if (rule.required && isEmpty(value)) {
      return typeof rule.required === 'string' ? rule.required : '此项为必填'
    }
    if (isEmpty(value)) return undefined
    if (rule.pattern && !rule.pattern.value.test(String(value))) return rule.pattern.message
    if (rule.min !== undefined) {
      const size = typeof value === 'number' ? value : String(value).length
      if (size < rule.min) return `不能小于 ${rule.min}`
    }
    if (rule.max !== undefined) {
      const size = typeof value === 'number' ? value : String(value).length
      if (size > rule.max) return `不能大于 ${rule.max}`
    }
    return rule.validate?.(value, values)
  }

  const setError = (name: keyof T, message?: string) => {
    setErrors((prev) => ({ ...prev, [name]: message }))
  }

  const setValue = <K extends keyof T>(name: K, value: T[K]) => {
    setValuesState((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev))
    setSubmitError(null)
  }

  const setValues = (patch: Partial<T>) => {
    setValuesState((prev) => ({ ...prev, ...patch }))
    setSubmitError(null)
  }

  const handleBlur = (name: keyof T) => {
    const message = validateField(name)
    setTouched((prev) => ({ ...prev, [name]: true }))
    if (message !== undefined) setError(name, message)
    else setError(name, undefined)
  }

  const validate = (): boolean => {
    const next: FormErrors<T> = {}
    let valid = true
    for (const key of Object.keys(values) as Array<keyof T>) {
      const message = validateField(key)
      if (message) {
        next[key] = message
        valid = false
      }
    }
    setErrors(next)
    setTouched(Object.fromEntries(Object.keys(values).map((k) => [k, true])) as FormTouched<T>)
    return valid
  }

  const handleSubmit = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault()
    setSubmitError(null)
    if (!validate()) return
    if (!onSubmit) return
    setIsSubmitting(true)
    try {
      await onSubmit(values)
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : '提交失败，请重试')
    } finally {
      setIsSubmitting(false)
    }
  }

  const reset = (patch?: Partial<T>) => {
    setValuesState({ ...initialValues, ...patch })
    setErrors({})
    setTouched({})
    setSubmitError(null)
    setIsSubmitting(false)
  }

  const getInputProps = <K extends keyof T>(name: K) => ({
    value: String(values[name] ?? ''),
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setValue(name, event.target.value as T[K])
    },
    onBlur: () => handleBlur(name),
    'aria-invalid': Boolean(errors[name]),
  })

  return {
    values,
    errors,
    touched,
    submitError,
    isSubmitting,
    setValue,
    setValues,
    setError,
    validateField,
    validate,
    handleBlur,
    handleSubmit,
    reset,
    getInputProps,
  }
}

export default useForm
