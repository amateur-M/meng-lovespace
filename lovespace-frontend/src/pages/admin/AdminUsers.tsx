import { AdminCrudPage } from './AdminCrudPage'
import { usersConfig } from './configs'

/** 用户管理（D4：AdminCrudPage 模板 + 配置） */
export default function AdminUsers() {
  return <AdminCrudPage config={usersConfig} />
}
