import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '../lib/queryClient'

/**
 * 应用级 Provider 汇聚点。
 * P0 仅装配 QueryClientProvider（D2）；Toast / Dialog / auth hydrate 在后续阶段加入。
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
