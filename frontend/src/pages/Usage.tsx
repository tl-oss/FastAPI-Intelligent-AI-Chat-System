import { useState, useEffect } from 'react'
import { BarChart3, TrendingUp, DollarSign, MessageSquare, Clock, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { chatApi } from '@/services/chat'
import { useAuthStore } from '@/store/auth'
import { cn, formatCurrency, formatDate } from '@/lib/utils'
import type { UsageStats, TokenUsage } from '@/types'

const periods = [
  { key: 'day', label: '今日' },
  { key: 'week', label: '本周' },
  { key: 'month', label: '本月' },
  { key: 'year', label: '全年' },
]

export default function Usage() {
  const [activePeriod, setActivePeriod] = useState<'day' | 'week' | 'month' | 'year'>('month')
  const [stats, setStats] = useState<UsageStats | null>(null)
  const [history, setHistory] = useState<TokenUsage[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const { user } = useAuthStore()

  useEffect(() => {
    loadData()
  }, [activePeriod])

  const loadData = async () => {
    setIsLoading(true)
    try {
      const [statsRes, historyRes] = await Promise.all([
        chatApi.getUsageStats(activePeriod),
        chatApi.getUsageHistory({ limit: 20 }),
      ])
      setStats(statsRes.data)
      setHistory(historyRes.data)
    } catch (e) {
      toast.error('加载用量数据失败')
    } finally {
      setIsLoading(false)
    }
  }

  const statCards = stats
    ? [
        {
          icon: MessageSquare,
          label: '对话次数',
          value: stats.message_count.toString(),
          color: 'from-blue-500 to-cyan-500',
        },
        {
          icon: Clock,
          label: '会话数量',
          value: stats.session_count.toString(),
          color: 'from-emerald-500 to-teal-500',
        },
        {
          icon: TrendingUp,
          label: '消耗 Token',
          value: stats.total_tokens.toLocaleString(),
          color: 'from-brand-500 to-purple-500',
        },
        {
          icon: DollarSign,
          label: '消费金额',
          value: formatCurrency(stats.total_cost),
          color: 'from-orange-500 to-red-500',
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
    <div className="h-full overflow-y-auto p-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">用量统计</h1>
            <p className="mt-1 text-gray-500 dark:text-gray-400">查看您的 API 用量和消费记录</p>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
            {periods.map((p) => (
              <button
                key={p.key}
                onClick={() => setActivePeriod(p.key as any)}
                className={cn(
                  'rounded-lg px-4 py-1.5 text-sm font-medium transition-all',
                  activePeriod === p.key
                    ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white'
                    : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {user && (
          <div className="mb-8 rounded-2xl bg-gradient-to-r from-brand-500 to-purple-600 p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90">当前余额</p>
                <p className="text-3xl font-bold mt-1">{formatCurrency(user.balance)}</p>
              </div>
              <div className="h-16 w-16 rounded-2xl bg-white/20 flex items-center justify-center">
                <DollarSign className="h-8 w-8" />
              </div>
            </div>
          </div>
        )}

        <div className="mb-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {statCards.map((card, index) => (
            <div key={index} className="card p-5">
              <div className="flex items-center justify-between mb-4">
                <div
                  className={cn(
                    'flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br',
                    card.color
                  )}
                >
                  <card.icon className="h-5 w-5 text-white" />
                </div>
              </div>
              <div className="text-2xl font-bold">{card.value}</div>
              <div className="text-sm text-gray-500 dark:text-gray-400">{card.label}</div>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="flex items-center justify-between p-6 border-b dark:border-gray-700">
            <h2 className="text-lg font-semibold">消费记录</h2>
            <BarChart3 className="h-5 w-5 text-gray-400" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-800/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    模型
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    Prompt Token
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    Completion Token
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    总计
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    费用
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    时间
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y dark:divide-gray-700">
                {history.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                      暂无消费记录
                    </td>
                  </tr>
                ) : (
                  history.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <span className="badge badge-primary">{item.model}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {item.prompt_tokens.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {item.completion_tokens.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        {item.total_tokens.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-red-500">
                        -{formatCurrency(item.cost)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {formatDate(item.created_at)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
