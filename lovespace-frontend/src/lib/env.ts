/**
 * 环境变量唯一出口（清单 2 节冻结项）：
 * - `VITE_API_BASE_URL`：为空时同源，dev 由 vite proxy 转发 `/api` `/local-files` `/ws`。
 * - `VITE_SESSION_DISTRIBUTED`：`true` 走 Cookie 会话，否则 Bearer token。
 * 页面与组件不得直接读 `import.meta.env`。
 */
type Env = {
  apiBaseUrl: string
  sessionDistributed: boolean
  isDev: boolean
}

const rawBase = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? ''

export const env: Env = {
  apiBaseUrl: rawBase.replace(/\/$/, ''),
  sessionDistributed: import.meta.env.VITE_SESSION_DISTRIBUTED === 'true',
  isDev: import.meta.env.DEV,
}

/** 相对媒体路径补全 API 基址（`/local-files` 契约不变） */
export function withApiBase(path: string): string {
  if (!path) return ''
  if (/^https?:\/\//i.test(path)) return path
  if (!path.startsWith('/')) return path
  return env.apiBaseUrl ? `${env.apiBaseUrl}${path}` : path
}

/** WebSocket 地址：base 为空时按当前 origin 推导 ws/wss（P4 的 useChatSocket 使用） */
export function resolveWsUrl(token: string | null, path = '/ws/chat'): string {
  const base = env.apiBaseUrl
  let origin = window.location.origin
  if (base) {
    try {
      origin = new URL(base).origin
    } catch {
      origin = window.location.origin
    }
  }
  const wsOrigin = origin.replace(/^http/i, 'ws')
  const query = token ? `?token=${encodeURIComponent(token)}` : ''
  return `${wsOrigin}${path}${query}`
}
