import { QueryClient } from '@tanstack/react-query'

/**
 * D2：服务端状态统一由 TanStack Query 管理，zustand 仅保留纯客户端状态。
 * 401 由 services/http.ts 的响应拦截器统一调用 queryClient.clear()。
 * 不做乐观更新；WS/SSE 实时增量在 P4 通过 setQueryData 写入缓存。
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: 1,
    },
  },
})
