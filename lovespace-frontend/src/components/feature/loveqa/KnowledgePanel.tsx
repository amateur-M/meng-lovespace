import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '../../ui/Button'
import { Modal } from '../../ui/Modal'
import { Field } from '../../ui/Field'
import { Form } from '../../ui/Form'
import { Input } from '../../ui/Input'
import { Spinner } from '../../ui/Spinner'
import { Icon } from '../../common/Icon'
import { useToast } from '../../ui/Toast'
import { useConfirm } from '../../common/ConfirmDialog'
import { useForm } from '../../../hooks/useForm'
import { useLoveQaDocuments } from '../../../hooks/useLoveQa'
import {
  deleteLoveQaDocument,
  postLoveQaIngestFile,
  postLoveQaIngestUrl,
  postLoveQaReingest,
} from '../../../services/loveQa'
import { queryKeys } from '../../../lib/queryKeys'
import { unwrap } from '../../../lib/api'
import { formatRelativeDate } from '../../../lib/format'

/** 画板 09 右列：知识库（文档入库 / 重入库 / 删除） */
export function KnowledgePanel({ coupleId }: { coupleId: string | null }) {
  const toast = useToast()
  const confirm = useConfirm()
  const queryClient = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const documentsQuery = useLoveQaDocuments(coupleId)
  const documents = documentsQuery.data?.items ?? []
  const [urlOpen, setUrlOpen] = useState(false)
  const [uploading, setUploading] = useState(false)

  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.loveQa.documents() })

  const urlForm = useForm({
    initialValues: { sourceUrl: '', title: '' },
    rules: {
      sourceUrl: {
        required: '请输入网页地址',
        validate: (value) =>
          /^https?:\/\//i.test(value) ? undefined : '请输入以 http(s) 开头的地址',
      },
    },
    onSubmit: async (values) => {
      unwrap(
        await postLoveQaIngestUrl({
          sourceUrl: values.sourceUrl.trim(),
          title: values.title.trim() || undefined,
          coupleId: coupleId ?? undefined,
        }),
        '入库失败',
      )
      toast.success('已开始抓取并入库')
      setUrlOpen(false)
      await invalidate()
    },
  })

  const remove = useMutation({
    mutationFn: async (documentId: string) =>
      unwrap(await deleteLoveQaDocument(documentId), '删除失败'),
    onSuccess: async () => {
      toast.success('已删除文档')
      await invalidate()
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : '删除失败'),
  })

  const reingest = useMutation({
    mutationFn: async (documentId: string) =>
      unwrap(await postLoveQaReingest(documentId), '重入库失败'),
    onSuccess: async () => {
      toast.success('已触发重新入库')
      await invalidate()
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : '重入库失败'),
  })

  const onPickFile = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      if (coupleId) formData.append('coupleId', coupleId)
      unwrap(await postLoveQaIngestFile(formData), '上传失败')
      toast.success('已上传并开始入库')
      await invalidate()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '上传失败')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-body font-medium text-ink">知识库 · {documents.length}</h3>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="flex min-h-11 items-center gap-1 rounded-chip px-2 text-caption text-brand-deep hover:bg-softPink disabled:opacity-50"
          >
            {uploading ? <Spinner size={12} /> : <Icon name="upload" size={14} />}
            上传
          </button>
          <button
            type="button"
            onClick={() => setUrlOpen(true)}
            className="flex min-h-11 items-center gap-1 rounded-chip px-2 text-caption text-brand-deep hover:bg-softPink"
          >
            <Icon name="paperclip" size={14} />
            网址
          </button>
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept=".txt,.md,.pdf,.docx"
        className="sr-only"
        onChange={(event) => void onPickFile(event.target.files?.[0])}
      />

      {documentsQuery.isPending ? (
        <p className="flex items-center gap-2 text-caption text-secondary">
          <Spinner size={12} /> 加载知识库…
        </p>
      ) : documents.length === 0 ? (
        <p className="text-caption text-muted">
          还没有资料。上传你们写过的文字或网页，小满回答时会参考它们。
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {documents.map((document) => (
            <li key={document.documentId} className="rounded-input bg-softPink px-3 py-2">
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 flex-1 truncate text-caption font-medium text-ink">
                  {document.title || document.sourceUrl || '未命名资料'}
                </p>
                <span className="shrink-0 text-caption text-muted">{document.status}</span>
              </div>
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="text-caption text-muted">
                  {document.chunkCount} 片段 · {formatRelativeDate(document.createdAt)}
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => reingest.mutate(document.documentId)}
                    className="text-caption text-brand-deep hover:text-ink"
                  >
                    重入库
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await confirm({
                        title: '删除这份资料？',
                        content: '对应的向量片段也会一起删除。',
                        confirmText: '删除',
                        danger: true,
                      })
                      if (ok) remove.mutate(document.documentId)
                    }}
                    className="text-caption text-muted hover:text-error"
                  >
                    删除
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={urlOpen}
        onClose={() => setUrlOpen(false)}
        title="从网页导入"
        footer={
          <>
            <Button variant="ghost" onClick={() => setUrlOpen(false)}>
              取消
            </Button>
            <Button onClick={() => void urlForm.handleSubmit()} loading={urlForm.isSubmitting}>
              导入
            </Button>
          </>
        }
      >
        <Form onSubmit={urlForm.handleSubmit} noValidate>
          <Field label="网页地址" htmlFor="ingest-url" required error={urlForm.errors.sourceUrl}>
            <Input
              id="ingest-url"
              placeholder="https://…"
              {...urlForm.getInputProps('sourceUrl')}
              invalid={Boolean(urlForm.errors.sourceUrl)}
            />
          </Field>
          <Field label="标题（可选）" htmlFor="ingest-title">
            <Input
              id="ingest-title"
              placeholder="便于识别的名称"
              {...urlForm.getInputProps('title')}
            />
          </Field>
          {urlForm.submitError ? (
            <p className="text-caption text-error">{urlForm.submitError}</p>
          ) : null}
        </Form>
      </Modal>
    </div>
  )
}

export default KnowledgePanel
