import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '../../ui/Button'
import { Textarea } from '../../ui/Textarea'
import { Spinner } from '../../ui/Spinner'
import { useToast } from '../../ui/Toast'
import { Icon } from '../../common/Icon'
import { useTimelineComments } from '../../../hooks/useTimeline'
import {
  deleteTimelineComment,
  postTimelineComment,
  toggleTimelineLike,
} from '../../../services/timeline'
import type { LoveRecord } from '../../../services/timeline'
import { queryKeys } from '../../../lib/queryKeys'
import { unwrap } from '../../../lib/api'
import { formatDateTime } from '../../../lib/format'
import { cx } from '../../../lib/cx'

/** 点赞 + 评论（D2：服务端状态走 Query，写操作 invalidate，不做乐观更新） */
export function RecordSocial({ record, coupleId }: { record: LoveRecord; coupleId: string }) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [draft, setDraft] = useState('')

  const commentsQuery = useTimelineComments(open ? record.id : null, page)
  const comments = commentsQuery.data?.comments ?? []
  const total = commentsQuery.data?.total ?? record.commentCount ?? 0

  const invalidateRecord = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.timeline.all(coupleId) })

  const likeMutation = useMutation({
    mutationFn: async () => unwrap(await toggleTimelineLike(record.id), '操作失败'),
    onSuccess: () => void invalidateRecord(),
    onError: (error) => toast.error(error instanceof Error ? error.message : '操作失败'),
  })

  const postMutation = useMutation({
    mutationFn: async (content: string) =>
      unwrap(await postTimelineComment(record.id, content), '发送失败'),
    onSuccess: async () => {
      setDraft('')
      toast.success('已发送')
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.timeline.comments(record.id, page),
        }),
        invalidateRecord(),
      ])
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : '发送失败'),
  })

  const deleteMutation = useMutation({
    mutationFn: async (commentId: number) =>
      unwrap(await deleteTimelineComment(record.id, commentId), '删除失败'),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.timeline.comments(record.id, page),
        }),
        invalidateRecord(),
      ])
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : '删除失败'),
  })

  const liked = Boolean(record.likedByMe)
  const likeCount = record.likeCount ?? 0
  const hasMore = comments.length < total

  return (
    <div className="mt-4 border-t border-subtle pt-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => likeMutation.mutate()}
          disabled={likeMutation.isPending}
          aria-pressed={liked}
          className={cx(
            'flex min-h-11 items-center gap-2 rounded-chip px-3 text-caption transition-colors',
            'hover:bg-softPink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
            liked ? 'text-brand-deep' : 'text-secondary',
          )}
        >
          <Icon name="heart" size={16} />
          {likeCount}
        </button>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          className="flex min-h-11 items-center gap-2 rounded-chip px-3 text-caption text-secondary hover:bg-softPink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <Icon name="message" size={16} />
          评论 {total}
        </button>
      </div>

      {open ? (
        <div className="mt-2 rounded-input bg-softPink p-4">
          {commentsQuery.isPending ? (
            <p className="flex items-center gap-2 py-2 text-caption text-secondary">
              <Spinner size={14} /> 加载评论…
            </p>
          ) : comments.length === 0 ? (
            <p className="py-2 text-caption text-secondary">还没有评论，来说第一句吧</p>
          ) : (
            <ul className="mb-3 flex max-h-64 flex-col gap-3 overflow-y-auto pr-1">
              {comments.map((comment) => (
                <li key={comment.id} className="group text-body text-ink">
                  <span className="font-medium">{comment.authorUsername || 'TA'}</span>
                  <span className="text-secondary">：{comment.content}</span>
                  <span className="ml-2 text-caption text-muted">
                    {formatDateTime(comment.createdAt)}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(comment.id)}
                    className="ml-2 hidden text-caption text-muted hover:text-error group-hover:inline"
                  >
                    删除
                  </button>
                </li>
              ))}
            </ul>
          )}

          {hasMore ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPage((prev) => prev + 1)}
              loading={commentsQuery.isFetching}
            >
              加载更多
            </Button>
          ) : null}

          <div className="mt-2 flex items-end gap-2">
            <Textarea
              rows={1}
              value={draft}
              maxLength={500}
              placeholder="和对方说点什么…"
              aria-label="评论内容"
              onChange={(event) => setDraft(event.target.value)}
              className="flex-1 bg-surface"
            />
            <Button
              size="sm"
              loading={postMutation.isPending}
              onClick={() => {
                const text = draft.trim()
                if (!text) {
                  toast.warning('写点什么再发送吧')
                  return
                }
                postMutation.mutate(text)
              }}
            >
              发送
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default RecordSocial
