import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Modal } from '../../ui/Modal'
import { Button } from '../../ui/Button'
import { Input } from '../../ui/Input'
import { Field } from '../../ui/Field'
import { Form } from '../../ui/Form'
import { DatePicker } from '../../ui/DatePicker'
import { Icon } from '../../common/Icon'
import { useToast } from '../../ui/Toast'
import { useConfirm } from '../../common/ConfirmDialog'
import { useForm } from '../../../hooks/useForm'
import { deleteAlbumPhoto, setAlbumPhotoFavorite, updateAlbumPhoto } from '../../../services/album'
import type { AlbumPhoto } from '../../../services/album'
import { unwrap } from '../../../lib/api'
import { formatDate } from '../../../lib/format'
import { toInputDateValue } from '../../../lib/date'
import { parseLocation, locationText } from '../../../utils/timelineFields'
import { resolveMediaUrl } from '../../../utils/mediaUrl'
import { cx } from '../../../lib/cx'

export type PhotoViewerProps = {
  albumId: string
  photos: AlbumPhoto[]
  index: number
  onIndexChange: (index: number) => void
  onClose: () => void
  /** 进入时自动播放（画板 05「播放幻灯片」） */
  slideshow?: boolean
}

/** 画板 05：大图查看 + 上一张/下一张 + 收藏 + 编辑信息（D6 表单，不改端点） */
export function PhotoViewer({ photos, index, slideshow = false, ...rest }: PhotoViewerProps) {
  const photo = photos[index]
  // playing 提升到外层：面板按照片 key 重挂载，播放/暂停状态不随切图丢失
  const [playing, setPlaying] = useState(slideshow)
  useEffect(() => {
    if (slideshow) setPlaying(true)
  }, [slideshow])
  if (!photo) return null
  // key 保证切换照片时表单重新初始化，无需在 effect 中 reset
  return (
    <PhotoViewerPanel
      key={photo.id}
      photo={photo}
      photos={photos}
      index={index}
      playing={playing}
      onTogglePlaying={() => setPlaying((prev) => !prev)}
      {...rest}
    />
  )
}

function PhotoViewerPanel({
  albumId,
  photos,
  index,
  photo,
  onIndexChange,
  onClose,
  playing,
  onTogglePlaying,
}: PhotoViewerProps & {
  photo: AlbumPhoto
  playing: boolean
  onTogglePlaying: () => void
}) {
  const toast = useToast()
  const confirm = useConfirm()
  const queryClient = useQueryClient()

  const editForm = useForm({
    initialValues: {
      description: photo.description ?? '',
      takenDate: toInputDateValue(photo.takenDate),
      locationName: parseLocation(photo.locationJson)?.name ?? '',
    },
    rules: { description: { max: 200 }, locationName: { max: 100 } },
    onSubmit: async (values) => {
      unwrap(
        await updateAlbumPhoto(albumId, photo.id, {
          description: values.description.trim() || null,
          takenDate: values.takenDate || null,
          locationJson: values.locationName.trim()
            ? JSON.stringify({ name: values.locationName.trim() })
            : null,
        }),
        '保存失败',
      )
      toast.success('照片信息已更新')
      await queryClient.invalidateQueries({ queryKey: ['album', 'photos', albumId] })
    },
  })

  const favoriteMutation = useMutation({
    mutationFn: async (next: boolean) =>
      unwrap(await setAlbumPhotoFavorite(albumId, photo.id, next), '操作失败'),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['album', 'photos', albumId] }),
    onError: (error) => toast.error(error instanceof Error ? error.message : '操作失败'),
  })

  const deleteMutation = useMutation({
    mutationFn: async () => unwrap(await deleteAlbumPhoto(albumId, photo.id), '删除失败'),
    onSuccess: async () => {
      toast.success('已删除')
      await queryClient.invalidateQueries({ queryKey: ['album', 'photos', albumId] })
      if (photos.length <= 1) onClose()
      else onIndexChange(Math.max(0, index - 1))
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : '删除失败'),
  })

  useEffect(() => {
    if (!playing || photos.length <= 1) return
    const timer = window.setInterval(() => onIndexChange((index + 1) % photos.length), 3500)
    return () => window.clearInterval(timer)
  }, [playing, index, photos.length, onIndexChange])

  const liked = photo.isFavorite === 1
  const locationLabel = locationText(parseLocation(photo.locationJson))

  const onDelete = async () => {
    const ok = await confirm({
      title: '删除这张照片？',
      content: '删除后无法恢复。',
      confirmText: '删除',
      danger: true,
    })
    if (ok) deleteMutation.mutate()
  }

  // 幻灯片播放中：只展示大图（点击图片可暂停），隐藏标题、编辑信息与操作行
  if (playing) {
    return (
      <Modal open onClose={onClose} width={960}>
        <div className="relative overflow-hidden rounded-image bg-softPink">
          <img
            src={resolveMediaUrl(photo.imageUrl)}
            alt={photo.description ?? ''}
            onClick={onTogglePlaying}
            className="h-[68vh] w-full cursor-pointer object-contain"
            aria-label="点击暂停幻灯片"
          />
          {photos.length > 1 ? (
            <>
              <button
                type="button"
                aria-label="上一张"
                onClick={() => onIndexChange((index - 1 + photos.length) % photos.length)}
                className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-chip bg-surface text-ink shadow-card hover:bg-softPink"
              >
                <Icon name="arrowLeft" size={18} />
              </button>
              <button
                type="button"
                aria-label="下一张"
                onClick={() => onIndexChange((index + 1) % photos.length)}
                className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-chip bg-surface text-ink shadow-card hover:bg-softPink"
              >
                <Icon name="arrowRight" size={18} />
              </button>
              <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-3">
                <button
                  type="button"
                  onClick={onTogglePlaying}
                  className="flex min-h-9 items-center rounded-chip bg-surface/90 px-4 text-caption font-medium text-ink shadow-card hover:bg-surface"
                >
                  暂停
                </button>
                <span className="rounded-chip bg-ink/55 px-3 py-1 font-numeral text-caption text-surface">
                  {index + 1} / {photos.length}
                </span>
              </div>
            </>
          ) : null}
        </div>
      </Modal>
    )
  }

  return (
    <Modal open onClose={onClose} width={960} title="照片">
      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2">
          {/* 固定高度容器：弹窗尺寸不随照片宽高比变化 */}
          <div className="relative h-[56vh] overflow-hidden rounded-image bg-softPink">
            <img
              src={resolveMediaUrl(photo.imageUrl)}
              alt={photo.description ?? ''}
              className="h-full w-full object-contain"
            />
            {photos.length > 1 ? (
              <>
                <button
                  type="button"
                  aria-label="上一张"
                  onClick={() => onIndexChange((index - 1 + photos.length) % photos.length)}
                  className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-chip bg-surface text-ink shadow-card hover:bg-softPink"
                >
                  <Icon name="arrowLeft" size={18} />
                </button>
                <button
                  type="button"
                  aria-label="下一张"
                  onClick={() => onIndexChange((index + 1) % photos.length)}
                  className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-chip bg-surface text-ink shadow-card hover:bg-softPink"
                >
                  <Icon name="arrowRight" size={18} />
                </button>
              </>
            ) : null}
          </div>

          <div className="mt-3 flex items-center justify-between">
            <p className="flex flex-wrap items-center gap-x-2 text-caption text-secondary">
              <span className="font-numeral">
                {index + 1} / {photos.length}
              </span>
              {photo.takenDate ? <span>· 拍摄于 {formatDate(photo.takenDate)}</span> : null}
              {locationLabel ? (
                <span className="flex items-center gap-1 text-brand-deep">
                  <Icon name="pin" size={12} />
                  {locationLabel}
                </span>
              ) : null}
            </p>
            <div className="flex items-center gap-1">
              {photos.length > 1 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onTogglePlaying}
                  icon={<Icon name="play" size={14} />}
                >
                  {playing ? '暂停幻灯片' : '播放幻灯片'}
                </Button>
              ) : null}
              <button
                type="button"
                onClick={() => favoriteMutation.mutate(!liked)}
                aria-pressed={liked}
                className={cx(
                  'flex min-h-11 items-center gap-1 rounded-chip px-3 text-caption',
                  liked ? 'text-brand-deep' : 'text-secondary hover:bg-softPink',
                )}
              >
                <Icon name="star" size={16} />
                {liked ? '已收藏' : '收藏'}
              </button>
              <button
                type="button"
                onClick={() => void onDelete()}
                className="flex min-h-11 items-center gap-1 rounded-chip px-3 text-caption text-secondary hover:bg-softPink hover:text-error"
              >
                <Icon name="trash" size={16} />
                删除
              </button>
            </div>
          </div>
        </div>

        <div className="col-span-1">
          <Form onSubmit={editForm.handleSubmit} noValidate>
            <Field label="照片说明" htmlFor="photo-description" error={editForm.errors.description}>
              <Input
                id="photo-description"
                placeholder="这张照片的故事"
                maxLength={200}
                {...editForm.getInputProps('description')}
                invalid={Boolean(editForm.errors.description)}
              />
            </Field>
            <Field label="拍摄日期" htmlFor="photo-taken-date">
              <DatePicker
                id="photo-taken-date"
                value={editForm.values.takenDate}
                onChange={(value) => editForm.setValue('takenDate', value)}
              />
            </Field>
            <Field
              label="拍摄地点"
              htmlFor="photo-location"
              hint="选填，如城市、景点"
              error={editForm.errors.locationName}
            >
              <Input
                id="photo-location"
                placeholder="如：江滩公园"
                prefix={<Icon name="pin" size={16} />}
                maxLength={100}
                {...editForm.getInputProps('locationName')}
                invalid={Boolean(editForm.errors.locationName)}
              />
            </Field>
            <Button type="submit" block loading={editForm.isSubmitting}>
              保存信息
            </Button>
            {editForm.submitError ? (
              <p className="text-caption text-error">{editForm.submitError}</p>
            ) : null}
          </Form>
          <p className="mt-4 text-caption text-muted">上传于 {formatDate(photo.createdAt)}</p>
        </div>
      </div>
    </Modal>
  )
}

export default PhotoViewer
