import { useState, useEffect } from 'react'
import { Users as UsersIcon, MessageSquare, TrendingUp, DollarSign, Activity, UserPlus, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { adminApi } from '@/services/admin'
import { cn, formatCurrency } from '@/lib/utils'
import type { SystemStats } from '@/types'

export default function Dashboard() {
  const [stats, setStats] = useState<SystemStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    setIsLoading(true)
    try {
      const res = await adminApi.getStats()
      setStats(res.data)
    } catch (e) {
      toast.error('加载统计数据失败')
    } finally {
      setIsLoading(false)
    }
  }

  const statCards = stats
    ? [
        {
          icon: UsersIcon,
          label: '总用户数',
          value: stats.total_users.toLocaleString(),
          change: `+${stats.today_new_users} 今日新用户`,
          color: 'from-blue-500 to-cyan-500',
          bgColor: 'bg-blue-100 dark:bg-blue-900/30',
          iconColor: 'text-blue-600 dark:text-blue-400',
        },
        {
          icon: Activity,
          label: '活跃用户',
          value: stats.active_users.toLocaleString(),
          change: `${stats.today_active_users} 今日活跃`,
          color: 'from-emerald-500 to-teal-500',
          bgColor: 'bg-emerald-100 dark:bg-emerald-900/30',
          iconColor: 'text-emerald-600 dark:text-emerald-400',
        },
        {
          icon: MessageSquare,
          label: '总会话数',
          value: stats.total_sessions.toLocaleString(),
          change: `${stats.total_messages.toLocaleString()} 条消息`,
          color: 'from-brand-500 to-purple-500',
          bgColor: 'bg-brand-100 dark:bg-brand-900/30',
          iconColor: 'text-brand-600 dark:text-brand-400',
        },
        {
          icon: DollarSign,
          label: '总营收',
          value: formatCurrency(stats.total_revenue),
          change: `${stats.total_tokens.toLocaleString()} Token`,
          color: 'from-orange-500 to-red-500',
          bgColor: 'bg-orange-100 dark:bg-orange-900/30',
          iconColor: 'text-orange-600 dark:text-orange-400',
        },
      ]
    : []

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">仪表盘</h1>
        <p className="mt-1 text-gray-500 dark:text-gray-400">查看系统整体运营情况</p>
      </div>

      <div className="grid gap-4 mb-8 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card, index) => (
          <div key={index} className="card p-6">
            <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">{card.label}</p>
              <p className="mt-1 text-3xl font-bold">{card.value}</p>
              <p className="mt-2 text-xs text-gray-400">{card.change}</p>
            </div>
            <div className={cn('flex h-12 w-12 items-center justify-center rounded-xl', card.bgColor)}>
              <card.icon className={cn('h-6 w-6', card.iconColor)} />
            </div>
          </div>
        </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4">快捷操作</h2>
          <div className="grid gap-3">
            <button className="flex items-center gap-3 rounded-lg p-4 text-left hover:bg-gray-50 dark:hover:bg-gray-800">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
                <UserPlus className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="font-medium">创建用户管理</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">管理平台用户</p>
              </div>
            </button>
            <button className="flex items-center gap-3 rounded-lg p-4 text-left hover:bg-gray-50 dark:hover:bg-gray-800">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
                <TrendingUp className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="font-medium">查看用量统计</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">查看详细使用数据</p>
              </div>
            </button>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4">系统信息</h2>
          <div className="space-y-4">
            <div className="flex justify-between py-3 border-b dark:border-gray-700">
              <span className="text-gray-500 dark:text-gray-400">平台名称</span>
              <span className="font-medium">AI Chat Platform</span>
            </div>
            <div className="flex justify-between py-3 border-b dark:border-gray-700">
              <span className="text-gray-500 dark:text-gray-400">版本</span>
              <span className="font-medium">v1.0.0</span>
            </div>
            <div className="flex justify-between py-3 border-b dark:border-gray-700">
              <span className="text-gray-500 dark:text-gray-400">状态</span>
              <span className="badge badge-success">运行中</span>
            </div>
            <div className="flex justify-between py-3">
              <span className="text-gray-500 dark:text-gray-400">累计Token单价</span>
              <span className="font-medium">¥0.002 / 1K</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
