import type { ReactNode } from 'react'
import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'
import { Spinner } from '../ui/Spinner'

/** 与 useQuery 结果结构兼容，页面可直接把 query 对象传入 */
export type AsyncState<T> = {
  data: T | undefined
  isPending: boolean
  isError: boolean
  error: unknown
  refetch: () => void
}

export type AsyncBoundaryProps<T> = {
  query: AsyncState<T>
  /** 返回 true 时渲染空态；默认按 data 是否为数组且长度为 0 判断 */
  isEmpty?: (data: T | undefined) => boolean
  empty?: ReactNode
  loadingText?: string
  children: ReactNode
}

/** D2：加载 / 空 / 错误 / 成功四态统一出口，组件层不自行管理服务端数据 */
export function AsyncBoundary<T>({
  query,
  isEmpty = (data) => Array.isArray(data) && data.length === 0,
  empty,
  loadingText = '加载中…',
  children,
}: AsyncBoundaryProps<T>) {
  if (query.isPending) {
    return (
      <div
        role="status"
        className="flex min-h-24 items-center justify-center gap-3 text-body text-secondary"
      >
        <Spinner />
        {loadingText}
      </div>
    )
  }

  if (query.isError) {
    const message = query.error instanceof Error ? query.error.message : '加载失败，请稍后重试'
    return (
      <div role="alert" className="flex flex-col items-center gap-4 py-section text-center">
        <p className="text-body text-error">{message}</p>
        <Button variant="secondary" onClick={() => query.refetch()}>
          重试
        </Button>
      </div>
    )
  }

  if (isEmpty(query.data)) {
    return <>{empty ?? <EmptyState title="暂无数据" description="换个条件试试，或稍后再来" />}</>
  }

  return <>{children}</>
}

export default AsyncBoundary
