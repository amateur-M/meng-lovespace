import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import { useToast } from '../../components/ui/Toast'
import { Icon } from '../../components/common/Icon'
import { ConversationPanel } from '../../components/feature/chat/ConversationPanel'
import { MessageStream } from '../../components/feature/chat/MessageStream'
import { MessageInput } from '../../components/feature/chat/MessageInput'
import type { SendPayload } from '../../components/feature/chat/MessageInput'
import { useCoupleInfo } from '../../hooks/useCouple'
import { useChatSocket } from '../../hooks/useChatSocket'
import { flattenMessages, upsertMessageInCache, useMessageStream } from '../../hooks/useMessages'
import {
  markMessageRead,
  retractMessage,
  sendMessage,
  sendScheduledMessage,
} from '../../services/message'
import { queryKeys } from '../../lib/queryKeys'
import { unwrap } from '../../lib/api'
import { useAuthStore } from '../../stores/authStore'

/** 画板 06 · 私密消息：左侧会话与快捷发送，右侧消息流 + 输入 */
export default function ChatPage() {
  const me = useAuthStore((s) => s.user)
  const toast = useToast()
  const queryClient = useQueryClient()
  const { data: couple, isPending } = useCoupleInfo()
  const coupleId = couple?.bindingId ?? null
  const partner = couple?.partner
  const stream = useMessageStream(coupleId)
  const messages = flattenMessages(stream.data)

  const [sending, setSending] = useState(false)
  const bodyRef = useRef<HTMLDivElement>(null)
  const nearBottomRef = useRef(true)
  const readIdsRef = useRef<Set<string>>(new Set())

  const scrollToBottom = useCallback(() => {
    const el = bodyRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [])

  // WS：实时消息直接写 Query 缓存（D2），靠近底部时自动滚底
  const { status, send } = useChatSocket(coupleId, (event) => {
    if (event.type === 'privateMessage' && coupleId) {
      upsertMessageInCache(queryClient, coupleId, event.data)
      if (nearBottomRef.current) window.setTimeout(scrollToBottom, 0)
      return
    }
    if (event.type === 'error') toast.error(event.message ?? '消息连接异常')
  })

  useEffect(() => {
    if (messages.length === 0) return
    if (nearBottomRef.current) window.setTimeout(scrollToBottom, 0)
  }, [messages.length, scrollToBottom])

  // 收到对方消息后逐条标记已读（只处理一次，避免重复请求）
  useEffect(() => {
    if (!me?.id || !coupleId) return
    const unread = messages.filter(
      (message) =>
        message.receiverId === me.id &&
        message.isRead === 0 &&
        message.isRetracted === 0 &&
        !readIdsRef.current.has(message.id),
    )
    if (unread.length === 0) return
    unread.forEach((message) => readIdsRef.current.add(message.id))
    void (async () => {
      await Promise.allSettled(unread.map((message) => markMessageRead(message.id)))
      await queryClient.invalidateQueries({ queryKey: queryKeys.messages.infinite(coupleId) })
    })()
  }, [coupleId, me?.id, messages, queryClient])

  const retract = useMutation({
    mutationFn: async (id: string) => unwrap(await retractMessage(id), '撤回失败'),
    onSuccess: async () => {
      toast.success('消息已撤回')
      await queryClient.invalidateQueries({ queryKey: queryKeys.messages.infinite(coupleId ?? '') })
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : '撤回失败（仅限 2 分钟内）'),
  })

  const onSend = async ({ content, scheduledTime }: SendPayload) => {
    if (!coupleId || !partner) return
    setSending(true)
    try {
      if (scheduledTime) {
        const message = unwrap(
          await sendScheduledMessage({
            coupleId,
            receiverId: partner.id,
            content,
            messageType: 'text',
            scheduledTime,
          }),
          '创建定时消息失败',
        )
        upsertMessageInCache(queryClient, coupleId, message)
        toast.success('已安排定时发送')
      } else {
        const sentBySocket = send({
          type: 'send',
          coupleId,
          receiverId: partner.id,
          content,
          messageType: 'text',
        })
        if (!sentBySocket) {
          // WS 未就绪时走 HTTP 降级（契约与后端 MessageController 一致）
          const message = unwrap(
            await sendMessage({ coupleId, receiverId: partner.id, content, messageType: 'text' }),
            '发送失败',
          )
          upsertMessageInCache(queryClient, coupleId, message)
        }
      }
      nearBottomRef.current = true
      window.setTimeout(scrollToBottom, 0)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '发送失败')
    } finally {
      setSending(false)
    }
  }

  const quickSend = (text: string) => {
    void onSend({ content: text, scheduledTime: null })
  }

  if (isPending) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-body text-secondary">
        <Spinner /> 正在打开对话…
      </div>
    )
  }

  if (!coupleId || !partner) {
    return (
      <Card padding="lg">
        <EmptyState
          icon="chat"
          title="还没有绑定另一半"
          description="绑定后才能开始私密对话"
          action={
            <Link to="/couple">
              <Button>去绑定</Button>
            </Link>
          }
        />
      </Card>
    )
  }

  const unreadCount = messages.filter(
    (message) => message.receiverId === me?.id && message.isRead === 0 && message.isRetracted === 0,
  ).length
  const latest = messages.length > 0 ? messages[messages.length - 1] : null

  return (
    <div className="grid h-[calc(100vh-144px)] min-h-[600px] grid-cols-[320px_minmax(0,1fr)] gap-card">
      <ConversationPanel
        partner={partner}
        days={couple?.relationshipDays ?? 0}
        unreadCount={unreadCount}
        latest={latest ?? null}
        status={status}
        onQuickSend={quickSend}
        disabled={sending}
      />

      <section className="flex min-h-0 flex-col overflow-hidden rounded-card border border-subtle bg-surface shadow-card">
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-subtle px-6">
          <div className="min-w-0">
            <h2 className="truncate text-cardTitle text-ink">和{partner.username}的悄悄话</h2>
            <p className="text-caption text-muted">
              {status === 'open' ? '在线 · 消息实时同步' : '正在连接实时消息…'}
            </p>
          </div>
          <span className="flex items-center gap-1 rounded-chip bg-softPink px-3 py-1 text-caption text-secondary">
            <Icon name="lock" size={12} />
            仅你们两人可见
          </span>
        </header>

        <div className="flex min-h-0 flex-1 flex-col">
          <MessageStream
            ref={bodyRef}
            messages={messages}
            meId={me?.id ?? ''}
            loading={stream.isPending}
            hasMore={Boolean(stream.hasNextPage)}
            loadingMore={stream.isFetchingNextPage}
            partnerName={partner.username}
            onLoadMore={() => void stream.fetchNextPage()}
            onRetract={(id) => retract.mutate(id)}
            onScroll={() => {
              const el = bodyRef.current
              if (!el) return
              nearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120
            }}
          />
        </div>

        <div className="shrink-0 border-t border-subtle px-page py-4">
          <MessageInput sending={sending} onSend={onSend} />
        </div>
      </section>
    </div>
  )
}
