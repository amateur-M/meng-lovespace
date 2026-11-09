import { AdminCrudPage } from './AdminCrudPage'
import { memorialConfig } from './configs'

/** 纪念日（D4：AdminCrudPage 模板 + 配置） */
export default function AdminMemorialDays() {
  return <AdminCrudPage config={memorialConfig} />
}
