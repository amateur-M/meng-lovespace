import type { ApiResponse } from '../types/api'

/**
 * 统一拆包：`code !== 0` 即业务错误（判错语义不变，见清单 2 节）。
 * 供 queryFn 使用，页面不重复写 code 判断。
 */
export function unwrap<T>(resp: ApiResponse<T>, fallbackMessage = '请求失败'): T {
  if (resp.code !== 0) throw new Error(resp.message || fallbackMessage)
  return resp.data
}
