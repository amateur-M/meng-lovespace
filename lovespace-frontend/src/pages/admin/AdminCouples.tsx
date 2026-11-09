import { AdminCrudPage } from './AdminCrudPage'
import { couplesConfig } from './configs'

/** 情侣关系（D4：AdminCrudPage 模板 + 配置） */
export default function AdminCouples() {
  return <AdminCrudPage config={couplesConfig} />
}
