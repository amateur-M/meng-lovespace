import type { ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from '../components/layout/AppShell'
import { AdminShell } from '../components/layout/AdminShell'
import { Spinner } from '../components/ui/Spinner'
import { Showcase } from '../components/ui/_showcase'
import { isAdminUser } from '../utils/adminRole'
import { useAuthStore } from '../stores/authStore'
import { ErrorBoundary } from './ErrorBoundary'
import Home from '../pages/Home'
import Auth from '../pages/Auth'
import Profile from '../pages/Profile'
import Timeline from '../pages/Timeline'
import AlbumList from '../pages/album/AlbumList'
import AlbumDetail from '../pages/album/AlbumDetail'
import ChatPage from '../pages/chat/ChatPage'
import PlanPage from '../pages/plan/PlanPage'
import Memorial from '../pages/Memorial'
import EmotionAnalysis from '../pages/EmotionAnalysis'
import AILoveLetter from '../pages/AILoveLetter'
import AILoveQA from '../pages/AILoveQA'
import Inbox from '../pages/Inbox'
import NotFoundPage from '../pages/NotFoundPage'
import AdminLogin from '../pages/admin/AdminLogin'
import AdminForbidden from '../pages/admin/AdminForbidden'
import AdminDashboard from '../pages/admin/AdminDashboard'
import AdminUsers from '../pages/admin/AdminUsers'
import AdminCouples from '../pages/admin/AdminCouples'
import AdminTimeline from '../pages/admin/AdminTimeline'
import AdminAlbums from '../pages/admin/AdminAlbums'
import AdminMessages from '../pages/admin/AdminMessages'
import AdminPlans from '../pages/admin/AdminPlans'
import AdminMemorialDays from '../pages/admin/AdminMemorialDays'
import AdminLoveQA from '../pages/admin/AdminLoveQA'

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
          <Route path="/love-qa" element={<AILoveQA />} />
          <Route path="/love-letter" element={<AILoveLetter />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/emotion" element={<EmotionAnalysis />} />
          <Route path="/inbox" element={<Inbox />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  )
}

export default AppRouter
