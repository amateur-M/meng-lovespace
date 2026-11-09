import { useQuery } from '@tanstack/react-query'
import { getNextMemorial, listMemorialDays, listUpcomingMemorials } from '../services/memorial'
import { queryKeys } from '../lib/queryKeys'
import { unwrap } from '../lib/api'

export function useMemorialList(coupleId: string | null) {
  return useQuery({
    queryKey: queryKeys.memorial.list(coupleId ?? ''),
    queryFn: async () => unwrap(await listMemorialDays(coupleId!), '加载纪念日失败'),
    enabled: Boolean(coupleId),
  })
}

export function useNextMemorial(coupleId: string | null, refetchIntervalMs?: number) {
  return useQuery({
    queryKey: queryKeys.memorial.next(coupleId ?? ''),
    queryFn: async () => unwrap(await getNextMemorial(coupleId!, true), '加载倒计时失败'),
    enabled: Boolean(coupleId),
    refetchInterval: refetchIntervalMs,
  })
}

export function useUpcomingMemorials(coupleId: string | null) {
  return useQuery({
    queryKey: queryKeys.memorial.upcoming(coupleId ?? ''),
    queryFn: async () => unwrap(await listUpcomingMemorials(coupleId!, true), '加载近期纪念日失败'),
    enabled: Boolean(coupleId),
  })
}
