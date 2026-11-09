import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '../lib/queryClient'
import { ToastProvider } from '../components/ui/Toast'
import { ConfirmProvider } from '../components/common/ConfirmDialog'

/**
 * 应用级 Provider 汇聚点。
 * P0：QueryClientProvider（D2）；P1：ToastProvider / ConfirmProvider（替代 antd message / Modal.confirm）。
 * auth hydrate 与路由级 Provider 在 P2 加入。
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <ConfirmProvider>{children}</ConfirmProvider>
      </ToastProvider>
    </QueryClientProvider>
  )
}
