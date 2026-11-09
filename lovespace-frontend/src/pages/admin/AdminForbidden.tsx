import { Link } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/common/Icon'

/** 403：无管理员权限（D4：token 重绘，无设计稿） */
export default function AdminForbidden() {
  return (
    <div className="flex min-h-screen min-w-[1280px] items-center justify-center bg-canvas px-page">
      <Card padding="lg" className="max-w-md text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-card bg-brand-light text-brand">
          <Icon name="lock" size={28} />
        </span>
        <h1 className="mt-4 text-pageTitle text-ink">没有访问权限</h1>
        <p className="mt-2 text-body text-secondary">
          当前账号不是管理员。如需开通，请联系空间维护者。
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/couple">
            <Button variant="secondary">返回前台</Button>
          </Link>
          <Link to="/admin/login">
            <Button>换个账号登录</Button>
          </Link>
        </div>
      </Card>
    </div>
  )
}
