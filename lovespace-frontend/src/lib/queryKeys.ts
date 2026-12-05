/**
 * D2：集中式 queryKey 工厂，页面 / hook 不得散落字符串 key。
 * 顺序约定：[模块, 资源, ...参数] —— 便于按模块前缀批量失效。
 */
export const queryKeys = {
  auth: {
    profile: () => ['auth', 'profile'] as const,
  },
  couple: {
    info: () => ['couple', 'info'] as const,
    pendingInvites: () => ['couple', 'pendingInvites'] as const,
  },
  timeline: {
    all: (coupleId: string) => ['timeline', coupleId] as const,
    records: (
      coupleId: string,
      page: number,
      pageSize: number,
      range?: { startDate?: string; endDate?: string } | null,
    ) =>
      [
        'timeline',
        coupleId,
        'records',
        page,
        pageSize,
        range?.startDate ?? '',
        range?.endDate ?? '',
      ] as const,
    comments: (recordId: string, page: number) => ['timeline', 'comments', recordId, page] as const,
  },
  album: {
    all: (coupleId: string) => ['album', coupleId] as const,
    list: (coupleId: string) => ['album', coupleId, 'list'] as const,
    photos: (albumId: string, page: number, pageSize: number) =>
      ['album', 'photos', albumId, page, pageSize] as const,
    /** 纪念日照片墙随机抽样（独立 key：缓存内容为抽样结果而非整页数据） */
    photoWall: (albumId: string, sampleSize: number, poolSize: number) =>
      ['album', 'photoWall', albumId, sampleSize, poolSize] as const,
  },
  plan: {
    all: (coupleId: string) => ['plan', coupleId] as const,
    list: (coupleId: string) => ['plan', coupleId, 'list'] as const,
    expenses: (planId: string) => ['plan', 'expenses', planId] as const,
  },
  memorial: {
    all: (coupleId: string) => ['memorial', coupleId] as const,
    list: (coupleId: string) => ['memorial', coupleId, 'list'] as const,
    next: (coupleId: string) => ['memorial', coupleId, 'next'] as const,
    upcoming: (coupleId: string) => ['memorial', coupleId, 'upcoming'] as const,
  },
  messages: {
    list: (coupleId: string, page: number, pageSize: number) =>
      ['messages', 'list', coupleId, page, pageSize] as const,
    /** 会话流（useInfiniteQuery）：WS 增量直接写这个 key 的第一页 */
    infinite: (coupleId: string) => ['messages', 'infinite', coupleId] as const,
  },
  inbox: {
    pendingCount: () => ['inbox', 'pendingCount'] as const,
  },
  loveQa: {
    documents: () => ['loveQa', 'documents'] as const,
    conversations: () => ['loveQa', 'conversations'] as const,
    messages: (conversationId: string) => ['loveQa', 'messages', conversationId] as const,
  },
  admin: {
    dashboard: () => ['admin', 'dashboard'] as const,
    list: (resource: string, params: Record<string, string | number>) =>
      ['admin', resource, params] as const,
  },
}
