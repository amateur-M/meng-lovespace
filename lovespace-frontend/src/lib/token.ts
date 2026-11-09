/**
 * 令牌读写唯一出口（key 名与清单 2 节冻结项一致：`lovespace_token`）。
 * 「记住我」勾选 → localStorage（跨会话）；不勾选 → sessionStorage（关闭标签页即失效）。
 * http 拦截器、authStore 与路由守卫都通过本文件读写，不再散落 storage 调用。
 */
export const TOKEN_KEY = 'lovespace_token'

export function readToken(): string | null {
  if (typeof window === 'undefined') return null
  return window.localStorage.getItem(TOKEN_KEY) ?? window.sessionStorage.getItem(TOKEN_KEY)
}

export function writeToken(token: string, remember = true): void {
  clearToken()
  if (remember) window.localStorage.setItem(TOKEN_KEY, token)
  else window.sessionStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  window.localStorage.removeItem(TOKEN_KEY)
  window.sessionStorage.removeItem(TOKEN_KEY)
}
