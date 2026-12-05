import { useQuery } from '@tanstack/react-query'
import { listAlbumPhotos, listAlbums } from '../services/album'
import { queryKeys } from '../lib/queryKeys'
import { unwrap } from '../lib/api'

export function useAlbums(coupleId: string | null) {
  return useQuery({
    queryKey: queryKeys.album.list(coupleId ?? ''),
    queryFn: async () => unwrap(await listAlbums(coupleId!), '加载相册失败'),
    enabled: Boolean(coupleId),
  })
}

export function useAlbumPhotos(albumId: string | null, page = 1, pageSize = 12) {
  return useQuery({
    queryKey: queryKeys.album.photos(albumId ?? '', page, pageSize),
    queryFn: async () => unwrap(await listAlbumPhotos(albumId!, page, pageSize), '加载照片失败'),
    enabled: Boolean(albumId),
  })
}

/**
 * 纪念日照片墙随机抽样：拉取候选池后 Fisher-Yates 洗牌取 sampleSize 张。
 * 抽样在 queryFn（请求层）完成——渲染期保持纯净（react-hooks/purity），
 * 每次数据加载（挂载且缓存过期）都会重新洗牌，浏览过程不闪变。
 */
export function useRandomPhotoWall(albumId: string | null, sampleSize = 12, poolSize = 50) {
  return useQuery({
    queryKey: queryKeys.album.photoWall(albumId ?? '', sampleSize, poolSize),
    queryFn: async () => {
      const page = unwrap(await listAlbumPhotos(albumId!, 1, poolSize), '加载照片失败')
      const shuffled = [...page.photos]
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
      }
      return shuffled.slice(0, sampleSize)
    },
    enabled: Boolean(albumId),
  })
}
