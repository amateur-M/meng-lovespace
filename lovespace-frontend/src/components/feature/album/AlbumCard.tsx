import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../../common/Icon'
import { Modal } from '../../ui/Modal'
import { Button } from '../../ui/Button'
import { Input } from '../../ui/Input'
import { Field } from '../../ui/Field'
import { Form } from '../../ui/Form'
import { useToast } from '../../ui/Toast'
import { useForm } from '../../../hooks/useForm'
import type { Album } from '../../../services/album'
import { formatDate } from '../../../lib/format'
import { resolveMediaUrl } from '../../../utils/mediaUrl'

export type AlbumCardProps = {
  album: Album
  onRename: (name: string) => Promise<void>
}

/** 画板 04：相册封面卡（20px 图片圆角 + 24px 卡片圆角） */
export function AlbumCard({ album, onRename }: AlbumCardProps) {
  const toast = useToast()
  const [renameOpen, setRenameOpen] = useState(false)

  const form = useForm({
    initialValues: { name: album.name },
    rules: { name: { required: '请输入相册名称', max: 40 } },
    onSubmit: async (values) => {
      await onRename(values.name.trim())
      toast.success('相册名称已更新')
      setRenameOpen(false)
    },
  })

  return (
    <article className="group overflow-hidden rounded-card border border-subtle bg-surface shadow-card">
      <Link
        to={`/album/${album.id}`}
        className="relative block aspect-[4/3] w-full overflow-hidden rounded-t-card bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        {album.coverImageUrl ? (
          <img
            src={resolveMediaUrl(album.coverImageUrl)}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <span className="flex h-full items-center justify-center text-brand">
            <Icon name="album" size={40} />
          </span>
        )}
        <span className="absolute bottom-3 left-3 rounded-chip bg-surface px-3 py-1 text-caption text-secondary">
          {formatDate(album.createdAt, 'YYYY.MM')}
        </span>
      </Link>

      <div className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <h3 className="truncate text-cardTitle text-ink">{album.name}</h3>
          <p className="mt-1 text-caption text-muted">
            {formatDate(album.createdAt, 'YYYY 年 M 月')} 创建
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRenameOpen(true)}
          aria-label="重命名相册"
          className="flex min-h-11 min-w-11 items-center justify-center rounded-input text-muted hover:bg-softPink hover:text-brand-deep"
        >
          <Icon name="edit" size={16} />
        </button>
      </div>

      <Modal
        open={renameOpen}
        onClose={() => setRenameOpen(false)}
        title="重命名相册"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRenameOpen(false)}>
              取消
            </Button>
            <Button onClick={() => void form.handleSubmit()} loading={form.isSubmitting}>
              保存
            </Button>
          </>
        }
      >
        <Form onSubmit={form.handleSubmit} noValidate>
          <Field label="相册名称" htmlFor="album-name" required error={form.errors.name}>
            <Input
              id="album-name"
              maxLength={40}
              {...form.getInputProps('name')}
              invalid={Boolean(form.errors.name)}
            />
          </Field>
          {form.submitError ? <p className="text-caption text-error">{form.submitError}</p> : null}
        </Form>
      </Modal>
    </article>
  )
}

export default AlbumCard
