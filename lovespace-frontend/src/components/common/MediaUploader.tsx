import { useRef, useState } from 'react'
import { Spinner } from '../ui/Spinner'
import { Modal } from '../ui/Modal'
import { Icon } from './Icon'
import { useToast } from '../ui/Toast'
import { cx } from '../../lib/cx'
import { resolveMediaUrl } from '../../utils/mediaUrl'
import { isTimelineVideoUrl } from '../../utils/timelineMedia'

export type UploadTaskOptions = {
  signal: AbortSignal
  onProgress: (percent: number) => void
}

export type MediaUploaderProps = {
  value: string[]
  onChange: (urls: string[]) => void
  /** 单文件上传实现（时间轴 / 相册各自注入）；signal 需透传给分片上传以支持取消 */
  upload: (file: File, options: UploadTaskOptions) => Promise<string>
  validate?: (file: File) => string | null
  accept?: string
  maxCount?: number
  multiple?: boolean
  label?: string
  hint?: string
  className?: string
}

type Pending = { id: number; name: string; percent: number; controller: AbortController }

/**
 * 统一上传入口（替代 UploadButton / antd Upload）：
 * 串行上传避免带宽争抢，单文件可取消并显示百分比；失败逐条提示且不影响其它文件。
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

  const updatePending = (id: number, patch: Partial<Pending>) =>
    setPending((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)))

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return
    const list = Array.from(files).slice(0, remaining)
    if (files.length > remaining) toast.warning(`最多还能添加 ${remaining} 个文件`)

    for (const file of list) {
      const error = validate?.(file)
      if (error) {
        toast.error(error)
        continue
      }
      const id = Date.now() + Math.random()
      const controller = new AbortController()
      setPending((prev) => [...prev, { id, name: file.name, percent: 0, controller }])
      try {
        const url = await upload(file, {
          signal: controller.signal,
          onProgress: (percent) => updatePending(id, { percent }),
        })
        onChange([...value, url])
      } catch (err) {
        if ((err as Error).name === 'AbortError') toast.info(`${file.name} 已取消`)
        else toast.error(err instanceof Error ? err.message : `${file.name} 上传失败`)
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
            className="relative flex aspect-square flex-col items-center justify-center gap-2 rounded-image border border-dashed border-subtle bg-softPink px-2 text-caption text-secondary"
          >
            <Spinner size={16} className="text-brand" />
            <span className="max-w-full truncate">{item.name}</span>
            <span className="text-brand-deep">{item.percent}%</span>
            <button
              type="button"
              onClick={() => item.controller.abort()}
              className="mt-1 rounded-chip px-2 py-0.5 text-caption text-muted hover:text-error"
            >
              取消
            </button>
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
