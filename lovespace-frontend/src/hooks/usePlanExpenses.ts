import { useQuery } from '@tanstack/react-query'
import { listPlanExpenses } from '../services/plan'
import { queryKeys } from '../lib/queryKeys'
import { unwrap } from '../lib/api'

export function usePlanExpenses(planId: string | null) {
  return useQuery({
    queryKey: queryKeys.plan.expenses(planId ?? ''),
    queryFn: async () => unwrap(await listPlanExpenses(planId!), '加载消费记录失败'),
    enabled: Boolean(planId),
  })
}
