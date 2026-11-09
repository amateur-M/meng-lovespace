import { useQuery } from '@tanstack/react-query'
import { listTimelineComments, listTimelineRecords } from '../services/timeline'
import type { TimelineListRange } from '../services/timeline'
import { queryKeys } from '../lib/queryKeys'
import { unwrap } from '../lib/api'

/** 时间轴列表（列表缓存唯一来源，D2） */
export function useTimelineRecords(
  coupleId: string | null,
  page = 1,
  pageSize = 10,
  range?: TimelineListRange | null,
) {
  return useQuery({
    queryKey: queryKeys.timeline.records(coupleId ?? '', page, pageSize, range),
    queryFn: async () =>
      unwrap(await listTimelineRecords(coupleId!, page, pageSize, range), '加载回忆失败'),
    enabled: Boolean(coupleId),
  })
}

/** 单条回忆的评论分页 */
export function useTimelineComments(recordId: string | null, page = 1, pageSize = 20) {
  return useQuery({
    queryKey: queryKeys.timeline.comments(recordId ?? '', page),
    queryFn: async () =>
      unwrap(await listTimelineComments(recordId!, page, pageSize), '加载评论失败'),
    enabled: Boolean(recordId),
  })
}
