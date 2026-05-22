import { useState, useEffect } from 'react'
import { User as UserIcon, Mail, Edit3, Save, Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { authApi } from '@/services/auth'
import { useAuthStore } from '@/store/auth'
import { cn } from '@/lib/utils'

type FormData = {
  username: string
  bio: string
}

export default function Settings() {
  const { user, setUser } = useAuthStore()
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    defaultValues: {
      username: user?.username || '',
      bio: user?.bio || '',
    },
  })

  useEffect(() => {
    if (user) {
      reset({
        username: user.username,
        bio: user.bio || '',
      })
    }
  }, [user])

  const onSubmit = async (data: FormData) => {
    setIsSaving(true)
    try {
      const res = await authApi.updateMe(data)
      setUser(res.data)
      setIsEditing(false)
      toast.success('个人信息已更新')
    } catch (e) {
      toast.error('更新失败')
    } finally {
      setIsSaving(false)
    }
  }

  if (!user) return null

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8">
          <h1 className="text-2xl font-bold">设置</h1>
          <p className="mt-1 text-gray-500 dark:text-gray-400">管理您的个人信息和账户设置</p>
        </div>

        <div className="card p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold">个人信息</h2>
            {!isEditing ? (
              <button
                onClick={() => setIsEditing(true)}
                className="btn-ghost text-sm"
              >
                <Edit3 className="h-4 w-4" />
                编辑
              </button>
            ) : (
              <button
                onClick={() => {
                  setIsEditing(false)
                  reset()
                }}
                className="btn-ghost text-sm text-gray-500"
              >
                取消
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="flex items-center gap-6 mb-8">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-400 to-purple-500 text-3xl font-bold text-white">
                {user.username.charAt(0).toUpperCase()}
              </div>
              <div>
                <h3 className="text-xl font-semibold">{user.username}</h3>
                <p className="text-gray-500 dark:text-gray-400">{user.email}</p>
              </div>
            </div>

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                <UserIcon className="h-4 w-4" />
                用户名
              </label>
              {isEditing ? (
                <input
                  type="text"
                  className={cn('input', errors.username && 'border-red-500 focus:ring-red-500')}
                  {...register('username', {
                    required: '请输入用户名',
                    minLength: { value: 3, message: '用户名至少3位' },
                  })}
                />
              ) : (
                <div className="input bg-gray-50 dark:bg-gray-700/50">{user.username}</div>
              )}
              {errors.username && (
                <p className="mt-1 text-xs text-red-500">{errors.username.message}</p>
              )}
            </div>

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                <Mail className="h-4 w-4" />
                邮箱地址
              </label>
              <div className="input bg-gray-50 dark:bg-gray-700/50">{user.email}</div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">邮箱地址不可修改</p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                个人简介
              </label>
              {isEditing ? (
                <textarea
                  rows={4}
                  placeholder="介绍一下自己..."
                  className="input resize-none"
                  {...register('bio')}
                />
              ) : (
                <div className="input bg-gray-50 dark:bg-gray-700/50 min-h-[100px]">
                  {user.bio || '暂无个人简介'}
                </div>
              )}
            </div>

            {isEditing && (
              <button type="submit" disabled={isSaving} className="btn-primary">
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    保存中...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    保存修改
                  </>
                )}
              </button>
            )}
          </form>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4">账户信息</h2>
          <div className="space-y-4">
            <div className="flex justify-between py-3 border-b dark:border-gray-700">
              <span className="text-gray-500 dark:text-gray-400">账户状态</span>
              <span className={user.is_active ? 'badge badge-success' : 'badge badge-danger'}>
                {user.is_active ? '正常' : '已禁用'}
              </span>
            </div>
            <div className="flex justify-between py-3 border-b dark:border-gray-700">
              <span className="text-gray-500 dark:text-gray-400">注册时间</span>
              <span className="text-sm">
                {new Date(user.created_at).toLocaleDateString('zh-CN')}
              </span>
            </div>
            <div className="flex justify-between py-3 border-b dark:border-gray-700">
              <span className="text-gray-500 dark:text-gray-400">最后登录</span>
              <span className="text-sm">
                {user.last_login_at
                  ? new Date(user.last_login_at).toLocaleString('zh-CN')
                  : '首次登录'}
              </span>
            </div>
            <div className="flex justify-between py-3">
              <span className="text-gray-500 dark:text-gray-400">累计使用 Token</span>
              <span className="font-semibold">{user.total_tokens_used.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
