import { Icon } from '../../common/Icon'
import { Spinner } from '../../ui/Spinner'
import type { RetrievedChunk } from '../../../lib/sse'
import { cx } from '../../../lib/cx'

export type LoveQaMessageProps = {
  role: string
  content: string
  retrieved?: RetrievedChunk[]
  streaming?: boolean
}

/** 画板 09：用户提问右对齐、小满回答左对齐 + 引用来源 */
export function LoveQaMessage({ role, content, retrieved, streaming = false }: LoveQaMessageProps) {
  const isUser = role === 'user'

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[76%] rounded-card rounded-br-input bg-brand px-4 py-3 text-body leading-relaxed text-surface">
          {content}
        </div>
      </div>
    )
  }

  return (
    <div className="flex gap-3">
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-chip bg-brand-light text-brand-deep"
      >
        <Icon name="sparkles" size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="rounded-card rounded-bl-input border border-subtle bg-surface px-5 py-4 text-body leading-loose text-ink">
          {content ? (
            <p className="whitespace-pre-wrap">{content}</p>
          ) : (
            <span className="flex items-center gap-2 text-secondary">
              <Spinner size={14} /> 正在翻你们的回忆…
            </span>
          )}
          {streaming && content ? (
            <span aria-hidden="true" className="ml-0.5 inline-block animate-pulse">
              ▍
            </span>
          ) : null}
        </div>

        {retrieved && retrieved.length > 0 ? (
          <ul className="mt-2 flex flex-wrap gap-2">
            {retrieved.slice(0, 4).map((chunk) => (
              <li key={chunk.id}>
                <span
                  title={chunk.textPreview}
                  className={cx(
                    'inline-flex max-w-[280px] items-center gap-1 truncate rounded-chip bg-softPink px-3 py-1 text-caption text-secondary',
                  )}
                >
                  <Icon name="copy" size={12} />
                  {chunk.source || chunk.textPreview.slice(0, 24) || '回忆片段'}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  )
}

export default LoveQaMessage
