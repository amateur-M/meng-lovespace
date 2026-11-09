import { NavLink, useNavigate } from 'react-router-dom'
import { NAV_GROUPS } from '../../app/navigation'
import { Icon } from '../common/Icon'
import { Avatar } from '../ui/Avatar'
import { cx } from '../../lib/cx'
import { resolveMediaUrl } from '../../utils/mediaUrl'
import { useAuthStore } from '../../stores/authStore'
import { useCoupleInfo } from '../../hooks/useCouple'
import { useToast } from '../ui/Toast'

/**
 * 固定 240px 侧栏（清单 6.8 / 画板 02）：
 * 品牌区 + 分组标签 + 9 项主导航 + 底部用户卡；删除旧 AppLayout 的 6 档响应式折叠。
 */
export function Sidebar() {
  const navigate = useNavigate()
  const toast = useToast()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const { data: couple } = useCoupleInfo()

  const partnerName = couple?.partner?.username
  const days = couple?.relationshipDays

  const onLogout = async () => {
    await logout()
    toast.success('已退出登录')
    navigate('/login', { replace: true })
  }

  return (
    <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-subtle bg-surface">
      <div className="flex items-center gap-3 px-5 py-8">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-card bg-brand text-surface"
        >
          <Icon name="heart" size={22} />
        </span>
        <div className="min-w-0">
          <p className="text-cardTitle font-semibold leading-tight text-ink">小满</p>
          <p className="truncate text-caption text-muted">把日子过成两个人的样子</p>
        </div>
      </div>

      <nav aria-label="主导航" className="flex-1 overflow-y-auto px-3 pb-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="mb-4">
            <p className="mb-2 px-3 text-caption font-medium tracking-wide text-muted">
              {group.label}
            </p>
            <ul className="flex flex-col gap-1">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      cx(
                        'flex min-h-11 items-center gap-3 rounded-input px-3 text-body transition-colors',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                        isActive
                          ? 'bg-brand-light font-medium text-brand-deep'
                          : 'text-secondary hover:bg-softPink hover:text-ink',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon name={item.icon} size={20} className={isActive ? '' : 'text-muted'} />
                        <span className="truncate">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-subtle p-3">
        <div className="flex items-center gap-3 rounded-input bg-softPink px-2 py-2">
          <NavLink
            to="/profile"
            className="flex min-w-0 flex-1 items-center gap-3 rounded-input focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <Avatar
              src={resolveMediaUrl(user?.avatarUrl) || undefined}
              name={user?.username ?? '小满'}
              size={36}
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-body font-medium text-ink">
                {user?.username ?? '未登录'}
              </span>
              <span className="block truncate text-caption text-muted">
                {partnerName ? `和${partnerName} · ${days ?? 0} 天` : '还没有绑定另一半'}
              </span>
            </span>
          </NavLink>
        </div>
        <button
          type="button"
          onClick={() => void onLogout()}
          className="mt-1 flex min-h-11 w-full items-center gap-3 rounded-input px-3 text-caption text-muted hover:bg-softPink hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <Icon name="logout" size={16} />
          退出登录
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
