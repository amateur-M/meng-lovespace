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
