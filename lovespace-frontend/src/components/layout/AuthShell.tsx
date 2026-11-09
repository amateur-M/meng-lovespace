import type { ReactNode } from 'react'
import { Icon } from '../common/Icon'

/**
 * 登录 / 注册外壳（画板 01）：左侧品牌封面区，右侧表单卡片。
 * 与用户端同宽基准，<1280 横向滚动降级（D3）。
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen min-w-[1280px] bg-canvas">
      <aside className="relative flex w-[46%] shrink-0 flex-col justify-between overflow-hidden bg-softPink px-page py-page">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-chip bg-glowPink opacity-70 blur-3xl"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-chip bg-glowPeach opacity-60 blur-3xl"
        />

        <div className="relative flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-card bg-brand text-surface"
          >
            <Icon name="heart" size={22} />
          </span>
          <div>
            <p className="text-cardTitle font-semibold leading-tight text-ink">小满</p>
            <p className="text-caption text-muted">把日子过成两个人的样子</p>
          </div>
        </div>

        <div className="relative max-w-md">
          <h1 className="text-display font-semibold leading-tight text-ink">
            把日子，
            <br />
            过成两个人的样子
          </h1>
          <p className="mt-4 text-body leading-relaxed text-secondary">
            记录、聊天、计划、纪念。一个只属于你们两个人的小小空间，安静地放着所有舍不得忘记的瞬间。
          </p>
          <p className="mt-8 inline-flex items-center gap-2 rounded-chip bg-surface px-4 py-2 text-caption text-brand-deep">
            <Icon name="heart" size={14} />「 一起走过的第 428 天 」
          </p>
        </div>

        <p className="relative text-caption text-muted">小满 · 情侣生活空间</p>
      </aside>

      <main className="flex flex-1 items-center justify-center px-page py-page">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  )
}

export default AuthShell
