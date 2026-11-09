import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

/**
 * 用户端布局壳（清单 6.8 / D3）：
 * 固定 240px 侧栏 + 64px 顶栏 + 48px 页边距、无 Footer；
 * 根容器 min-width 1280px，<1280 时横向滚动只读降级，不做移动端版式。
 */
export function AppShell() {
  return (
    <div className="flex min-h-screen min-w-[1280px] bg-canvas">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main id="main" className="flex-1 px-page pb-page pt-section">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AppShell
