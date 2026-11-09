/**
 * D2：集中式 queryKey 工厂，页面 / hook 不得散落字符串 key。
 * P0 仅登记当前已确定的键；P3 全量迁移与 P4 实时缓存同步时按模块扩展。
 */
export const queryKeys = {
  auth: {
    profile: () => ['auth', 'profile'] as const,
  },
  couple: {
    info: () => ['couple', 'info'] as const,
  },
  messages: {
    list: (coupleId: string, page: number, pageSize: number) =>
      ['messages', 'list', coupleId, page, pageSize] as const,
  },
  inbox: {
    pendingCount: () => ['inbox', 'pendingCount'] as const,
  },
}
