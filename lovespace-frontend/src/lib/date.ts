import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'

/** dayjs 负责格式化与解析（D6），业务层不直接拼日期字符串 */
export function toInputDateValue(
  value: string | number | Date | Dayjs | null | undefined,
  withTime = false,
): string {
  if (value === null || value === undefined || value === '') return ''
  const date = dayjs(value)
  return date.isValid() ? date.format(withTime ? 'YYYY-MM-DDTHH:mm' : 'YYYY-MM-DD') : ''
}

export function fromInputDateValue(value: string): Dayjs | null {
  if (!value) return null
  const date = dayjs(value)
  return date.isValid() ? date : null
}

/** 提交给冻结契约层的标准格式（服务端期望 YYYY-MM-DDTHH:mm:ss） */
export function toApiDateTime(value: string, withTime = false): string {
  const date = fromInputDateValue(value)
  return date ? date.format(withTime ? 'YYYY-MM-DDTHH:mm:ss' : 'YYYY-MM-DD 00:00:00') : ''
}
