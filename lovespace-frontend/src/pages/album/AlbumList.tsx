import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import { Modal } from '../../components/ui/Modal'
import { Field } from '../../components/ui/Field'
import { Form } from '../../components/ui/Form'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { useToast } from '../../components/ui/Toast'
import { Icon } from '../../components/common/Icon'
import { AsyncBoundary } from '../../components/common/AsyncBoundary'
import { MediaUploader } from '../../components/common/MediaUploader'
import { AlbumCard } from '../../components/feature/album/AlbumCard'
import { PhotoCarousel } from '../../components/feature/album/PhotoCarousel'
import { useCoupleInfo } from '../../hooks/useCouple'
import { useAlbums, useAlbumPhotos } from '../../hooks/useAlbum'
import { useForm } from '../../hooks/useForm'
import { createAlbum, updateAlbum, uploadAlbumPhotoAuto } from '../../services/album'
import { queryKeys } from '../../lib/queryKeys'
import { unwrap } from '../../lib/api'

/** 画板 04 · 情侣相册：全部相册网格 + 新建 + 上传 */
export default function Album() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const { data: couple, isPending: couplePending } = useCoupleInfo()
  const coupleId = couple?.bindingId ?? null
  const albumsQuery = useAlbums(coupleId)
  const albums = albumsQuery.data ?? []

  // 顶部「最近回忆」轮播：取最近有更新的第一个相册最新照片
  const firstAlbumId = albums[0]?.id ?? null
  const recentPhotosQuery = useAlbumPhotos(firstAlbumId, 1, 10)
  const recentPhotos = recentPhotosQuery.data?.photos ?? []

  const [createOpen, setCreateOpen] = useState(false)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [targetAlbumId, setTargetAlbumId] = useState('')
  const [uploaded, setUploaded] = useState<string[]>([])

  const invalidateAlbums = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.album.list(coupleId ?? '') })

  const createForm = useForm({
    initialValues: { name: '' },
    rules: { name: { required: '请输入相册名称', max: 40 } },
    onSubmit: async (values) => {
      unwrap(await createAlbum({ coupleId: coupleId!, name: values.name.trim() }), '创建失败')
      toast.success('相册已创建')
      setCreateOpen(false)
      createForm.reset({ name: '' })
      await invalidateAlbums()
    },
  })

  const renameMutation = useMutation({
    mutationFn: async ({ albumId, name }: { albumId: string; name: string }) =>
      unwrap(await updateAlbum(albumId, { name }), '更新失败'),
    onSuccess: () => void invalidateAlbums(),
    onError: (error) => toast.error(error instanceof Error ? error.message : '更新失败'),
  })

  const targetAlbum = albums.find((album) => album.id === targetAlbumId)

  if (couplePending) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-body text-secondary">
        <Spinner /> 正在打开相册…
      </div>
    )
  }

  if (!coupleId) {
    return (
      <Card padding="lg">
        <EmptyState
          icon="heart"
          title="还没有绑定另一半"
          description="绑定后才能一起整理照片"
          action={
            <Link to="/couple">
              <Button>去绑定</Button>
            </Link>
          }
        />
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-section pb-4">
      <div className="flex items-center justify-between gap-6">
        <div>
          <h2 className="text-cardTitle text-ink">全部相册 · {albums.length} 个</h2>
          <p className="mt-1 text-caption text-muted">照片替我们记住那天</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            icon={<Icon name="uploadPhoto" size={18} />}
            onClick={() => {
              setTargetAlbumId(albums[0]?.id ?? '')
              setUploaded([])
              setUploadOpen(true)
            }}
            disabled={albums.length === 0}
          >
            上传照片 / 视频
          </Button>
          <Button icon={<Icon name="plus" size={18} />} onClick={() => setCreateOpen(true)}>
            新建相册
          </Button>
        </div>
      </div>

      {firstAlbumId && recentPhotos.length > 0 ? (
        <section aria-label="最近回忆">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-cardTitle text-ink">最近回忆</h2>
              <p className="mt-1 text-caption text-muted">来自「{albums[0]?.name}」的最新照片</p>
            </div>
            <Link
              to={`/album/${firstAlbumId}`}
              className="text-caption font-medium text-brand-deep hover:text-ink"
            >
              查看相册
            </Link>
          </div>
          <PhotoCarousel photos={recentPhotos} albumId={firstAlbumId} albumName={albums[0]?.name} />
        </section>
      ) : null}

      <AsyncBoundary
        query={albumsQuery}
        isEmpty={() => albums.length === 0}
        loadingText="正在整理相册…"
        empty={
          <Card padding="lg">
            <EmptyState
              icon="album"
              title="还没有相册"
              description="先建一个相册，再把照片放进来"
              action={<Button onClick={() => setCreateOpen(true)}>新建第一个相册</Button>}
            />
          </Card>
        }
      >
        <ul className="grid grid-cols-3 gap-card">
          {albums.map((album) => (
            <li key={album.id}>
              <AlbumCard
                album={album}
                onRename={async (name) => {
                  await renameMutation.mutateAsync({ albumId: album.id, name })
                }}
              />
            </li>
          ))}
        </ul>
      </AsyncBoundary>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="新建相册"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              取消
            </Button>
            <Button
              onClick={() => void createForm.handleSubmit()}
              loading={createForm.isSubmitting}
            >
              创建
            </Button>
          </>
        }
      >
        <Form onSubmit={createForm.handleSubmit} noValidate>
          <Field label="相册名称" htmlFor="new-album-name" required error={createForm.errors.name}>
            <Input
              id="new-album-name"
              autoFocus
              maxLength={40}
              placeholder="比如：厦门的那几天"
              {...createForm.getInputProps('name')}
              invalid={Boolean(createForm.errors.name)}
            />
          </Field>
          {createForm.submitError ? (
            <p className="text-caption text-error">{createForm.submitError}</p>
          ) : null}
        </Form>
      </Modal>

      <Modal
        open={uploadOpen}
        onClose={() => {
          setUploadOpen(false)
          setUploaded([])
        }}
        title="上传照片 / 视频"
        width={640}
        footer={
          <Button
            onClick={() => {
              setUploadOpen(false)
              setUploaded([])
              void invalidateAlbums()
              void queryClient.invalidateQueries({ queryKey: ['album', 'photos', targetAlbumId] })
            }}
          >
            完成
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <Field label="上传到相册" htmlFor="upload-album">
            <Select
              id="upload-album"
              options={albums.map((album) => ({ label: album.name, value: album.id }))}
              value={targetAlbumId}
              onChange={(event) => {
                setTargetAlbumId(event.target.value)
                setUploaded([])
              }}
            />
          </Field>

          {targetAlbum ? (
            <Field label="选择文件" hint="支持 jpg / png / webp；大于 4MB 自动分片上传">
              <MediaUploader
                key={targetAlbum.id}
                value={uploaded}
                onChange={(urls) => {
                  setUploaded(urls)
                  void invalidateAlbums()
                  void queryClient.invalidateQueries({
                    queryKey: ['album', 'photos', targetAlbum.id],
                  })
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
                  const resp = await uploadAlbumPhotoAuto(targetAlbum.id, file, undefined, options)
                  if (resp.code !== 0 || !resp.data) {
                    throw new Error(resp.message || '上传失败')
                  }
                  return resp.data.imageUrl
                }}
              />
            </Field>
          ) : (
            <p className="text-body text-secondary">请先新建一个相册</p>
          )}
        </div>
      </Modal>
    </div>
  )
}
