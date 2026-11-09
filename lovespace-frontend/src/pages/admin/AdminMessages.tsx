import { AdminCrudPage } from './AdminCrudPage'
import { messagesConfig } from './configs'

/** 私信管理（D4：AdminCrudPage 模板 + 配置） */
export default function AdminMessages() {
  return <AdminCrudPage config={messagesConfig} />
}
