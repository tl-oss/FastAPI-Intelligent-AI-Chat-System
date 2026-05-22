import { useState, useEffect } from 'react'
import { Settings, Save, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { adminApi } from '@/services/admin'
import type { SystemConfig } from '@/types'

export default function Config() {
  const [configs, setConfigs] = useState<SystemConfig[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const [editDescription, setEditDescription] = useState('')

  useEffect(() => {
    loadConfigs()
  }, [])

  const loadConfigs = async () => {
    setIsLoading(true)
    try {
      const res = await adminApi.getConfigs()
      setConfigs(res.data)
    } catch (e) {
      toast.error('加载配置失败')
    } finally {
      setIsLoading(false)
    }
  }

  const handleEdit = (config: SystemConfig) => {
    setEditingKey(config.key)
    setEditValue(typeof config.value === 'object' ? JSON.stringify(config.value, null, 2) : String(config.value))
    setEditDescription(config.description || '')
  }

  const handleSave = async (key: string) => {
    try {
      let value: any = editValue
      try {
        value = JSON.parse(editValue)
      } catch {
        if (editValue === 'true') value = true
        else if (editValue === 'false') value = false
        else if (!isNaN(parseFloat(editValue)) && editValue.trim() !== '') value = parseFloat(editValue)
      }

      const res = await adminApi.updateConfig(key, {
        value,
        description: editDescription || undefined,
      })
      setConfigs((prev) => prev.map((c) => (c.key === key ? res.data : c)))
      setEditingKey(null)
      toast.success('配置已更新')
    } catch (e) {
      toast.error('保存失败，请检查 JSON 格式')
    }
  }

  const displayValue = (value: any) => {
    if (typeof value === 'object') {
      return JSON.stringify(value, null, 2)
    }
    return String(value)
  }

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
        <h1 className="text-2xl font-bold">系统配置</h1>
        <p className="mt-1 text-gray-500 dark:text-gray-400">管理系统运行参数和配置</p>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400 w-48">
                  配置键
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                  配置值
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400 w-64">
                  描述
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400 w-24">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-gray-700">
              {configs.map((config) => (
                <tr key={config.key} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-6 py-4 whitespace-nowrap font-mono text-sm text-brand-600 dark:text-brand-400">
                    {config.key}
                  </td>
                  <td className="px-6 py-4">
                    {editingKey === config.key ? (
                      <textarea
                        rows={3}
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        className="input font-mono text-sm"
                      />
                    ) : (
                      <pre className="whitespace-pre-wrap font-mono text-sm bg-gray-50 dark:bg-gray-800 p-2 rounded-lg max-h-32 overflow-y-auto">
                        {displayValue(config.value)}
                      </pre>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {editingKey === config.key ? (
                      <input
                        type="text"
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        placeholder="配置描述"
                        className="input text-sm"
                      />
                    ) : (
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {config.description || '-'}
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    {editingKey === config.key ? (
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => setEditingKey(null)}
                          className="btn-ghost p-1.5 text-sm"
                        >
                          取消
                        </button>
                        <button
                          onClick={() => handleSave(config.key)}
                          className="btn-primary p-1.5 text-sm"
                        >
                          <Save className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleEdit(config)}
                        className="btn-ghost p-2"
                      >
                        <Settings className="h-4 w-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
