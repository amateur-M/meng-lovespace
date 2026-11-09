import axios, { type AxiosError } from 'axios'
import { queryClient } from '../lib/queryClient'

/** 与后端分布式 Session 联调时置为 true，请求携带 Cookie（需后端 lovespace.session.distributed.enabled + spring.session.store-type=redis） */
const sessionDistributed = import.meta.env.VITE_SESSION_DISTRIBUTED === 'true'

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '',
  timeout: 15_000,
  withCredentials: sessionDistributed,
})

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('lovespace_token')
  if (token) {
    config.headers = config.headers ?? {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

/**
 * D2：401 统一清理服务端缓存与本地凭据。
 * 认证请求自身的 401 属于业务错误（凭据错误），保留给调用方展示，不触发跳转。
 * 不改端点字符串、请求体与响应字段解析；仅新增响应错误侧处理。
 */
http.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const url = error.config?.url ?? ''
    const isAuthRequest = /\/api\/v1\/auth\/(login|register|logout)/.test(url)
    if (error.response?.status === 401 && !isAuthRequest) {
      localStorage.removeItem('lovespace_token')
      queryClient.clear()
      const path = window.location.pathname
      if (path !== '/login' && path !== '/register' && path !== '/admin/login') {
        window.location.assign(path.startsWith('/admin') ? '/admin/login' : '/login')
      }
    }
    return Promise.reject(error)
  },
)
