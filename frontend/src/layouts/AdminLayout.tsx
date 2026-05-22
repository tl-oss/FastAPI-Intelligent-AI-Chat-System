import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Bell,
  Settings as SettingsIcon,
  Shield,
  LogOut,
  ArrowLeft,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/auth'
import { toast } from 'sonner'
import { authApi } from '@/services/auth'

export default function AdminLayout() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  if (user && !user.is_admin) {
    return (
      <div className="flex h-screen items-center justify-center">
      <div className="card p-8 text-center">
        <Shield className="mx-auto mb-4 h-16 w-16 text-red-500" />
        <h2 className="text-xl font-bold mb-2">访问被拒绝</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-4">您没有管理员权限</p>
        <button onClick={() => navigate('/')} className="btn-primary">
          <ArrowLeft className="h-4 w-4" />
          返回首页
        </button>
      </div>
    </div>
    )
  }

  const handleLogout = async () => {
    try {
      await authApi.logout()
    } catch (e) {
      // ignore
    }
    logout()
    toast.success('已退出登录')
    navigate('/login')
  }

  const navItems = [
    { to: '/admin', icon: LayoutDashboard, label: '仪表盘', end: true },
    { to: '/admin/users', icon: Users, label: '用户管理' },
    { to: '/admin/announcements', icon: Bell, label: '公告管理' },
    { to: '/admin/config', icon: SettingsIcon, label: '系统配置' },
  ]

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      <aside className="w-64 border-r border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="flex h-16 items-center border-b px-6 dark:border-gray-800">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-purple-600">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <span className="font-bold">管理后台</span>
          </div>
        </div>

        <nav className="p-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all',
                  isActive
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/20 dark:text-brand-400'
                    : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
                )
              }
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </NavLink>
          ))}

          <button
            onClick={() => navigate('/')}
            className="mt-4 w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
          >
            <ArrowLeft className="h-5 w-5" />
            返回前台
          </button>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
          >
            <LogOut className="h-5 w-5" />
            退出登录
          </button>
        </nav>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  )
}
