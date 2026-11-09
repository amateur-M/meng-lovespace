export const PLAN_TYPE_OPTIONS = [
  { value: 'goal', label: '目标' },
  { value: 'travel', label: '旅行' },
  { value: 'event', label: '事件' },
] as const

export const PLAN_STATUS_OPTIONS = [
  { value: 'draft', label: '草稿' },
  { value: 'active', label: '进行中' },
  { value: 'in_progress', label: '执行中' },
  { value: 'completed', label: '已完成' },
  { value: 'cancelled', label: '已取消' },
] as const

export function planTypeLabel(value: string | null | undefined): string {
  return PLAN_TYPE_OPTIONS.find((item) => item.value === value)?.label ?? value ?? '计划'
}

export function planStatusLabel(value: string | null | undefined): string {
  return PLAN_STATUS_OPTIONS.find((item) => item.value === value)?.label ?? value ?? '—'
}

export function planStatusTone(
  value: string | null | undefined,
): 'brand' | 'success' | 'neutral' | 'warning' {
  if (value === 'completed') return 'success'
  if (value === 'cancelled') return 'neutral'
  if (value === 'active' || value === 'in_progress') return 'brand'
  return 'warning'
}
