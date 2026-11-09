import dayjs from 'dayjs'
import { Icon } from '../../common/Icon'
import { Tag } from '../../ui/Tag'
import { MediaGallery } from '../../common/MediaGallery'
import { RecordSocial } from './RecordSocial'
import { useAuthStore } from '../../../stores/authStore'
import type { LoveRecord } from '../../../services/timeline'
import { VISIBILITY_SELF } from '../../../services/timeline'
import { moodLabel } from '../../../utils/mood'
import { parseStringArray, parseLocation, locationText } from '../../../utils/timelineFields'

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export type TimelineItemProps = {
  record: LoveRecord
  coupleId: string
  authorName: string
  onEdit: (record: LoveRecord) => void
  onDelete: (record: LoveRecord) => void
}

/** 画板 03：左侧日期 + 右侧白卡（正文 / 媒体 / 互动） */
export function TimelineItem({
  record,
  coupleId,
  authorName,
  onEdit,
  onDelete,
}: TimelineItemProps) {
  const me = useAuthStore((s) => s.user)
  const images = parseStringArray(record.imagesJson)
  const tags = parseStringArray(record.tagsJson)
  const location = locationText(parseLocation(record.locationJson))
  const date = dayjs(record.recordDate)
  const isAuthor = record.authorId === me?.id

  return (
    <article className="flex gap-6">
      <div className="w-20 shrink-0 pt-2 text-right">
        <p className="text-body font-semibold text-ink">
          {date.isValid() ? date.format('M 月 D 日') : record.recordDate}
        </p>
        <p className="mt-1 text-caption text-muted">{date.isValid() ? WEEKDAYS[date.day()] : ''}</p>
        <p className="text-caption text-muted">{moodLabel(record.mood)}</p>
      </div>

      <div className="min-w-0 flex-1 rounded-card border border-subtle bg-surface p-card shadow-card">
        <div className="flex items-start gap-3">
          <p className="min-w-0 flex-1 whitespace-pre-wrap text-body leading-relaxed text-ink">
            {record.content || '（无正文）'}
          </p>
          {record.visibility === VISIBILITY_SELF ? (
            <Tag tone="neutral" className="min-h-7 shrink-0 px-2 text-caption">
              仅自己
            </Tag>
          ) : null}
        </div>

        {location ? (
          <p className="mt-2 flex items-center gap-1 text-caption text-muted">
            <Icon name="profile" size={14} />
            {location}
          </p>
        ) : null}

        {tags.length > 0 ? (
          <ul className="mt-2 flex flex-wrap gap-2">
            {tags.map((tag) => (
              <li key={tag}>
                <Tag tone="neutral" className="min-h-7 px-3 text-caption">
                  #{tag}
                </Tag>
              </li>
            ))}
          </ul>
        ) : null}

        {images.length > 0 ? (
          <div className="mt-4">
            <MediaGallery urls={images} columns={images.length === 1 ? 2 : 3} />
          </div>
        ) : null}

        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-caption text-muted">
            {authorName} 发布 · {dayjs(record.createdAt ?? record.recordDate).format('HH:mm')}
          </p>
          {isAuthor ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onEdit(record)}
                className="flex min-h-11 items-center gap-1 rounded-chip px-3 text-caption text-secondary hover:bg-softPink hover:text-ink"
              >
                <Icon name="edit" size={14} />
                编辑
              </button>
              <button
                type="button"
                onClick={() => onDelete(record)}
                className="flex min-h-11 items-center gap-1 rounded-chip px-3 text-caption text-secondary hover:bg-softPink hover:text-error"
              >
                <Icon name="trash" size={14} />
                删除
              </button>
            </div>
          ) : null}
        </div>

        <RecordSocial record={record} coupleId={coupleId} />
      </div>
    </article>
  )
}

export default TimelineItem
