import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { Spinner } from '../components/ui/Spinner'
import { Icon } from '../components/common/Icon'
import { AsyncBoundary } from '../components/common/AsyncBoundary'
import { useConfirm } from '../components/common/ConfirmDialog'
import { useToast } from '../components/ui/Toast'
import { TimelineItem } from '../components/feature/timeline/TimelineItem'
import { TimelineForm } from '../components/feature/timeline/TimelineForm'
import { useCoupleInfo } from '../hooks/useCouple'
import { useTimelineRecords } from '../hooks/useTimeline'
import { deleteTimelineRecord } from '../services/timeline'
import type { LoveRecord } from '../services/timeline'
import { queryKeys } from '../lib/queryKeys'
import { unwrap } from '../lib/api'
import { parseStringArray } from '../utils/timelineFields'
import { useAuthStore } from '../stores/authStore'
import { cx } from '../lib/cx'

const PAGE_SIZE = 10
type Filter = 'all' | 'photo' | 'text'

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'photo', label: '照片' },
  { key: 'text', label: '文字' },
]

function groupByMonth(records: LoveRecord[]) {
  const map = new Map<string, LoveRecord[]>()
  for (const record of records) {
    const key = (record.recordDate ?? '').slice(0, 7)
    const list = map.get(key) ?? []
    list.push(record)
    map.set(key, list)
  }
  return [...map.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([month, items]) => ({
      month,
      items: items.sort((a, b) => b.recordDate.localeCompare(a.recordDate)),
    }))
}

function monthTitle(ym: string) {
  const [year, month] = ym.split('-').map(Number)
  return year && month ? `${year} 年 ${month} 月` : ym
}

/** 画板 03 · 恋爱时间轴：按月分组 + 全部/照片/文字筛选 + 写新帖子 */
export default function Timeline() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const queryClient = useQueryClient()
  const me = useAuthStore((s) => s.user)
  const { data: couple, isPending: couplePending } = useCoupleInfo()
  const coupleId = couple?.bindingId ?? null

  const [page, setPage] = useState(1)
  const [filter, setFilter] = useState<Filter>('all')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<LoveRecord | null>(null)

  const query = useTimelineRecords(coupleId, page, PAGE_SIZE)

  // 首页「写一篇回忆」带 ?compose=1 进入时直接打开表单，并把参数清掉
  useEffect(() => {
    if (searchParams.get('compose') !== '1') return
    setEditing(null)
    setFormOpen(true)
    navigate('/timeline', { replace: true })
  }, [searchParams, navigate])

  const deleteMutation = useMutation({
    mutationFn: async (record: LoveRecord) =>
      unwrap(await deleteTimelineRecord(record.id), '删除失败'),
    onSuccess: async () => {
      toast.success('已删除')
      await queryClient.invalidateQueries({ queryKey: queryKeys.timeline.all(coupleId ?? '') })
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : '删除失败'),
  })

  const filtered = useMemo(() => {
    const records = query.data?.records ?? []
    if (filter === 'photo') return records.filter((r) => parseStringArray(r.imagesJson).length > 0)
    if (filter === 'text') return records.filter((r) => parseStringArray(r.imagesJson).length === 0)
    return records
  }, [filter, query.data])

  const grouped = useMemo(() => groupByMonth(filtered), [filtered])
  const total = query.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const authorName = (record: LoveRecord) =>
    record.authorId === me?.id ? (me?.username ?? '我') : (couple?.partner?.username ?? 'TA')

  const onDelete = async (record: LoveRecord) => {
    const ok = await confirm({
      title: '删除这篇回忆？',
      content: '删除后无法恢复，相关的评论也会一起移除。',
      confirmText: '删除',
      danger: true,
    })
    if (ok) deleteMutation.mutate(record)
  }

  if (couplePending) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-body text-secondary">
        <Spinner /> 正在加载时间轴…
      </div>
    )
  }

  if (!coupleId) {
    return (
      <Card padding="lg">
        <EmptyState
          icon="heart"
          title="还没有绑定另一半"
          description="绑定后才能一起记录回忆"
          action={
            <Link to="/couple">
              <Button>去绑定</Button>
            </Link>
          }
        />
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-section pb-4">
      <div className="flex items-center justify-between gap-6">
        <div
          role="tablist"
          aria-label="回忆筛选"
          className="flex gap-2 rounded-chip bg-softPink p-1"
        >
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={filter === item.key}
              onClick={() => setFilter(item.key)}
              className={cx(
                'min-h-11 rounded-chip px-5 text-body transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                filter === item.key
                  ? 'bg-surface font-medium text-brand-deep shadow-card'
                  : 'text-secondary hover:text-ink',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <Button
          icon={<Icon name="writeMemory" size={18} />}
          onClick={() => {
            setEditing(null)
            setFormOpen(true)
          }}
        >
          写新帖子
        </Button>
      </div>

      <AsyncBoundary
        query={query}
        isEmpty={() => grouped.length === 0}
        loadingText="正在翻开回忆…"
        empty={
          <Card padding="lg">
            <EmptyState
              icon="writeMemory"
              title={filter === 'all' ? '还没有记录' : '本页没有符合条件的回忆'}
              description="今天发生了什么？写下来就不会忘"
              action={
                <Button
                  onClick={() => {
                    setEditing(null)
                    setFormOpen(true)
                  }}
                >
                  写第一篇
                </Button>
              }
            />
          </Card>
        }
      >
        <div className="flex flex-col gap-section">
          {grouped.map(({ month, items }) => (
            <section key={month} aria-label={monthTitle(month)}>
              <div className="mb-4 flex items-center gap-4">
                <h2 className="text-cardTitle text-ink">{monthTitle(month)}</h2>
                <span className="h-px flex-1 bg-subtle" />
                <span className="text-caption text-muted">{items.length} 条</span>
              </div>
              <ul className="flex flex-col gap-card">
                {items.map((record) => (
                  <li key={record.id}>
                    <TimelineItem
                      record={record}
                      coupleId={coupleId}
                      authorName={authorName(record)}
                      onEdit={(target) => {
                        setEditing(target)
                        setFormOpen(true)
                      }}
                      onDelete={(target) => void onDelete(target)}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </AsyncBoundary>

      {total > PAGE_SIZE ? (
        <div className="flex items-center justify-center gap-4">
          <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
          >
            上一页
          </Button>
          <span className="text-caption text-secondary">
            第 {page} / {totalPages} 页 · 共 {total} 条
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
          >
            下一页
          </Button>
        </div>
      ) : null}

      {formOpen ? (
        <TimelineForm
          coupleId={coupleId}
          open
          editingRecord={editing}
          onClose={() => {
            setFormOpen(false)
            setEditing(null)
          }}
        />
      ) : null}
    </div>
  )
}
