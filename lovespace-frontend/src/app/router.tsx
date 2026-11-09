import { Suspense, lazy } from 'react'
import type { ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from '../components/layout/AppShell'
import { AdminShell } from '../components/layout/AdminShell'
import { Spinner } from '../components/ui/Spinner'
import { isAdminUser } from '../utils/adminRole'
import { useAuthStore } from '../stores/authStore'
import { ErrorBoundary } from './ErrorBoundary'

/** P6：路由级分包，24 个路由按页懒加载（ECharts / AI 大页不进入首屏） */
const Home = lazy(() => import('../pages/Home'))
const Auth = lazy(() => import('../pages/Auth'))
const Profile = lazy(() => import('../pages/Profile'))
const Timeline = lazy(() => import('../pages/Timeline'))
const AlbumList = lazy(() => import('../pages/album/AlbumList'))
const AlbumDetail = lazy(() => import('../pages/album/AlbumDetail'))
const ChatPage = lazy(() => import('../pages/chat/ChatPage'))
const PlanPage = lazy(() => import('../pages/plan/PlanPage'))
const Memorial = lazy(() => import('../pages/Memorial'))
const EmotionAnalysis = lazy(() => import('../pages/EmotionAnalysis'))
const AILoveLetter = lazy(() => import('../pages/AILoveLetter'))
const LoveQAPage = lazy(() => import('../pages/loveqa/LoveQAPage'))
const Inbox = lazy(() => import('../pages/Inbox'))
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'))
const Showcase = lazy(() =>
  import('../components/ui/_showcase').then((module) => ({ default: module.Showcase })),
)
const AdminLogin = lazy(() => import('../pages/admin/AdminLogin'))
const AdminForbidden = lazy(() => import('../pages/admin/AdminForbidden'))
const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard'))
const AdminUsers = lazy(() => import('../pages/admin/AdminUsers'))
const AdminCouples = lazy(() => import('../pages/admin/AdminCouples'))
const AdminTimeline = lazy(() => import('../pages/admin/AdminTimeline'))
const AdminAlbums = lazy(() => import('../pages/admin/AdminAlbums'))
const AdminMessages = lazy(() => import('../pages/admin/AdminMessages'))
const AdminPlans = lazy(() => import('../pages/admin/AdminPlans'))
const AdminMemorialDays = lazy(() => import('../pages/admin/AdminMemorialDays'))
const AdminLoveQA = lazy(() => import('../pages/admin/AdminLoveQA'))

function FullPageLoading({ text = '正在恢复登录状态…' }: { text?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-canvas text-secondary">
      <Spinner size={28} className="text-brand" />
      <p className="text-body">{text}</p>
    </div>
  )
}

/** 用户端守卫：等待 hydrate 完成，未登录跳登录页并记录来源 */
function RequireAuth({ children }: { children: ReactNode }) {
  const location = useLocation()
  const authHydrated = useAuthStore((s) => s.authHydrated)
  const isAuthed = useAuthStore((s) => s.isAuthed)

  if (!authHydrated) return <FullPageLoading />
  if (!isAuthed) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <>{children}</>
}

/** 管理端守卫：登录 + role=ADMIN（401/403 分流） */
function RequireAdmin({ children }: { children: ReactNode }) {
  const location = useLocation()
  const authHydrated = useAuthStore((s) => s.authHydrated)
  const isAuthed = useAuthStore((s) => s.isAuthed)
  const user = useAuthStore((s) => s.user)

  if (!authHydrated) return <FullPageLoading />
  if (!isAuthed) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  if (!isAdminUser(user?.role)) return <Navigate to="/admin/forbidden" replace />
  return <>{children}</>
}

export function AppRouter() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<FullPageLoading text="加载中…" />}>
        <Routes>
          {/* 公开页 */}
          <Route path="/login" element={<Auth />} />
          <Route path="/register" element={<Auth initialTab="register" />} />
          <Route path="/showcase" element={<Showcase />} />

          {/* 管理端 */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/forbidden" element={<AdminForbidden />} />
          <Route
            path="/admin"
            element={
              <RequireAdmin>
                <AdminShell />
              </RequireAdmin>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="couples" element={<AdminCouples />} />
            <Route path="timeline" element={<AdminTimeline />} />
            <Route path="albums" element={<AdminAlbums />} />
            <Route path="messages" element={<AdminMessages />} />
            <Route path="plans" element={<AdminPlans />} />
            <Route path="memorial-days" element={<AdminMemorialDays />} />
            <Route path="love-qa" element={<AdminLoveQA />} />
          </Route>

          {/* 用户端（画板 02 即首页，`/` 重定向到 `/couple`） */}
          <Route
            element={
              <RequireAuth>
                <AppShell />
              </RequireAuth>
            }
          >
            <Route index element={<Navigate to="/couple" replace />} />
            <Route path="/couple" element={<Home />} />
            <Route path="/timeline" element={<Timeline />} />
            <Route path="/album" element={<AlbumList />} />
            <Route path="/album/:albumId" element={<AlbumDetail />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/plan" element={<PlanPage />} />
            <Route path="/memorial" element={<Memorial />} />
            <Route path="/love-qa" element={<LoveQAPage />} />
            <Route path="/love-letter" element={<AILoveLetter />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/emotion" element={<EmotionAnalysis />} />
            <Route path="/inbox" element={<Inbox />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}

export default AppRouter
