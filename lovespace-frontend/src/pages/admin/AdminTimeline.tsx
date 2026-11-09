import { AdminCrudPage } from './AdminCrudPage'
import { timelineConfig } from './configs'

/** 时间轴记录（D4：AdminCrudPage 模板 + 配置） */
export default function AdminTimeline() {
  return <AdminCrudPage config={timelineConfig} />
}
