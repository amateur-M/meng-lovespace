import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import type { IconName } from '../../design/icons'
import { Icon } from '../common/Icon'
import { cx } from '../../lib/cx'
import { useAuthStore } from '../../stores/authStore'
import { useToast } from '../ui/Toast'

type AdminNavItem = { to: string; label: string; icon: IconName; end?: boolean }

const ADMIN_NAV: AdminNavItem[] = [
  { to: '/admin', label: '仪表盘', icon: 'home', end: true },
  { to: '/admin/users', label: '用户', icon: 'user' },
  { to: '/admin/couples', label: '情侣', icon: 'heart' },
  { to: '/admin/timeline', label: '时间轴', icon: 'timeline' },
  { to: '/admin/albums', label: '相册', icon: 'album' },
  { to: '/admin/messages', label: '私信', icon: 'message' },
  { to: '/admin/plans', label: '计划', icon: 'plan' },
  { to: '/admin/memorial-days', label: '纪念日', icon: 'memorial' },
  { to: '/admin/love-qa', label: '恋爱问答', icon: 'loveqa' },
]

/**
 * 管理端布局壳（D4：无设计稿，按同一 token 重绘，保持原信息架构）。
 * 只负责外壳；10 个 CRUD 页在 P5 迁移到 AdminCrudPage。
 */
export function AdminShell() {
  const navigate = useNavigate()
  const toast = useToast()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)

  const onLogout = async () => {
    await logout()
    toast.success('已退出登录')
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen min-w-[1280px] bg-canvas">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-subtle bg-surface">
        <div className="flex items-center gap-3 px-5 py-8">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-card bg-ink text-surface"
          >
            <Icon name="settings" size={20} />
          </span>
          <div>
            <p className="text-cardTitle font-semibold leading-tight text-ink">小满 · 管理</p>
            <p className="text-caption text-muted">后台管理系统</p>
          </div>
        </div>
        <nav aria-label="后台导航" className="flex-1 overflow-y-auto px-3 pb-6">
          <ul className="flex flex-col gap-1">
            {ADMIN_NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cx(
                      'flex min-h-11 items-center gap-3 rounded-input px-3 text-body transition-colors',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                      isActive
                        ? 'bg-softPink font-medium text-ink'
                        : 'text-secondary hover:bg-softPink hover:text-ink',
                    )
                  }
                >
                  <Icon name={item.icon} size={20} className="text-muted" />
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="border-t border-subtle p-4 text-caption text-muted">
          当前账号：{user?.username ?? user?.phone ?? '—'}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-subtle bg-surface px-page">
          <h1 className="text-cardTitle font-semibold text-ink">管理后台</h1>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/couple')}
              className="min-h-11 rounded-button px-4 text-body text-brand-deep hover:bg-softPink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              返回 C 端
            </button>
            <button
              type="button"
              onClick={() => void onLogout()}
              className="min-h-11 rounded-button border border-subtle px-4 text-body text-secondary hover:bg-softPink hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              退出
            </button>
          </div>
        </header>
        <main className="flex-1 px-page py-section">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AdminShell
