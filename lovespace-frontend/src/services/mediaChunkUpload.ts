import { http } from './http'
import { uploadTimelineMedia } from './timeline'

type ApiResponse<T> = {
  code: number
  message: string
  data: T
}

/** 与后端 {@link MediaChunkTarget} 一致 */
export type MediaChunkTarget = 'TIMELINE' | 'ALBUM'

const CHUNK_HTTP_TIMEOUT_MS = 180_000
const API_BASE = '/api/v1/media/uploads'

/** 超过此大小走分片（应小于服务端单片大小，默认 5MB） */
export const MEDIA_CHUNK_THRESHOLD_BYTES = 4 * 1024 * 1024

export type MediaChunkInitBody = {
  target: MediaChunkTarget
  albumId?: string
  fileName: string
  fileSize: number
  contentType?: string
}

export type MediaChunkInitData = {
  uploadId: string
  chunkSize: number
  totalChunks: number
}

export type MediaChunkStatusData = {
  uploadId: string
  chunkSize: number
  totalChunks: number
  totalSize: number
  uploadedIndices: number[]
  complete: boolean
}

function chunkStorageKey(
  target: MediaChunkTarget,
  albumId: string | undefined,
  file: File,
): string {
  const safe = file.name.replace(/[^\w.-]+/g, '_').slice(0, 120)
  const alb = albumId ?? '-'
  return `ls_media_chunk_${target}_${alb}_${safe}_${file.size}_${file.lastModified}`
}

export async function initMediaChunkUpload(body: MediaChunkInitBody) {
  const { data } = await http.post<ApiResponse<MediaChunkInitData>>(`${API_BASE}/init`, body)
  return data
}

export async function getMediaChunkStatus(uploadId: string) {
  const { data } = await http.get<ApiResponse<MediaChunkStatusData>>(
    `${API_BASE}/${uploadId}/status`,
  )
  return data
}

export async function putMediaChunk(uploadId: string, chunkIndex: number, blob: Blob) {
  const { data } = await http.put<ApiResponse<null>>(
    `${API_BASE}/${uploadId}/chunks/${chunkIndex}`,
    blob,
    {
      headers: { 'Content-Type': 'application/octet-stream' },
      timeout: CHUNK_HTTP_TIMEOUT_MS,
    },
  )
  return data
}

export async function completeMediaChunkUpload(uploadId: string) {
  const { data } = await http.post<ApiResponse<string>>(
    `${API_BASE}/${uploadId}/complete`,
    {},
    { timeout: CHUNK_HTTP_TIMEOUT_MS },
  )
  return data
}

export type UploadOptions = {
  signal?: AbortSignal
  onProgress?: (percent: number) => void
}

export type UploadProgress = { uploaded: number; total: number; percent: number }

const sleep = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))

function abortError(): DOMException {
  return new DOMException('已取消上传', 'AbortError')
}

async function putChunkWithRetry(
  uploadId: string,
  index: number,
  blob: Blob,
  signal?: AbortSignal,
): Promise<void> {
  let lastError: unknown
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (signal?.aborted) throw abortError()
    try {
      const response = await putMediaChunk(uploadId, index, blob)
      if (response.code !== 0) throw new Error(response.message || `分片 ${index} 上传失败`)
      return
    } catch (error) {
      lastError = error
      if (signal?.aborted) throw abortError()
      await sleep(300 * 2 ** attempt)
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`分片 ${index} 上传失败`)
}

/**
 * 分片 + 断点续传（P4 修复）：
 * - 3 路上传并发 + 每片最多 3 次指数退避重试
 * - 支持 AbortSignal 取消；取消保留续传 key，其它失败清理 key 避免脏会话
 * - onProgress 回报整体百分比
 * 完成后返回对象存储 URL（时间轴写入 imagesJson；相册需再调 register API）。
 */
export async function uploadMediaResumable(params: {
  target: MediaChunkTarget
  albumId?: string
  file: File
  signal?: AbortSignal
  onProgress?: (percent: number) => void
  concurrency?: number
}): Promise<string> {
  const { target, albumId, file, signal, onProgress } = params
  if (target === 'ALBUM' && !albumId) {
    throw new Error('albumId required for ALBUM target')
  }

  const storageKey = chunkStorageKey(target, albumId, file)
  let uploadId: string | null = null
  let chunkSize = 0
  let totalChunks = 0
  let uploaded = new Set<number>()

  const report = () => {
    if (!onProgress || totalChunks === 0) return
    onProgress(Math.round((uploaded.size / totalChunks) * 100))
  }

  const saved = localStorage.getItem(storageKey)
  if (saved) {
    try {
      const parsed = JSON.parse(saved) as { uploadId?: string }
      if (parsed.uploadId) {
        const status = await getMediaChunkStatus(parsed.uploadId)
        if (status.code === 0 && status.data) {
          uploadId = parsed.uploadId
          chunkSize = status.data.chunkSize
          totalChunks = status.data.totalChunks
          uploaded = new Set(status.data.uploadedIndices)
        } else {
          localStorage.removeItem(storageKey)
        }
      }
    } catch {
      localStorage.removeItem(storageKey)
    }
  }

  if (!uploadId) {
    const init = await initMediaChunkUpload({
      target,
      albumId: target === 'ALBUM' ? albumId : undefined,
      fileName: file.name,
      fileSize: file.size,
      contentType: file.type || undefined,
    })
    if (init.code !== 0 || !init.data) {
      localStorage.removeItem(storageKey)
      throw new Error(init.message || '分片上传初始化失败')
    }
    uploadId = init.data.uploadId
    chunkSize = init.data.chunkSize
    totalChunks = init.data.totalChunks
    localStorage.setItem(storageKey, JSON.stringify({ uploadId }))
    uploaded = new Set()
  }

  if (!uploadId || chunkSize <= 0 || totalChunks <= 0) {
    localStorage.removeItem(storageKey)
    throw new Error('分片会话无效，请重试')
  }

  report()

  const pending: number[] = []
  for (let index = 0; index < totalChunks; index += 1) {
    if (!uploaded.has(index)) pending.push(index)
  }

  let cursor = 0
  const workerCount = Math.max(1, Math.min(params.concurrency ?? 3, pending.length))

  try {
    await Promise.all(
      Array.from({ length: workerCount }, async () => {
        for (;;) {
          if (signal?.aborted) throw abortError()
          const next = pending[cursor]
          cursor += 1
          if (next === undefined) return
          const start = next * chunkSize
          const blob = file.slice(start, Math.min(start + chunkSize, file.size))
          await putChunkWithRetry(uploadId!, next, blob, signal)
          uploaded.add(next)
          report()
        }
      }),
    )

    const done = await completeMediaChunkUpload(uploadId)
    if (done.code !== 0 || !done.data) {
      localStorage.removeItem(storageKey)
      throw new Error(done.message || '合并分片失败')
    }
    localStorage.removeItem(storageKey)
    onProgress?.(100)
    return done.data
  } catch (error) {
    if ((error as Error).name !== 'AbortError') {
      // 失败清理续传标识，避免下一次一直命中坏会话（取消则保留，便于继续）
      localStorage.removeItem(storageKey)
    }
    throw error
  }
}

/** 时间轴：超过阈值分片，否则 multipart 直传。 */
export async function uploadTimelineMediaAuto(
  file: File,
  thresholdBytes: number = MEDIA_CHUNK_THRESHOLD_BYTES,
  options?: UploadOptions,
): Promise<string> {
  if (file.size > thresholdBytes) {
    return uploadMediaResumable({ target: 'TIMELINE', file, ...options })
  }
  const resp = await uploadTimelineMedia(file)
  if (resp.code !== 0 || !resp.data) {
    throw new Error(resp.message || '上传失败')
  }
  return resp.data
}
