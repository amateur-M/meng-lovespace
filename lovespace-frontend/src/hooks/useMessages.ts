import { useInfiniteQuery } from '@tanstack/react-query'
import type { InfiniteData, QueryClient } from '@tanstack/react-query'
import { getMessages } from '../services/message'
import type { ChatMessage } from '../types/message'
import { queryKeys } from '../lib/queryKeys'
import { unwrap } from '../lib/api'

export const MESSAGE_PAGE_SIZE = 50

/** 会话流：page 1 为最新一页，向上翻加载更早消息 */
export function useMessageStream(coupleId: string | null) {
  return useInfiniteQuery({
    queryKey: queryKeys.messages.infinite(coupleId ?? ''),
    queryFn: async ({ pageParam }) =>
      unwrap(
        await getMessages({ coupleId: coupleId!, page: pageParam, pageSize: MESSAGE_PAGE_SIZE }),
        '加载消息失败',
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length >= MESSAGE_PAGE_SIZE ? allPages.length + 1 : undefined,
    enabled: Boolean(coupleId),
  })
}

/** 展平为时间升序数组（用于渲染） */
export function flattenMessages(data: InfiniteData<ChatMessage[]> | undefined): ChatMessage[] {
  if (!data) return []
  return data.pages
    .slice()
    .reverse()
    .flatMap((page) => page.slice().sort((a, b) => a.createdAt.localeCompare(b.createdAt)))
}

/**
 * D2：WS 实时消息直接写入 Query 缓存（不触发整页重取）。
 * 已存在则用服务端版本覆盖（处理已读/撤回状态变化）。
 */
export function upsertMessageInCache(
  queryClient: QueryClient,
  coupleId: string,
  message: ChatMessage,
): void {
  const key = queryKeys.messages.infinite(coupleId)
  queryClient.setQueryData<InfiniteData<ChatMessage[]>>(key, (old) => {
    if (!old || old.pages.length === 0) {
      return { pages: [[message]], pageParams: [1] }
    }
    const exists = old.pages.some((page) => page.some((item) => item.id === message.id))
    if (exists) {
      return {
        ...old,
        pages: old.pages.map((page) =>
          page.map((item) => (item.id === message.id ? message : item)),
        ),
      }
    }
    const pages = [[message, ...(old.pages[0] ?? [])], ...old.pages.slice(1)]
    return { ...old, pages }
  })
}
