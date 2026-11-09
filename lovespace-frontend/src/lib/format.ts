import dayjs from 'dayjs'

/** 日期 / 数字 / 文案的唯一格式化出口（页面不直接拼日期字符串） */

export function formatDate(
  value: string | null | undefined,
  template = 'YYYY 年 M 月 D 日',
): string {
  if (!value) return '—'
  const date = dayjs(value)
  return date.isValid() ? date.format(template) : '—'
}

export function formatShortDate(value: string | null | undefined): string {
  return formatDate(value, 'M 月 D 日')
}

export function formatDateTime(value: string | null | undefined): string {
  return formatDate(value, 'YYYY-MM-DD HH:mm')
}

export function formatTime(value: string | null | undefined): string {
  return formatDate(value, 'HH:mm')
}

/** 列表用相对日期：今天 / 昨天 / 3 天前 / 具体日期 */
export function formatRelativeDate(value: string | null | undefined): string {
  if (!value) return '—'
  const date = dayjs(value)
  if (!date.isValid()) return '—'
  const today = dayjs().startOf('day')
  const target = date.startOf('day')
  const diff = today.diff(target, 'day')
  if (diff === 0) return '今天'
  if (diff === 1) return '昨天'
  if (diff > 1 && diff < 7) return `${diff} 天前`
  return date.format('M 月 D 日')
}

export function formatMoney(value: number | string | null | undefined): string {
  const amount = Number(value ?? 0)
  if (!Number.isFinite(amount)) return '¥0'
  return `¥${amount.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}`
}

/** 首页问候语按本地时段切换（画板 02「下午好，小满」） */
export function greeting(date = new Date()): string {
  const hour = date.getHours()
  if (hour < 6) return '夜深了'
  if (hour < 11) return '早上好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
}

/** 本周一起做：判断任务是否落在本周（含已逾期未完成） */
export function isDueThisWeek(dueDate: string | null | undefined): boolean {
  if (!dueDate) return true
  const due = dayjs(dueDate).endOf('day')
  if (!due.isValid()) return true
  return !due.isBefore(dayjs().startOf('week'))
}
