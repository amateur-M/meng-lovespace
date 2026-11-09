import { useState } from 'react'
import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useQueryClient } from '@tanstack/react-query'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Spinner } from '../../components/ui/Spinner'
import { EmptyState } from '../../components/ui/EmptyState'
import { useToast } from '../../components/ui/Toast'
import { useConfirm } from '../../components/common/ConfirmDialog'
import { Icon } from '../../components/common/Icon'
import type { AdminPage } from '../../services/admin/users'

export type AdminColumn<T> = {
  key: string
  title: string
  render: (row: T) => ReactNode
  width?: string
}

export type AdminRowAction<T> = {
  label: string
  danger?: boolean
  run: (row: T) => Promise<void>
  hidden?: (row: T) => boolean
}

export type AdminCrudConfig<T> = {
  title: string
  description?: string
  /** 用于缓存与失效的 key 前缀（不含分页/关键字） */
  resource: string
  fetchPage: (params: { page: number; pageSize: number; keyword: string }) => Promise<AdminPage<T>>
  columns: AdminColumn<T>[]
  rowKey: (row: T) => string
  rowActions?: AdminRowAction<T>[]
  searchPlaceholder?: string
  toolbar?: ReactNode
  onSelectRow?: (row: T) => void
}

const PAGE_SIZE = 10

/**
 * 画板外的内部规范（D4）：10 个后台 CRUD 页共用一套表格模板。
 * 分页与关键字进入 queryKey（D2），写操作后按 resource 前缀失效。
 */
export function AdminCrudPage<T>({ config }: { config: AdminCrudConfig<T> }) {
  const toast = useToast()
  const confirm = useConfirm()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [keyword, setKeyword] = useState('')
  const [draft, setDraft] = useState('')

  const query = useQuery({
    queryKey: ['admin', config.resource, page, keyword],
    queryFn: () => config.fetchPage({ page, pageSize: PAGE_SIZE, keyword }),
    placeholderData: (prev) => prev,
  })

  const rows = query.data?.records ?? []
  const total = query.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const runAction = async (action: AdminRowAction<T>, row: T) => {
    const ok = await confirm({
      title: `${action.label}？`,
      content: '该操作会直接作用于服务端数据，且不可撤销。',
      confirmText: action.label,
      danger: action.danger,
    })
    if (!ok) return
    try {
      await action.run(row)
      toast.success(`${action.label}成功`)
      await queryClient.invalidateQueries({ queryKey: ['admin', config.resource] })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : `${action.label}失败`)
    }
  }

  return (
    <Card padding="lg">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-cardTitle text-ink">{config.title}</h2>
          {config.description ? (
            <p className="mt-1 text-caption text-secondary">{config.description}</p>
          ) : null}
        </div>
        <div className="flex items-center gap-3">
          {config.toolbar}
          <form
            className="flex items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              setPage(1)
              setKeyword(draft.trim())
            }}
          >
            <Input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={config.searchPlaceholder ?? '搜索'}
              aria-label="搜索"
              className="w-56"
            />
            <Button type="submit" variant="secondary">
              搜索
            </Button>
          </form>
        </div>
      </div>

      <div className="mt-6 overflow-x-auto">
        {query.isPending ? (
          <p className="flex items-center gap-2 py-10 text-body text-secondary">
            <Spinner /> 加载中…
          </p>
        ) : query.isError ? (
          <div className="py-8 text-center">
            <p className="text-body text-error">
              {query.error instanceof Error ? query.error.message : '加载失败'}
            </p>
            <Button variant="secondary" className="mt-3" onClick={() => query.refetch()}>
              重试
            </Button>
          </div>
        ) : rows.length === 0 ? (
          <EmptyState icon="search" title="没有匹配的数据" description="换个关键字试试" />
        ) : (
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-subtle text-caption text-muted">
                {config.columns.map((column) => (
                  <th
                    key={column.key}
                    style={column.width ? { width: column.width } : undefined}
                    className="px-3 py-3 font-medium"
                  >
                    {column.title}
                  </th>
                ))}
                {config.rowActions?.length ? (
                  <th className="px-3 py-3 text-right font-medium">操作</th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={config.rowKey(row)}
                  onClick={() => config.onSelectRow?.(row)}
                  className={
                    config.onSelectRow
                      ? 'cursor-pointer border-b border-subtle text-body text-ink last:border-0 hover:bg-softPink'
                      : 'border-b border-subtle text-body text-ink last:border-0'
                  }
                >
                  {config.columns.map((column) => (
                    <td key={column.key} className="max-w-[320px] px-3 py-3">
                      <div className="truncate">{column.render(row)}</div>
                    </td>
                  ))}
                  {config.rowActions?.length ? (
                    <td className="px-3 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        {config.rowActions
                          .filter((action) => !action.hidden?.(row))
                          .map((action) => (
                            <button
                              key={action.label}
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation()
                                void runAction(action, row)
                              }}
                              className={
                                action.danger
                                  ? 'flex min-h-11 items-center rounded-chip px-3 text-caption text-muted hover:bg-softPink hover:text-error'
                                  : 'flex min-h-11 items-center rounded-chip px-3 text-caption text-brand-deep hover:bg-softPink'
                              }
                            >
                              {action.label}
                            </button>
                          ))}
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-4">
        <p className="text-caption text-muted">共 {total} 条</p>
        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
          >
            <Icon name="arrowLeft" size={14} />
            上一页
          </Button>
          <span className="text-caption text-secondary">
            {page} / {totalPages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
          >
            下一页
            <Icon name="arrowRight" size={14} />
          </Button>
        </div>
      </div>
    </Card>
  )
}

export default AdminCrudPage
