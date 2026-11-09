import { useQuery } from '@tanstack/react-query'
import { getLoveQaConversations, getLoveQaDocuments, getLoveQaMessages } from '../services/loveQa'
import { queryKeys } from '../lib/queryKeys'
import { unwrap } from '../lib/api'

export function useLoveQaConversations() {
  return useQuery({
    queryKey: queryKeys.loveQa.conversations(),
    queryFn: async () => unwrap(await getLoveQaConversations(1, 20), '加载对话列表失败'),
  })
}

export function useLoveQaMessages(conversationId: string | null) {
  return useQuery({
    queryKey: queryKeys.loveQa.messages(conversationId ?? ''),
    queryFn: async () => unwrap(await getLoveQaMessages(conversationId!), '加载对话内容失败'),
    enabled: Boolean(conversationId),
  })
}

export function useLoveQaDocuments(coupleId: string | null) {
  return useQuery({
    queryKey: queryKeys.loveQa.documents(),
    queryFn: async () =>
      unwrap(await getLoveQaDocuments(coupleId ?? undefined, 1, 20), '加载知识库失败'),
  })
}
