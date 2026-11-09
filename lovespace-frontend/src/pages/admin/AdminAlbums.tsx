import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/Spinner'
import { EmptyState } from '../../components/ui/EmptyState'
import { useToast } from '../../components/ui/Toast'
import { useConfirm } from '../../components/common/ConfirmDialog'
import { AdminCrudPage } from './AdminCrudPage'
import { albumsConfig } from './configs'
import { deleteAdminPhoto, fetchAdminPhotos, type AdminAlbum } from '../../services/admin/albums'
import { unwrap } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { resolveMediaUrl } from '../../utils/mediaUrl'

/** 相册页：通用表格 + 行点击查看照片子列表（清单 6.11「含照片子列表」） */
export default function AdminAlbums() {
  const toast = useToast()
  const confirm = useConfirm()
  const queryClient = useQueryClient()
  const [active, setActive] = useState<AdminAlbum | null>(null)

  const photosQuery = useQuery({
    queryKey: ['admin', 'album-photos', active?.id],
    queryFn: async () =>
      unwrap(
        await fetchAdminPhotos({ albumId: active!.id, page: 1, pageSize: 50 }),
        '加载照片失败',
      ),
    enabled: Boolean(active),
  })

  const removePhoto = useMutation({
    mutationFn: async (id: string) => unwrap(await deleteAdminPhoto(id), '删除失败'),
    onSuccess: async () => {
      toast.success('已删除照片')
      await queryClient.invalidateQueries({ queryKey: ['admin', 'album-photos'] })
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : '删除失败'),
  })

  return (
    <>
      <AdminCrudPage config={{ ...albumsConfig, onSelectRow: (row) => setActive(row) }} />

      <Modal
        open={Boolean(active)}
        onClose={() => setActive(null)}
        title={active ? `「${active.name}」的照片` : '照片'}
        width={760}
      >
        {photosQuery.isPending ? (
          <p className="flex items-center gap-2 py-6 text-body text-secondary">
            <Spinner /> 加载照片…
          </p>
        ) : (photosQuery.data?.records.length ?? 0) === 0 ? (
          <EmptyState icon="image" title="这个相册还没有照片" />
        ) : (
          <ul className="grid grid-cols-4 gap-3">
            {photosQuery.data?.records.map((photo) => (
              <li key={photo.id} className="overflow-hidden rounded-image border border-subtle">
                <img
                  src={resolveMediaUrl(photo.imageUrl)}
                  alt={photo.description ?? ''}
                  className="aspect-square w-full object-cover"
                  loading="lazy"
                />
                <div className="flex items-center justify-between gap-2 p-2">
                  <span className="truncate text-caption text-muted">
                    {formatDateTime(photo.createdAt)}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await confirm({
                        title: '删除这张照片？',
                        confirmText: '删除',
                        danger: true,
                      })
                      if (ok) removePhoto.mutate(photo.id)
                    }}
                    className="text-caption text-muted hover:text-error"
                  >
                    删除
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4 flex justify-end">
          <Button variant="secondary" onClick={() => setActive(null)}>
            关闭
          </Button>
        </div>
      </Modal>
    </>
  )
}
