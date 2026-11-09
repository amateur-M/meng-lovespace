import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '../lib/queryClient'
import { ToastProvider } from '../components/ui/Toast'
import { ConfirmProvider } from '../components/common/ConfirmDialog'
import { useAuthStore } from '../stores/authStore'

/** 会话恢复：hydrate 后补拉 profile（401 由 services/http.ts 统一处理） */
function AuthBootstrap() {
  const hydrate = useAuthStore((s) => s.hydrate)
  const fetchProfile = useAuthStore((s) => s.fetchProfile)
  const authHydrated = useAuthStore((s) => s.authHydrated)
  const isAuthed = useAuthStore((s) => s.isAuthed)
  const user = useAuthStore((s) => s.user)

  useEffect(() => {
    void hydrate()
  }, [hydrate])

  useEffect(() => {
    if (!authHydrated || !isAuthed || user) return
    // 失败不主动登出：无 token / 会话过期由响应拦截器统一清理并跳转
    void fetchProfile().catch(() => undefined)
  }, [authHydrated, isAuthed, user, fetchProfile])

  return null
}

/**
 * 应用级 Provider 汇聚点：
 * D2 QueryClientProvider（401 清缓存）；P1 Toast / Confirm；P2 auth hydrate 与 profile 补拉。
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <ConfirmProvider>
          <AuthBootstrap />
          {children}
        </ConfirmProvider>
      </ToastProvider>
    </QueryClientProvider>
  )
}
