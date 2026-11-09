import { useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { resolvePageMeta, searchNavItems } from '../../app/navigation'
import { Icon } from '../common/Icon'
import { Avatar } from '../ui/Avatar'
import { Badge } from '../ui/Badge'
import { cx } from '../../lib/cx'
import { greeting } from '../../lib/format'
import { resolveMediaUrl } from '../../utils/mediaUrl'
import { useAuthStore } from '../../stores/authStore'
import { useCoupleInfo, usePendingInviteCount } from '../../hooks/useCouple'

/** 64px 顶栏：页面标题 / 副标题 + 全局搜索 + 通知 + 头像（画板 02） */
export function Topbar() {
  const location = useLocation()
  const meta = resolvePageMeta(location.pathname)
  const user = useAuthStore((s) => s.user)
  const { data: couple } = useCoupleInfo()
  const { data: pendingCount = 0 } = usePendingInviteCount()

  const subtitle = useMemo(() => {
    if (location.pathname.startsWith('/couple')) {
      const partner = couple?.partner?.username
      const days = couple?.relationshipDays
      if (partner) {
        return `${greeting()}，${user?.username ?? '你'} · 和${partner}在一起的第 ${days ?? 0} 天`
      }
      return `${greeting()}，${user?.username ?? '你'} · 等另一半来一起记录`
    }
    return meta.description
  }, [couple, location.pathname, meta.description, user?.username])

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-6 border-b border-subtle bg-surface px-page">
      <div className="flex min-w-0 flex-col justify-center">
        <h1 className="truncate text-cardTitle font-semibold text-ink">{meta.title}</h1>
        <p className="truncate text-caption text-secondary">{subtitle}</p>
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-4">
        <TopbarSearch />
        <Link
          to="/inbox"
          aria-label={pendingCount > 0 ? `消息，${pendingCount} 条待处理` : '消息'}
          className="flex min-h-11 min-w-11 items-center justify-center rounded-input text-secondary hover:bg-softPink hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <Badge count={pendingCount}>
            <Icon name="bell" size={20} />
          </Badge>
        </Link>
        <Link
          to="/profile"
          aria-label="个人中心"
          className="rounded-chip focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <Avatar
            src={resolveMediaUrl(user?.avatarUrl) || undefined}
            name={user?.username ?? '小满'}
            size={36}
          />
        </Link>
      </div>
    </header>
  )
}

/** 导航级搜索：匹配主导航页面（不新增后端接口，契约不变） */
function TopbarSearch() {
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState('')
  const [open, setOpen] = useState(false)
  const blurTimer = useRef<number | null>(null)

  const results = useMemo(() => searchNavItems(keyword), [keyword])

  const go = (to: string) => {
    setKeyword('')
    setOpen(false)
    navigate(to)
  }

  return (
    <div className="relative">
      <div className="flex h-11 w-64 items-center gap-2 rounded-chip bg-softPink px-4 text-secondary focus-within:ring-2 focus-within:ring-brand">
        <Icon name="search" size={16} className="shrink-0 text-muted" />
        <input
          type="search"
          value={keyword}
          placeholder="搜索回忆、相册、计划"
          aria-label="搜索页面"
          onChange={(event) => {
            setKeyword(event.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            blurTimer.current = window.setTimeout(() => setOpen(false), 120)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && results[0]) go(results[0].to)
            if (event.key === 'Escape') setOpen(false)
          }}
          className="w-full bg-transparent text-body text-ink outline-none placeholder:text-muted"
        />
      </div>

      {open && keyword.trim() ? (
        <div
          role="listbox"
          aria-label="搜索结果"
          className="absolute right-0 top-[52px] z-40 w-72 overflow-hidden rounded-card border border-subtle bg-surface p-2 shadow-card"
          onMouseDown={() => {
            if (blurTimer.current) window.clearTimeout(blurTimer.current)
          }}
        >
          {results.length === 0 ? (
            <p className="px-3 py-3 text-body text-muted">没有匹配的页面</p>
          ) : (
            results.map((item) => (
              <button
                key={item.to}
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => go(item.to)}
                className={cx(
                  'flex min-h-11 w-full items-center gap-3 rounded-input px-3 text-left text-body',
                  'text-secondary hover:bg-softPink hover:text-ink',
                )}
              >
                <Icon name={item.icon} size={18} className="text-muted" />
                {item.label}
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  )
}

export default Topbar
