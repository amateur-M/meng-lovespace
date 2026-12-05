import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../../common/Icon'
import { cx } from '../../../lib/cx'
import { resolveMediaUrl } from '../../../utils/mediaUrl'
import { formatShortDate } from '../../../lib/format'
import { parseLocation, locationText } from '../../../utils/timelineFields'
import type { AlbumPhoto } from '../../../services/album'

export type PhotoCarouselProps = {
  photos: AlbumPhoto[]
  /** 轮播来源相册（提供跳转链接与标题） */
  albumId: string
  albumName?: string
  className?: string
}

const AUTO_PLAY_MS = 4000

function captionOf(photo: AlbumPhoto): string {
  return (
    photo.description?.trim() || (photo.takenDate ? `摄于 ${formatShortDate(photo.takenDate)}` : '')
  )
}

/** 地点沿用时间轴的 location_json 结构（{name, lat, lng}） */
function locationOf(photo: AlbumPhoto): string | null {
  return locationText(parseLocation(photo.locationJson))
}

/**
 * 画板 04 · 相册首页「最近回忆」轮播：
 * 大图淡入切换 + 缩放微动效，4s 自动播放（悬停暂停），圆点与箭头可控，
 * 每张展示描述/拍摄日期，点击进入来源相册。
 */
export function PhotoCarousel({ photos, albumId, albumName, className }: PhotoCarouselProps) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const timerRef = useRef<number | null>(null)
  const count = photos.length

  useEffect(() => {
    if (paused || count <= 1) return
    timerRef.current = window.setInterval(
      () => setIndex((prev) => (prev + 1) % count),
      AUTO_PLAY_MS,
    )
    return () => {
      if (timerRef.current != null) window.clearInterval(timerRef.current)
    }
  }, [paused, count])

  if (count === 0) return null

  const shift = (offset: number) => setIndex((prev) => (prev + offset + count) % count)
  const current = photos[index]
  const caption = captionOf(current)
  const location = locationOf(current)
  const showOverlay = Boolean(caption || current.takenDate || location)

  return (
    <div
      className={cx('group/carousel relative', className)}
      role="region"
      aria-roledescription="轮播"
      aria-label="最近回忆"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <Link
        to={`/album/${albumId}`}
        aria-label={`查看相册「${albumName ?? ''}」`}
        className="focus-visible:outline-none"
      >
        <div className="relative h-80 w-full overflow-hidden rounded-card border border-subtle bg-softPink shadow-card">
          {photos.map((photo, i) => {
            const activeSlide = i === index
            return (
              <img
                key={photo.id}
                src={resolveMediaUrl(photo.imageUrl)}
                alt={captionOf(photo)}
                loading={i === 0 ? 'eager' : 'lazy'}
                aria-hidden={!activeSlide}
                className={cx(
                  'absolute inset-0 h-full w-full object-cover transition-all duration-700 ease-out',
                  activeSlide ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0',
                )}
              />
            )
          })}

          {/* 描述浮层：照片故事、拍摄日期与地点 */}
          {showOverlay ? (
            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center gap-2">
              {caption ? (
                <span className="max-w-[70%] truncate rounded-chip bg-ink/55 px-4 py-1.5 text-caption text-surface backdrop-blur-[2px]">
                  {caption}
                </span>
              ) : null}
              {current.takenDate ? (
                <span className="rounded-chip bg-ink/55 px-3 py-1.5 font-numeral text-caption text-surface">
                  {formatShortDate(current.takenDate)}
                </span>
              ) : null}
              {location ? (
                <span className="flex items-center gap-1 rounded-chip bg-ink/55 px-3 py-1.5 text-caption text-surface">
                  <Icon name="pin" size={12} />
                  {location}
                </span>
              ) : null}
            </div>
          ) : null}
          <span className="absolute right-4 top-4 rounded-chip bg-ink/55 px-3 py-1.5 text-caption text-surface">
            {albumName || '相册'}
          </span>
        </div>
      </Link>

      {count > 1 ? (
        <>
          <button
            type="button"
            aria-label="上一张"
            onClick={() => shift(-1)}
            className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 text-ink shadow-card opacity-0 transition-opacity duration-200 hover:bg-surface focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand group-hover/carousel:opacity-100"
          >
            <Icon name="arrowLeft" size={18} />
          </button>
          <button
            type="button"
            aria-label="下一张"
            onClick={() => shift(1)}
            className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 text-ink shadow-card opacity-0 transition-opacity duration-200 hover:bg-surface focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand group-hover/carousel:opacity-100"
          >
            <Icon name="arrowRight" size={18} />
          </button>
          <div className="absolute bottom-4 right-4 flex items-center gap-1.5">
            {photos.map((photo, i) => (
              <button
                key={photo.id}
                type="button"
                aria-label={`第 ${i + 1} 张`}
                aria-current={i === index}
                onClick={() => setIndex(i)}
                className={cx(
                  'h-2 rounded-chip transition-all duration-300',
                  i === index ? 'w-6 bg-surface' : 'w-2 bg-surface/50 hover:bg-surface/80',
                )}
              />
            ))}
          </div>
        </>
      ) : null}
    </div>
  )
}

export default PhotoCarousel
