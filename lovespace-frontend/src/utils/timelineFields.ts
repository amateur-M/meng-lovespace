/** 时间轴 / 相册的 JSON 字符串字段解析（字段契约不变，仅做安全解析） */

export type ParsedLocation = { name?: string; lat?: number; lng?: number }

export function parseStringArray(json?: string | null): string[] {
  if (!json?.trim()) return []
  try {
    const value = JSON.parse(json) as unknown
    if (Array.isArray(value) && value.every((item) => typeof item === 'string')) {
      return value as string[]
    }
  } catch {
    /* 非法 JSON 按空数组处理 */
  }
  return []
}

export function parseLocation(json?: string | null): ParsedLocation | null {
  if (!json?.trim()) return null
  try {
    const value = JSON.parse(json) as Record<string, unknown>
    return {
      name: typeof value.name === 'string' ? value.name : undefined,
      lat: typeof value.lat === 'number' ? value.lat : undefined,
      lng: typeof value.lng === 'number' ? value.lng : undefined,
    }
  } catch {
    return null
  }
}

export function locationText(location: ParsedLocation | null): string | null {
  if (!location) return null
  if (location.name) return location.name
  if (location.lat != null && location.lng != null) {
    return `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`
  }
  return null
}
