import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import { Modal } from '../../components/ui/Modal'
import { Field } from '../../components/ui/Field'
import { useToast } from '../../components/ui/Toast'
import { Icon } from '../../components/common/Icon'
import { AsyncBoundary } from '../../components/common/AsyncBoundary'
import { MediaUploader } from '../../components/common/MediaUploader'
import { PhotoViewer } from '../../components/feature/album/PhotoViewer'
import { useCoupleInfo } from '../../hooks/useCouple'
import { useAlbumPhotos, useAlbums } from '../../hooks/useAlbum'
import { setAlbumPhotoFavorite, uploadAlbumPhotoAuto } from '../../services/album'
import type { AlbumPhoto } from '../../services/album'
import { unwrap } from '../../lib/api'
import { formatDate } from '../../lib/format'
import { resolveMediaUrl } from '../../utils/mediaUrl'
import { cx } from '../../lib/cx'

const PAGE_SIZE = 12

/** 画板 05 · 相册详情：幻灯片 + 上传 + 照片墙 */
export default function AlbumDetail() {
  const { albumId = '' } = useParams()
  const toast = useToast()
  const queryClient = useQueryClient()
  const { data: couple } = useCoupleInfo()
  const coupleId = couple?.bindingId ?? null
  const albumsQuery = useAlbums(coupleId)
  const album = (albumsQuery.data ?? []).find((item) => item.id === albumId)

  const [page, setPage] = useState(1)
  const photosQuery = useAlbumPhotos(albumId || null, page, PAGE_SIZE)
  const photos = photosQuery.data?.photos ?? []
  const total = photosQuery.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const [viewerIndex, setViewerIndex] = useState<number | null>(null)
  const [slideshow, setSlideshow] = useState(false)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploaded, setUploaded] = useState<string[]>([])

  const invalidatePhotos = () =>
    queryClient.invalidateQueries({ queryKey: ['album', 'photos', albumId] })

  const favoriteMutation = useMutation({
    mutationFn: async ({ photo, next }: { photo: AlbumPhoto; next: boolean }) =>
      unwrap(await setAlbumPhotoFavorite(albumId, photo.id, next), '操作失败'),
    onSuccess: () => void invalidatePhotos(),
    onError: (error) => toast.error(error instanceof Error ? error.message : '操作失败'),
  })

  if (albumsQuery.isPending) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-body text-secondary">
        <Spinner /> 正在打开相册…
      </div>
    )
  }

  if (!album) {
    return (
      <Card padding="lg">
        <EmptyState
          icon="album"
          title="相册不存在"
          description="可能已被删除，或链接有误"
          action={
            <Link to="/album">
              <Button variant="secondary">返回相册列表</Button>
            </Link>
          }
        />
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-section pb-4">
      <div className="flex items-end justify-between gap-6">
        <div className="min-w-0">
          <nav aria-label="面包屑" className="mb-2 flex items-center gap-2 text-caption text-muted">
            <Link to="/album" className="hover:text-ink">
              情侣相册
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-secondary">{album.name}</span>
          </nav>
          <h2 className="truncate text-pageTitle text-ink">{album.name}</h2>
          <p className="mt-1 text-caption text-secondary">
            {formatDate(album.createdAt, 'YYYY 年 M 月')} · {total} 张照片
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <Button
            variant="secondary"
            icon={<Icon name="play" size={16} />}
            disabled={photos.length === 0}
            onClick={() => {
              setSlideshow(true)
              setViewerIndex(0)
            }}
          >
            播放幻灯片
          </Button>
          <Button
            icon={<Icon name="uploadPhoto" size={18} />}
            onClick={() => {
              setUploaded([])
              setUploadOpen(true)
            }}
          >
            上传照片 / 视频
          </Button>
        </div>
      </div>

      <AsyncBoundary
        query={photosQuery}
        isEmpty={() => photos.length === 0}
        loadingText="正在加载照片…"
        empty={
          <Card padding="lg">
            <EmptyState
              icon="image"
              title="这个相册还是空的"
              description="把那天拍下的照片放进来吧"
              action={<Button onClick={() => setUploadOpen(true)}>上传照片</Button>}
            />
          </Card>
        }
      >
        <ul className="grid grid-cols-4 gap-card">
          {photos.map((photo, index) => {
            const liked = photo.isFavorite === 1
            return (
              <li key={photo.id}>
                <div className="group relative overflow-hidden rounded-image border border-subtle bg-softPink">
                  <button
                    type="button"
                    onClick={() => {
                      setSlideshow(false)
                      setViewerIndex(index)
                    }}
                    className="block aspect-square w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    aria-label={photo.description ?? '查看照片'}
                  >
                    <img
                      src={resolveMediaUrl(photo.thumbnailUrl || photo.imageUrl)}
                      alt={photo.description ?? ''}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => favoriteMutation.mutate({ photo, next: !liked })}
                    aria-label={liked ? '取消收藏' : '收藏'}
                    aria-pressed={liked}
                    className={cx(
                      'absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-chip bg-surface/90 shadow-card',
                      liked ? 'text-brand' : 'text-muted hover:text-brand',
                    )}
                  >
                    <Icon name="star" size={16} />
                  </button>
                  {photo.description ? (
                    <p className="absolute inset-x-0 bottom-0 truncate bg-surface/85 px-3 py-2 text-caption text-secondary">
                      {photo.description}
                    </p>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      </AsyncBoundary>

      {total > PAGE_SIZE ? (
        <div className="flex items-center justify-center gap-4">
          <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
          >
            上一页
          </Button>
          <span className="text-caption text-secondary">
            第 {page} / {totalPages} 页 · 共 {total} 张
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
          >
            下一页
          </Button>
        </div>
      ) : null}

      {viewerIndex != null && photos[viewerIndex] ? (
        <PhotoViewer
          albumId={albumId}
          photos={photos}
          index={viewerIndex}
          slideshow={slideshow}
          onIndexChange={setViewerIndex}
          onClose={() => {
            setViewerIndex(null)
            setSlideshow(false)
          }}
        />
      ) : null}

      <Modal
        open={uploadOpen}
        onClose={() => {
          setUploadOpen(false)
          setUploaded([])
        }}
        title={`上传到「${album.name}」`}
        width={640}
        footer={
          <Button
            onClick={() => {
              setUploadOpen(false)
              setUploaded([])
              void invalidatePhotos()
            }}
          >
            完成
          </Button>
        }
      >
        <Field label="选择文件" hint="支持 jpg / png / webp；大于 4MB 自动分片上传">
          <MediaUploader
            value={uploaded}
            onChange={(urls) => {
              setUploaded(urls)
              void invalidatePhotos()
            }}
            accept="image/jpeg,image/png,image/webp"
            maxCount={30}
            label="选择照片"
            validate={(file) => {
              const allowed = ['image/jpeg', 'image/png', 'image/webp']
              if (!allowed.includes(file.type)) return '仅支持 jpg / png / webp'
              if (file.size > 50 * 1024 * 1024) return '单张照片不超过 50MB'
              return null
            }}
            upload={async (file, options) => {
              const resp = await uploadAlbumPhotoAuto(albumId, file, undefined, options)
              if (resp.code !== 0 || !resp.data) throw new Error(resp.message || '上传失败')
              return resp.data.imageUrl
            }}
          />
        </Field>
      </Modal>
    </div>
  )
}
