import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import { useToast } from '../../components/ui/Toast'
import { Icon } from '../../components/common/Icon'
import { ConversationList } from '../../components/feature/loveqa/ConversationList'
import { LoveQaMessage } from '../../components/feature/loveqa/LoveQaMessage'
import { Composer } from '../../components/feature/loveqa/Composer'
import { Suggestions } from '../../components/feature/loveqa/Suggestions'
import { KnowledgePanel } from '../../components/feature/loveqa/KnowledgePanel'
import { useCoupleInfo } from '../../hooks/useCouple'
import { useLoveQaConversations, useLoveQaMessages } from '../../hooks/useLoveQa'
import { useSseChat } from '../../hooks/useSseChat'
import { queryKeys } from '../../lib/queryKeys'

/** 画板 09 · 恋爱问答：会话 / 流式问答 / 知识库与推荐问题 */
export default function LoveQAPage() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const { data: couple, isPending } = useCoupleInfo()
  const coupleId = couple?.bindingId ?? null

  const conversationsQuery = useLoveQaConversations()
  const conversations = conversationsQuery.data?.items ?? []
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null)
  const messagesQuery = useLoveQaMessages(conversationId)
  const serverMessages = messagesQuery.data?.messages ?? []

  const bodyRef = useRef<HTMLDivElement>(null)

  const chat = useSseChat({
    onDone: async (id) => {
      setPendingQuestion(null)
      if (id) setConversationId(id)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.loveQa.conversations() }),
        id
          ? queryClient.invalidateQueries({ queryKey: queryKeys.loveQa.messages(id) })
          : Promise.resolve(),
      ])
      // 服务端消息列表此时已包含该回复，清空本地流式副本，避免同一条回复渲染两次
      chat.reset()
    },
  })

  const send = (question: string) => {
    if (chat.streaming) return
    setPendingQuestion(question)
    void chat.send({
      message: question,
      conversationId: conversationId ?? undefined,
      coupleId: coupleId ?? undefined,
    })
  }

  useEffect(() => {
    if (chat.error) toast.error(chat.error)
    // 仅提示一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chat.error])

  useEffect(() => {
    const el = bodyRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [serverMessages.length, chat.content, chat.streaming])

  if (isPending) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-body text-secondary">
        <Spinner /> 正在整理你们的回忆…
      </div>
    )
  }

  if (!coupleId) {
    return (
      <Card padding="lg">
        <EmptyState
          icon="heart"
          title="还没有绑定另一半"
          description="绑定后，小满才能读到你们的共同回忆"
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
    <div className="grid h-[calc(100vh-144px)] min-h-[640px] grid-cols-[280px_minmax(0,1fr)_300px] gap-card pb-2">
      <aside className="min-h-0 overflow-y-auto rounded-card border border-subtle bg-surface p-card shadow-card">
        <ConversationList
          conversations={conversations}
          activeId={conversationId}
          onSelect={(id) => {
            chat.stop()
            setPendingQuestion(null)
            setConversationId(id)
          }}
          onNew={() => {
            chat.stop()
            setPendingQuestion(null)
            setConversationId(null)
          }}
        />
      </aside>

      <section className="flex min-h-0 flex-col overflow-hidden rounded-card border border-subtle bg-surface shadow-card">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-subtle px-6">
          <div>
            <h2 className="text-cardTitle text-ink">小满答答</h2>
            <p className="text-caption text-muted">
              已读取 {couple?.relationshipDays ?? 0} 天的共同回忆
            </p>
          </div>
          {conversationId ? (
            <span className="rounded-chip bg-softPink px-3 py-1 text-caption text-secondary">
              多轮对话
            </span>
          ) : null}
        </header>

        <div ref={bodyRef} className="flex-1 overflow-y-auto bg-canvas px-6 py-5">
          {!conversationId && !chat.streaming ? (
            <div className="flex flex-col items-start gap-4">
              <div className="flex gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-chip bg-brand-light text-brand-deep">
                  <Icon name="sparkles" size={18} />
                </span>
                <div className="rounded-card rounded-bl-input border border-subtle bg-surface px-5 py-4 text-body leading-loose text-ink">
                  晚上好呀。关于你们俩的事，我记得挺清楚的 —— 想问什么都可以。
                </div>
              </div>
              <div className="ml-12 flex flex-wrap gap-2">
                {['我们第一次一起旅行是什么时候？', '帮我挑一个纪念日的惊喜'].map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => send(question)}
                    className="rounded-chip border border-subtle bg-surface px-4 py-2 text-caption text-secondary hover:border-brand hover:text-brand-deep"
                  >
                    {question}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {messagesQuery.isLoading ? (
                <p className="flex items-center gap-2 text-caption text-secondary">
                  <Spinner size={14} /> 加载对话…
                </p>
              ) : null}

              {serverMessages.map((message) => (
                <LoveQaMessage
                  key={message.id}
                  role={message.role}
                  content={message.content}
                  retrieved={message.retrievedChunks}
                />
              ))}

              {pendingQuestion ? <LoveQaMessage role="user" content={pendingQuestion} /> : null}

              {chat.streaming || chat.content ? (
                <LoveQaMessage
                  role="assistant"
                  content={chat.content}
                  retrieved={chat.retrieved}
                  streaming={chat.streaming}
                />
              ) : null}
            </div>
          )}
        </div>

        <div className="shrink-0 border-t border-subtle px-6 py-4">
          <Composer
            streaming={chat.streaming}
            disabled={!coupleId}
            onSend={send}
            onStop={chat.stop}
          />
        </div>
      </section>

      <aside className="flex min-h-0 flex-col gap-card overflow-y-auto">
        <Card padding="lg">
          <h3 className="text-cardTitle text-ink">什么都可以问</h3>
          <p className="mt-2 text-caption leading-relaxed text-secondary">
            我会结合你们的时间轴、相册和共同计划来回答，也会认真听你说那些没写下来的小事。
          </p>
          <div className="mt-3 flex items-center gap-2 rounded-input bg-softPink px-3 py-2 text-caption text-brand-deep">
            <Icon name="sparkles" size={14} />
            已读取 {couple?.relationshipDays ?? 0} 天的共同回忆
          </div>
        </Card>

        <Card padding="lg">
          <Suggestions onPick={send} disabled={chat.streaming} />
        </Card>

        <Card padding="lg">
          <KnowledgePanel coupleId={coupleId} />
        </Card>
      </aside>
    </div>
  )
}
