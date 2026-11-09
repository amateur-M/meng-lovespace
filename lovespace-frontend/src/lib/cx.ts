/** 轻量 className 合并，避免为此引入 clsx 依赖（清单 0.1 节最终依赖清单） */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}
