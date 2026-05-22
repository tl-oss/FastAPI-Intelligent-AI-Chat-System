import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useAuthStore } from '@/store/auth'
import { authApi } from '@/services/auth'
import Login from '@/pages/Login'
import Register from '@/pages/Register'
import ChatLayout from '@/layouts/ChatLayout'
import Chat from '@/pages/Chat'
import Files from '@/pages/Files'
import Usage from '@/pages/Usage'
import Settings from '@/pages/Settings'
import AdminLayout from '@/layouts/AdminLayout'
import Dashboard from '@/pages/admin/Dashboard'
import Users from '@/pages/admin/Users'
import Announcements from '@/pages/admin/Announcements'
import Config from '@/pages/admin/Config'

function App() {
  const { isAuthenticated, isLoading, setAuth, logout } = useAuthStore()
  const navigate = useNavigate()

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      authApi.getMe().then((res) => {
        setAuth({
          accessToken: localStorage.getItem('access_token')!,
          refreshToken: localStorage.getItem('refresh_token')!,
          user: res.data,
        })
      }).catch(() => {
        logout()
        navigate('/login')
      })
    }
  }, [isAuthenticated, isLoading])

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-brand-500 border-t-transparent"></div>
      </div>
    )
  }

  return (
    <Routes>
      <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to="/" />} />
      <Route path="/register" element={!isAuthenticated ? <Register /> : <Navigate to="/" />} />

      <Route element={<ChatLayout />}>
        <Route path="/" element={isAuthenticated ? <Chat /> : <Navigate to="/login" />} />
        <Route path="/c/:sessionId" element={isAuthenticated ? <Chat /> : <Navigate to="/login" />} />
        <Route path="/files" element={isAuthenticated ? <Files /> : <Navigate to="/login" />} />
        <Route path="/usage" element={isAuthenticated ? <Usage /> : <Navigate to="/login" />} />
        <Route path="/settings" element={isAuthenticated ? <Settings /> : <Navigate to="/login" />} />
      </Route>

      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={isAuthenticated ? <Dashboard /> : <Navigate to="/login" />} />
        <Route path="users" element={isAuthenticated ? <Users /> : <Navigate to="/login" />} />
        <Route path="announcements" element={isAuthenticated ? <Announcements /> : <Navigate to="/login" />} />
        <Route path="config" element={isAuthenticated ? <Config /> : <Navigate to="/login" />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
