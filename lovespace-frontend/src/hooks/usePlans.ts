import { useQuery } from '@tanstack/react-query'
import { listPlans } from '../services/plan'
import { queryKeys } from '../lib/queryKeys'
import { unwrap } from '../lib/api'

/** 共同计划列表（含任务与消费汇总，已由 service 归一化） */
export function usePlans(coupleId: string | null) {
  return useQuery({
    queryKey: queryKeys.plan.list(coupleId ?? ''),
    queryFn: async () => unwrap(await listPlans(coupleId!), '加载计划失败'),
    enabled: Boolean(coupleId),
  })
}
