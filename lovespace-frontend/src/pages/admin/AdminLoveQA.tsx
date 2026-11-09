import { useState } from 'react'
import { AdminCrudPage } from './AdminCrudPage'
import { loveQaConversationsConfig, loveQaDocumentsConfig } from './configs'
import { cx } from '../../lib/cx'

/** 恋爱问答后台：文档 / 会话双 Tab（清单 6.11） */
export default function AdminLoveQA() {
  const [tab, setTab] = useState<'documents' | 'conversations'>('documents')

  return (
    <div className="flex flex-col gap-card">
      <div role="tablist" aria-label="问答数据" className="flex gap-2 rounded-chip bg-softPink p-1">
        {(
          [
            { key: 'documents' as const, label: '知识库文档' },
            { key: 'conversations' as const, label: '问答会话' },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => setTab(item.key)}
            className={cx(
              'min-h-11 rounded-chip px-5 text-body transition-colors',
              tab === item.key
                ? 'bg-surface font-medium text-brand-deep shadow-card'
                : 'text-secondary hover:text-ink',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'documents' ? (
        <AdminCrudPage config={loveQaDocumentsConfig} />
      ) : (
        <AdminCrudPage config={loveQaConversationsConfig} />
      )}
    </div>
  )
}
