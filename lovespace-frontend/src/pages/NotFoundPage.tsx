import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Icon } from '../components/common/Icon'

/** 404：沿用同一套 token 与侧栏壳（清单 6.10） */
export default function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-card bg-brand-light text-brand">
        <Icon name="search" size={28} />
      </span>
      <div>
        <p className="font-numeral text-numeral font-semibold text-brand">404</p>
        <h1 className="mt-2 text-pageTitle text-ink">这一页不见了</h1>
        <p className="mt-2 max-w-md text-body text-secondary">
          可能是链接过期，或者这条回忆已经被删掉了。
        </p>
      </div>
      <div className="flex gap-3">
        <Link to="/couple">
          <Button>回到首页</Button>
        </Link>
        <Link to="/timeline">
          <Button variant="secondary">去时间轴看看</Button>
        </Link>
      </div>
    </div>
  )
}
