import { useRef, useState } from 'react'
import { Spinner } from '../ui/Spinner'
import { Modal } from '../ui/Modal'
import { Icon } from './Icon'
import { useToast } from '../ui/Toast'
import { cx } from '../../lib/cx'
import { resolveMediaUrl } from '../../utils/mediaUrl'
import { isTimelineVideoUrl } from '../../utils/timelineMedia'

export type MediaUploaderProps = {
  value: string[]
  onChange: (urls: string[]) => void
  /** 单文件上传实现（时间轴 / 相册 / 头像各自注入，统一进度与错误处理） */
  upload: (file: File) => Promise<string>
  validate?: (file: File) => string | null
  accept?: string
  maxCount?: number
  multiple?: boolean
  label?: string
  hint?: string
  className?: string
}

type Pending = { id: number; name: string }

/**
 * 统一上传入口（替代 UploadButton / antd Upload）：
 * 每次选择文件后串行上传（避免并发占用带宽），失败逐条提示且不阻塞其它文件。
 */
export function MediaUploader({
  value,
  onChange,
  upload,
  validate,
  accept = 'image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime',
  maxCount = 9,
  multiple = true,
  label = '添加照片 / 视频',
  hint,
  className,
}: MediaUploaderProps) {
  const toast = useToast()
  const inputRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Pending[]>([])
  const [preview, setPreview] = useState<string | null>(null)

  const remaining = maxCount - value.length
  const canAdd = remaining > 0

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return
    const list = Array.from(files).slice(0, remaining)
    if (files.length > remaining) {
      toast.warning(`最多还能添加 ${remaining} 个文件`)
    }

    for (const file of list) {
      const error = validate?.(file)
      if (error) {
        toast.error(error)
        continue
      }
      const id = Date.now() + Math.random()
      setPending((prev) => [...prev, { id, name: file.name }])
      try {
        const url = await upload(file)
        onChange([...value, url])
      } catch (err) {
        toast.error(err instanceof Error ? err.message : `${file.name} 上传失败`)
      } finally {
        setPending((prev) => prev.filter((item) => item.id !== id))
      }
    }
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className={cx('flex flex-col gap-3', className)}>
      <div className="grid grid-cols-4 gap-3">
        {value.map((url) => {
          const video = isTimelineVideoUrl(url)
          return (
            <div
              key={url}
              className="group relative aspect-square overflow-hidden rounded-image border border-subtle bg-softPink"
            >
              <button
                type="button"
                onClick={() => setPreview(resolveMediaUrl(url))}
                className="flex h-full w-full items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                aria-label={video ? '预览视频' : '预览图片'}
              >
                {video ? (
                  <Icon name="play" size={22} className="text-brand" />
                ) : (
                  <img
                    src={resolveMediaUrl(url)}
                    alt=""
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                )}
              </button>
              <button
                type="button"
                onClick={() => onChange(value.filter((item) => item !== url))}
                aria-label="移除"
                className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-chip bg-surface/90 text-secondary hover:text-error"
              >
                <Icon name="close" size={14} />
              </button>
            </div>
          )
        })}

        {pending.map((item) => (
          <div
            key={item.id}
            className="flex aspect-square flex-col items-center justify-center gap-2 rounded-image border border-dashed border-subtle bg-softPink text-caption text-secondary"
          >
            <Spinner size={18} className="text-brand" />
            <span className="max-w-full truncate px-2">{item.name}</span>
          </div>
        ))}

        {canAdd ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex aspect-square flex-col items-center justify-center gap-2 rounded-image border border-dashed border-subtle bg-surface text-caption text-secondary hover:border-brand hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <Icon name="plus" size={20} />
            {label}
          </button>
        ) : null}
      </div>

      {hint ? <p className="text-caption text-muted">{hint}</p> : null}

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(event) => void onFiles(event.target.files)}
      />

      <Modal open={Boolean(preview)} onClose={() => setPreview(null)} width={760} title="预览">
        {preview ? (
          isTimelineVideoUrl(preview) ? (
            <video
              src={preview}
              controls
              playsInline
              className="max-h-[70vh] w-full rounded-input"
            />
          ) : (
            <img
              src={preview}
              alt=""
              className="max-h-[70vh] w-full rounded-input object-contain"
            />
          )
        ) : null}
      </Modal>
    </div>
  )
}

export default MediaUploader
