import { useQuery } from '@tanstack/react-query'
import { COUPLE_NOT_BOUND_CODE, getCoupleInfo, getPendingInviteCount } from '../services/couple'
import type { CoupleInfo } from '../services/couple'
import { queryKeys } from '../lib/queryKeys'
import { useAuthStore } from '../stores/authStore'

/**
 * D2：情侣信息进 Query 缓存（原 coupleStore 的服务端字段），全局共享同一 key。
 * 未绑定（code 40442）不是错误：返回 null，由页面渲染未绑定引导。
 */
export function useCoupleInfo(enabled = true) {
  const isAuthed = useAuthStore((s) => s.isAuthed)
  const authHydrated = useAuthStore((s) => s.authHydrated)

  return useQuery<CoupleInfo | null>({
    queryKey: queryKeys.couple.info(),
    queryFn: async () => {
      const resp = await getCoupleInfo()
      if (resp.code === COUPLE_NOT_BOUND_CODE) return null
      if (resp.code !== 0) throw new Error(resp.message || '获取情侣信息失败')
      return resp.data ?? null
    },
    enabled: enabled && authHydrated && isAuthed,
  })
}

/** 页面统一用 bindingId 作为 coupleId（冻结契约） */
export function useCoupleId(): string | null {
  const { data } = useCoupleInfo()
  return data?.bindingId ?? null
}

/** 待处理邀请角标：90s 轮询 + 窗口重新聚焦时重取（D2 替代手写 setInterval） */
export function usePendingInviteCount(enabled = true) {
  const isAuthed = useAuthStore((s) => s.isAuthed)
  const authHydrated = useAuthStore((s) => s.authHydrated)

  return useQuery<number>({
    queryKey: queryKeys.inbox.pendingCount(),
    queryFn: async () => {
      const resp = await getPendingInviteCount()
      if (resp.code !== 0) throw new Error(resp.message || '获取消息角标失败')
      return Number(resp.data ?? 0)
    },
    enabled: enabled && authHydrated && isAuthed,
    refetchInterval: 90_000,
    refetchOnWindowFocus: true,
  })
}
