import { useQuery } from '@tanstack/react-query'
import { Card } from '../../components/ui/Card'
import { Spinner } from '../../components/ui/Spinner'
import { Button } from '../../components/ui/Button'
import { fetchDashboardStats } from '../../services/admin/dashboard'
import { queryKeys } from '../../lib/queryKeys'
import { unwrap } from '../../lib/api'

/** D4：无设计稿，按同一 token 重绘的统计卡片 */
export default function AdminDashboard() {
  const query = useQuery({
    queryKey: queryKeys.admin.dashboard(),
    queryFn: async () => unwrap(await fetchDashboardStats(), '加载统计失败'),
  })
  const stats = query.data

  const cards: { label: string; value: number }[] = [
    { label: '用户', value: stats?.userCount ?? 0 },
    { label: '情侣', value: stats?.coupleCount ?? 0 },
    { label: '时间轴记录', value: stats?.timelineRecordCount ?? 0 },
    { label: '相册', value: stats?.albumCount ?? 0 },
    { label: '照片', value: stats?.photoCount ?? 0 },
    { label: '私信', value: stats?.messageCount ?? 0 },
    { label: '共同计划', value: stats?.planCount ?? 0 },
    { label: '纪念日', value: stats?.memorialDayCount ?? 0 },
    { label: '知识库文档', value: stats?.loveQaDocumentCount ?? 0 },
    { label: '问答会话', value: stats?.loveQaConversationCount ?? 0 },
  ]

  if (query.isPending) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-3 text-body text-secondary">
        <Spinner /> 加载统计…
      </div>
    )
  }

  if (query.isError) {
    return (
      <Card padding="lg" className="text-center">
        <p className="text-body text-error">
          {query.error instanceof Error ? query.error.message : '统计加载失败'}
        </p>
        <Button variant="secondary" className="mt-4" onClick={() => query.refetch()}>
          重试
        </Button>
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-card">
      <div>
        <h2 className="text-cardTitle text-ink">数据总览</h2>
        <p className="mt-1 text-caption text-secondary">后台各模块的累计数量</p>
      </div>
      <ul className="grid grid-cols-5 gap-card">
        {cards.map((card) => (
          <li key={card.label}>
            <Card padding="lg">
              <p className="text-caption text-secondary">{card.label}</p>
              <p className="mt-2 font-numeral text-display font-semibold text-brand">
                {card.value}
              </p>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  )
}
