import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Tag } from '../components/ui/Tag'
import { Spinner } from '../components/ui/Spinner'
import { EmptyState } from '../components/ui/EmptyState'
import { Icon } from '../components/common/Icon'
import { AsyncBoundary } from '../components/common/AsyncBoundary'
import { PhotoWall } from '../components/feature/memorial/PhotoWall'
import { useToast } from '../components/ui/Toast'
import { useConfirm } from '../components/common/ConfirmDialog'
import { MemorialForm } from '../components/feature/memorial/MemorialForm'
import { useCoupleInfo } from '../hooks/useCouple'
import { useMemorialList, useNextMemorial, useUpcomingMemorials } from '../hooks/useMemorial'
import { useAlbums, useAlbumPhotos } from '../hooks/useAlbum'
import { deleteMemorial, monthDayKey } from '../services/memorial'
import type { MemorialDay } from '../services/memorial'
import { queryKeys } from '../lib/queryKeys'
import { unwrap } from '../lib/api'
import { formatDate, formatShortDate } from '../lib/format'

/** 画板 08 · 情侣纪念日：倒计时 + 照片墙 + 所有纪念日 */
export default function Memorial() {
  const toast = useToast()
  const confirm = useConfirm()
  const queryClient = useQueryClient()
  const { data: couple, isPending } = useCoupleInfo()
  const coupleId = couple?.bindingId ?? null

  const listQuery = useMemorialList(coupleId)
  const nextQuery = useNextMemorial(coupleId, 60_000)
  const upcomingQuery = useUpcomingMemorials(coupleId)

  const albumsQuery = useAlbums(coupleId)
  const firstAlbumId = albumsQuery.data?.[0]?.id ?? null
  // 拉大候选池，每次加载随机抽取上墙，避免固定照片重复出现
  const photosQuery = useAlbumPhotos(firstAlbumId, 1, 50)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<MemorialDay | null>(null)

  const items = useMemo(() => listQuery.data ?? [], [listQuery.data])
  const sorted = useMemo(
    () =>
      [...items].sort((a, b) =>
        monthDayKey(a.memorialDate).localeCompare(monthDayKey(b.memorialDate)),
      ),
    [items],
  )
  const upcomingMap = useMemo(() => {
    const map = new Map<string, number>()
    for (const item of upcomingQuery.data ?? []) map.set(item.id, item.daysUntil)
    return map
  }, [upcomingQuery.data])

  const next = nextQuery.data
  // Fisher-Yates 洗牌后取 12 张；依赖照片数据本体，仅在重新加载时重新抽样
  const photos = useMemo(() => {
    const pool = photosQuery.data?.photos ?? []
    const shuffled = [...pool]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }
    return shuffled.slice(0, 12)
  }, [photosQuery.data])

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.memorial.all(coupleId ?? '') })

  const remove = useMutation({
    mutationFn: async (id: string) => unwrap(await deleteMemorial(id), '删除失败'),
    onSuccess: async () => {
      toast.success('已删除纪念日')
      await invalidate()
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : '删除失败'),
  })

  if (isPending) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-body text-secondary">
        <Spinner /> 正在数着日子…
      </div>
    )
  }

  if (!coupleId) {
    return (
      <Card padding="lg">
        <EmptyState
          icon="heart"
          title="还没有绑定另一半"
          description="绑定后才能一起倒数纪念日"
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
      <section className="relative overflow-hidden rounded-card border border-subtle bg-softPink p-section">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-chip bg-glowPink opacity-70 blur-3xl"
        />
        <div className="relative flex items-end justify-between gap-section">
          <div>
            <p className="text-caption font-medium text-brand">距离下一个纪念日</p>
            <div className="mt-3 flex items-baseline gap-3">
              <span className="font-numeral text-numeral font-semibold text-brand">
                {next?.memorial ? next.daysUntil : '—'}
              </span>
              <span className="text-cardTitle text-secondary">天</span>
            </div>
            <p className="mt-2 text-body text-secondary">
              {next?.memorial
                ? `${next.memorial.name} · ${formatDate(next.nextOccurrenceDate)} · 记得提前想好怎么过`
                : '还没有设置纪念日'}
            </p>
          </div>
          <Button
            icon={<Icon name="plus" size={16} />}
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
          >
            创建纪念日
          </Button>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-cardTitle text-ink">那些被记住的日子</h2>
            <p className="mt-1 text-caption text-muted">已经一起度过 {items.length} 个纪念日</p>
          </div>
          {firstAlbumId ? (
            <Link
              to={`/album/${firstAlbumId}`}
              className="text-caption font-medium text-brand-deep hover:text-ink"
            >
              查看全部照片
            </Link>
          ) : null}
        </div>
        <div className="relative mt-4">
          {firstAlbumId ? (
            <AsyncBoundary
              query={photosQuery}
              isEmpty={() => photos.length === 0}
              loadingText="加载照片…"
            >
              {/* 柔光底衬 + 瀑布流拍立得墙：照片错落倾斜悬浮，每张带描述 */}
              <div className="relative overflow-hidden rounded-card bg-softPink p-section">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-chip bg-glowPink opacity-60 blur-3xl"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-28 -right-16 h-64 w-64 rounded-chip bg-glowPeach opacity-50 blur-3xl"
                />
                <PhotoWall photos={photos} className="relative" />
              </div>
            </AsyncBoundary>
          ) : (
            <Card>
              <EmptyState
                icon="album"
                title="还没有照片"
                description="把纪念日的照片放进相册，这里会自动展示"
                action={
                  <Link to="/album">
                    <Button variant="secondary">去相册</Button>
                  </Link>
                }
              />
            </Card>
          )}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-cardTitle text-ink">所有纪念日</h2>
          <span className="text-caption text-muted">按日期排序</span>
        </div>

        <AsyncBoundary
          query={listQuery}
          isEmpty={() => sorted.length === 0}
          loadingText="加载纪念日…"
          empty={
            <Card padding="lg">
              <EmptyState
                icon="memorial"
                title="还没有纪念日"
                description="把重要的日子记下来，一起期待"
                action={
                  <Button
                    onClick={() => {
                      setEditing(null)
                      setFormOpen(true)
                    }}
                  >
                    创建第一个纪念日
                  </Button>
                }
              />
            </Card>
          }
        >
          <ul className="flex flex-col gap-3">
            {sorted.map((item) => {
              const days = upcomingMap.get(item.id)
              return (
                <li key={item.id}>
                  <div className="flex items-center gap-6 rounded-card border border-subtle bg-surface p-card shadow-card">
                    <div className="w-20 shrink-0 text-center">
                      <p className="font-numeral text-pageTitle font-semibold text-brand">
                        {monthDayKey(item.memorialDate).replace('-', '.')}
                      </p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-cardTitle text-ink">{item.name}</p>
                      <p className="mt-1 text-caption text-secondary">
                        {item.description || '每年重复'}
                      </p>
                    </div>
                    {days != null ? (
                      <Tag tone="brand" className="min-h-8 shrink-0 px-3">
                        还有 {days} 天
                      </Tag>
                    ) : null}
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(item)
                          setFormOpen(true)
                        }}
                        aria-label="编辑纪念日"
                        className="flex min-h-11 min-w-11 items-center justify-center rounded-input text-muted hover:bg-softPink hover:text-ink"
                      >
                        <Icon name="edit" size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await confirm({
                            title: `删除「${item.name}」？`,
                            confirmText: '删除',
                            danger: true,
                          })
                          if (ok) remove.mutate(item.id)
                        }}
                        aria-label="删除纪念日"
                        className="flex min-h-11 min-w-11 items-center justify-center rounded-input text-muted hover:bg-softPink hover:text-error"
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </AsyncBoundary>

        {items.length > 0 ? (
          <p className="mt-4 text-caption text-muted">
            最近一次：{formatShortDate(next?.nextOccurrenceDate)}
          </p>
        ) : null}
      </section>

      {formOpen ? (
        <MemorialForm
          open
          coupleId={coupleId}
          memorial={editing}
          onClose={() => {
            setFormOpen(false)
            setEditing(null)
          }}
          onSaved={() => void invalidate()}
        />
      ) : null}
    </div>
  )
}
