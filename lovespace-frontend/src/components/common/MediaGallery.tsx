import { useState } from 'react'
import { Modal } from '../ui/Modal'
import { Icon } from './Icon'
import { cx } from '../../lib/cx'
import { resolveMediaUrl } from '../../utils/mediaUrl'
import { isTimelineVideoUrl } from '../../utils/timelineMedia'
import { EmptyState } from '../ui/EmptyState'

export type MediaGalleryProps = {
  urls: string[]
  /** 每行张数，默认 3 */
  columns?: 2 | 3 | 4
  className?: string
  emptyText?: string
}

const columnClass = {
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
}

/** 图片 / 视频网格 + 灯箱预览（时间轴、相册、纪念日照片墙共用） */
export function MediaGallery({
  urls,
  columns = 3,
  className,
  emptyText = '这里还没有照片',
}: MediaGalleryProps) {
  const [active, setActive] = useState<string | null>(null)

  if (urls.length === 0) {
    return <EmptyState icon="image" title={emptyText} />
  }

  return (
    <>
      <ul className={cx('grid gap-3', columnClass[columns], className)}>
        {urls.map((url) => {
          const video = isTimelineVideoUrl(url)
          return (
            <li key={url}>
              <button
                type="button"
                onClick={() => setActive(resolveMediaUrl(url))}
                className="group relative block aspect-square w-full overflow-hidden rounded-image border border-subtle bg-softPink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                aria-label={video ? '播放视频' : '查看大图'}
              >
                {video ? (
                  <span className="flex h-full items-center justify-center text-brand">
                    <Icon name="play" size={24} />
                  </span>
                ) : (
                  <img
                    src={resolveMediaUrl(url)}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                  />
                )}
              </button>
            </li>
          )
        })}
      </ul>

      <Modal open={Boolean(active)} onClose={() => setActive(null)} width={880} title="预览">
        {active ? (
          isTimelineVideoUrl(active) ? (
            <video
              src={active}
              controls
              playsInline
              className="max-h-[72vh] w-full rounded-input"
            />
          ) : (
            <img src={active} alt="" className="max-h-[72vh] w-full rounded-input object-contain" />
          )
        ) : null}
      </Modal>
    </>
  )
}

export default MediaGallery
