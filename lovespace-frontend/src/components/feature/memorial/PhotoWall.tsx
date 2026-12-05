import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { Modal } from '../../ui/Modal'
import { Icon } from '../../common/Icon'
import { cx } from '../../../lib/cx'
import { resolveMediaUrl } from '../../../utils/mediaUrl'
import { isTimelineVideoUrl } from '../../../utils/timelineMedia'
import { formatShortDate } from '../../../lib/format'
import { parseLocation, locationText } from '../../../utils/timelineFields'
import type { AlbumPhoto } from '../../../services/album'

export type PhotoWallProps = {
  photos: AlbumPhoto[]
  className?: string
}

/** 交替倾斜角：避免横平竖直的单调感，hover 时回正 */
const TILT = ['-2.4deg', '1.8deg', '-1.2deg', '2.2deg', '0.8deg', '-1.8deg', '1.4deg', '-0.6deg']

function captionOf(photo: AlbumPhoto): string {
  if (photo.description?.trim()) return photo.description
  if (photo.takenDate) return `摄于 ${formatShortDate(photo.takenDate)}`
  return '这一天的小美好'
}

/** 地点沿用时间轴的 location_json 结构（{name, lat, lng}），无地名时回退经纬度 */
function locationOf(photo: AlbumPhoto): string | null {
  return locationText(parseLocation(photo.locationJson))
}

/**
 * 画板 08 · 情侣纪念日照片墙：
 * CSS columns 瀠布流 + 拍立得卡片交替倾斜，逐张错落浮现；
 * 每张照片展示描述 / 拍摄日期 / 收藏标记，点击进灯箱（支持左右切换）。
 */
export function PhotoWall({ photos, className }: PhotoWallProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const active = activeIndex != null && activeIndex < photos.length ? photos[activeIndex] : null

  // 灯箱打开时支持 ←/→ 切换
  useEffect(() => {
    if (activeIndex == null) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft')
        setActiveIndex((i) => (i == null ? i : (i - 1 + photos.length) % photos.length))
      if (event.key === 'ArrowRight')
        setActiveIndex((i) => (i == null ? i : (i + 1) % photos.length))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeIndex, photos.length])

  if (photos.length === 0) return null

  return (
    <>
      <ul className={cx('columns-3 gap-6 xl:columns-4', className)}>
        {photos.map((photo, index) => {
          const src = resolveMediaUrl(photo.thumbnailUrl || photo.imageUrl)
          const video = isTimelineVideoUrl(photo.imageUrl)
          const location = locationOf(photo)
          return (
            <li
              key={photo.id}
              className="mb-6 break-inside-avoid animate-wall-in"
              style={{ animationDelay: `${Math.min(index, 8) * 90}ms` }}
            >
              <button
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`查看照片：${captionOf(photo)}`}
                style={{ '--tilt': TILT[index % TILT.length] } as CSSProperties}
                className={cx(
                  'group relative block w-full rounded-image border border-subtle bg-surface p-2.5 pb-1.5 shadow-card',
                  'rotate-[var(--tilt)] transition-all duration-300 ease-out',
                  'hover:z-10 hover:-translate-y-1.5 hover:rotate-0 hover:scale-[1.02]',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                )}
              >
                <span className="relative block overflow-hidden rounded-image bg-softPink">
                  {video ? (
                    <span className="flex aspect-[4/3] items-center justify-center text-brand">
                      <Icon name="play" size={28} />
                    </span>
                  ) : (
                    <img
                      src={src}
                      alt={captionOf(photo)}
                      loading="lazy"
                      className="w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                  )}
                  {photo.isFavorite ? (
                    <span className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-surface text-brand shadow-card">
                      <Icon name="heart" size={14} />
                    </span>
                  ) : null}
                </span>
                <span className="block px-1 pb-1.5 pt-2 text-left">
                  <span className="line-clamp-2 text-caption leading-[18px] text-secondary">
                    {captionOf(photo)}
                  </span>
                  {photo.takenDate || location ? (
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-caption text-muted">
                      {photo.takenDate ? (
                        <span className="flex items-center gap-1">
                          <Icon name="calendar" size={12} />
                          {formatShortDate(photo.takenDate)}
                        </span>
                      ) : null}
                      {location ? (
                        <span className="flex items-center gap-1">
                          <Icon name="pin" size={12} />
                          {location}
                        </span>
                      ) : null}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <Modal
        open={activeIndex != null}
        onClose={() => setActiveIndex(null)}
        width={880}
        title="回忆"
        footer={
          activeIndex != null ? (
            <div className="flex w-full items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((i) => (i == null ? i : (i - 1 + photos.length) % photos.length))
                }
                aria-label="上一张"
                className="flex min-h-11 min-w-11 items-center justify-center rounded-chip text-secondary hover:bg-softPink hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <Icon name="arrowLeft" size={18} />
              </button>
              <span className="font-numeral text-body text-muted">
                {activeIndex + 1} / {photos.length}
              </span>
              <button
                type="button"
                onClick={() => setActiveIndex((i) => (i == null ? i : (i + 1) % photos.length))}
                aria-label="下一张"
                className="flex min-h-11 min-w-11 items-center justify-center rounded-chip text-secondary hover:bg-softPink hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <Icon name="arrowRight" size={18} />
              </button>
            </div>
          ) : null
        }
      >
        {active ? (
          <figure className="flex flex-col gap-4">
            {isTimelineVideoUrl(active.imageUrl) ? (
              <video
                src={resolveMediaUrl(active.imageUrl)}
                controls
                playsInline
                className="max-h-[64vh] w-full rounded-image"
              />
            ) : (
              <img
                src={resolveMediaUrl(active.imageUrl)}
                alt={captionOf(active)}
                className="max-h-[64vh] w-full rounded-image object-contain"
              />
            )}
            <figcaption className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-4">
                <p className="text-body text-secondary">{captionOf(active)}</p>
                {active.isFavorite ? (
                  <span className="flex items-center gap-1.5 text-caption text-brand">
                    <Icon name="heart" size={14} />
                    最爱
                  </span>
                ) : null}
              </div>
              {active.takenDate || locationOf(active) ? (
                <div className="flex flex-wrap items-center gap-3 text-caption text-muted">
                  {active.takenDate ? (
                    <span className="flex items-center gap-1">
                      <Icon name="calendar" size={12} />
                      {formatShortDate(active.takenDate)}
                    </span>
                  ) : null}
                  {locationOf(active) ? (
                    <span className="flex items-center gap-1">
                      <Icon name="pin" size={12} />
                      {locationOf(active)}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </figcaption>
          </figure>
        ) : null}
      </Modal>
    </>
  )
}

export default PhotoWall
