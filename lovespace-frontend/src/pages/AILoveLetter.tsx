import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Textarea } from '../components/ui/Textarea'
import { Spinner } from '../components/ui/Spinner'
import { EmptyState } from '../components/ui/EmptyState'
import { useToast } from '../components/ui/Toast'
import { Icon } from '../components/common/Icon'
import { useCoupleInfo } from '../hooks/useCouple'
import { generateLoveLetter } from '../services/loveLetter'
import type { LoveLetterLength, LoveLetterStyle } from '../services/loveLetter'
import { createTimelineRecord, VISIBILITY_COUPLE } from '../services/timeline'
import { queryKeys } from '../lib/queryKeys'
import { unwrap } from '../lib/api'
import { toInputDateValue } from '../lib/date'
import { cx } from '../lib/cx'

const STYLES: { value: LoveLetterStyle; label: string; hint: string }[] = [
  { value: 'romantic', label: '深情告白', hint: '浓一点，把喜欢说满' },
  { value: 'sincere', label: '温柔日常', hint: '平实、具体、像日常说话' },
  { value: 'humorous', label: '俏皮可爱', hint: '轻松一点，带点玩笑' },
]

const LENGTHS: { value: LoveLetterLength; label: string; hint: string }[] = [
  { value: 'short', label: '短笺', hint: '约 200 字' },
  { value: 'medium', label: '适中', hint: '约 400 字' },
  { value: 'long', label: '长信', hint: '约 800 字' },
]

/** 画板 10 · AI 情书：三步选择 + 结果卡（复制 / 保存到时间轴） */
export default function AILoveLetter() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const { data: couple, isPending } = useCoupleInfo()
  const coupleId = couple?.bindingId ?? null
  const partnerName = couple?.partner?.username

  const [style, setStyle] = useState<LoveLetterStyle>('sincere')
  const [length, setLength] = useState<LoveLetterLength>('medium')
  const [memories, setMemories] = useState('')
  const [letter, setLetter] = useState<string | null>(null)
  const [generatedAt, setGeneratedAt] = useState<string | null>(null)

  const generate = useMutation({
    mutationFn: async () =>
      unwrap(
        await generateLoveLetter({
          coupleId: coupleId!,
          style,
          length,
          memories: memories.trim() || undefined,
        }),
        '生成失败',
      ),
    onSuccess: (data) => {
      setLetter(data.content)
      setGeneratedAt(new Date().toISOString())
      toast.success('情书已生成')
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : '生成失败'),
  })

  const saveToTimeline = useMutation({
    mutationFn: async () =>
      unwrap(
        await createTimelineRecord({
          coupleId: coupleId!,
          recordDate: toInputDateValue(new Date()),
          content: letter!,
          mood: 'loved',
          visibility: VISIBILITY_COUPLE,
        }),
        '保存失败',
      ),
    onSuccess: async () => {
      toast.success('已保存到时间轴')
      await queryClient.invalidateQueries({ queryKey: queryKeys.timeline.all(coupleId ?? '') })
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : '保存失败'),
  })

  const copy = async () => {
    if (!letter) return
    try {
      await navigator.clipboard.writeText(letter)
      toast.success('已复制到剪贴板')
    } catch {
      toast.error('复制失败，请手动选择文本')
    }
  }

  if (isPending) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-body text-secondary">
        <Spinner /> 正在准备信纸…
      </div>
    )
  }

  if (!coupleId) {
    return (
      <Card padding="lg">
        <EmptyState
          icon="heart"
          title="还没有绑定另一半"
          description="绑定后才能生成写给 TA 的信"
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
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-chip bg-glowPink opacity-70 blur-3xl"
        />
        <div className="relative">
          <p className="text-caption font-medium text-brand">AI 情书</p>
          <h2 className="mt-2 text-pageTitle text-ink">把说不出口的话，写成一封信</h2>
          <p className="mt-2 max-w-xl text-body leading-relaxed text-secondary">
            选好语气和长短，再放进一段只属于你们的记忆，让 AI 写成信。
          </p>
        </div>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-start gap-section">
        <Card padding="lg">
          <Step index={1} title="选择风格">
            <div className="grid grid-cols-3 gap-2">
              {STYLES.map((item) => (
                <ChoiceButton
                  key={item.value}
                  active={style === item.value}
                  label={item.label}
                  hint={item.hint}
                  onClick={() => setStyle(item.value)}
                />
              ))}
            </div>
          </Step>

          <Step index={2} title="选择篇幅">
            <div className="grid grid-cols-3 gap-2">
              {LENGTHS.map((item) => (
                <ChoiceButton
                  key={item.value}
                  active={length === item.value}
                  label={item.label}
                  hint={item.hint}
                  onClick={() => setLength(item.value)}
                />
              ))}
            </div>
          </Step>

          <Step index={3} title="放进一段共同记忆">
            <Textarea
              rows={5}
              maxLength={1000}
              value={memories}
              onChange={(event) => setMemories(event.target.value)}
              placeholder="比如：那天下大雨，我们挤在一把小伞下走回住处……"
              aria-label="共同记忆"
            />
            <div className="mt-2 flex items-center gap-4 text-caption">
              <Link to="/timeline" className="text-brand-deep hover:text-ink">
                从时间轴找一段回忆
              </Link>
              <Link to="/album" className="text-brand-deep hover:text-ink">
                从相册挑一张照片
              </Link>
            </div>
            <p className="mt-2 text-caption text-muted">留空则由 AI 从最近的时间轴记录里摘取</p>
          </Step>

          <Button
            block
            size="lg"
            className="mt-6"
            loading={generate.isPending}
            onClick={() => generate.mutate()}
            icon={<Icon name="letter" size={18} />}
          >
            生成情书
          </Button>
        </Card>

        <Card padding="lg" className="min-h-[420px]">
          {letter ? (
            <>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-cardTitle text-ink">给{partnerName ?? 'TA'}的一封信</h3>
                  <p className="mt-1 text-caption text-muted">
                    {stylesLabel(style)} · {lengthsLabel(length)} ·{' '}
                    {generatedAt ? new Date(generatedAt).toLocaleTimeString('zh-CN') : ''}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button variant="ghost" size="sm" onClick={() => void copy()}>
                    复制
                  </Button>
                </div>
              </div>

              <div className="mt-5 rounded-input bg-softPink p-6">
                <p className="whitespace-pre-wrap text-body leading-loose text-ink">{letter}</p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-4">
                <p className="text-caption text-muted">内容仅你们两人可见</p>
                <Button
                  variant="secondary"
                  size="sm"
                  loading={saveToTimeline.isPending}
                  onClick={() => saveToTimeline.mutate()}
                >
                  保存到时间轴
                </Button>
              </div>
            </>
          ) : (
            <EmptyState
              icon="letter"
              title="信纸已经铺好了"
              description="左边选好风格，点「生成情书」"
              className="py-page"
            />
          )}
        </Card>
      </div>
    </div>
  )
}

function Step({
  index,
  title,
  children,
}: {
  index: number
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="mb-6 last:mb-0">
      <h3 className="mb-3 flex items-center gap-2 text-body font-medium text-ink">
        <span className="flex h-6 w-6 items-center justify-center rounded-chip bg-brand-light text-caption text-brand-deep">
          {index}
        </span>
        {title}
      </h3>
      {children}
    </section>
  )
}

function ChoiceButton({
  active,
  label,
  hint,
  onClick,
}: {
  active: boolean
  label: string
  hint: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        'flex min-h-16 flex-col justify-center gap-1 rounded-input border px-3 py-2 text-left transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
        active
          ? 'border-brand bg-brand-light text-brand-deep'
          : 'border-subtle bg-surface text-secondary hover:bg-softPink',
      )}
    >
      <span className="text-body font-medium">{label}</span>
      <span className="text-caption text-muted">{hint}</span>
    </button>
  )
}

function stylesLabel(value: LoveLetterStyle) {
  return STYLES.find((item) => item.value === value)?.label ?? value
}

function lengthsLabel(value: LoveLetterLength) {
  return LENGTHS.find((item) => item.value === value)?.label ?? value
}
