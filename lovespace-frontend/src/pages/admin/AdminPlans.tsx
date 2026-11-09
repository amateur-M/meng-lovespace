import { AdminCrudPage } from './AdminCrudPage'
import { plansConfig } from './configs'

/** 共同计划（D4：AdminCrudPage 模板 + 配置） */
export default function AdminPlans() {
  return <AdminCrudPage config={plansConfig} />
}
