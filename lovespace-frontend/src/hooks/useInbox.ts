import { useQuery } from '@tanstack/react-query'
import { listPendingInvites } from '../services/couple'
import { queryKeys } from '../lib/queryKeys'
import { unwrap } from '../lib/api'
import { useAuthStore } from '../stores/authStore'

/** 待处理情侣邀请（消息页数据源；无独立 notification 接口，按冻结契约取邀请） */
export function usePendingInvites() {
  const isAuthed = useAuthStore((s) => s.isAuthed)
  const authHydrated = useAuthStore((s) => s.authHydrated)

  return useQuery({
    queryKey: queryKeys.couple.pendingInvites(),
    queryFn: async () => unwrap(await listPendingInvites(), '加载消息失败'),
    enabled: authHydrated && isAuthed,
  })
}
