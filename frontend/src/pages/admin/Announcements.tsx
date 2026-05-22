import { useState, useEffect } from 'react'
import { Plus, Edit2, Trash2, Loader2, Bell, Calendar, ToggleLeft, ToggleRight } from 'lucide-react'
import { toast } from 'sonner'
import { adminApi } from '@/services/admin'
import { formatDate } from '@/lib/utils'
import type { Announcement } from '@/types'

export default function Announcements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null)
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    is_active: true,
    priority: 0,
  })

  useEffect(() => {
    loadAnnouncements()
  }, [])

  const loadAnnouncements = async () => {
    setIsLoading(true)
    try {
      const res = await adminApi.getAnnouncements()
      setAnnouncements(res.data)
    } catch (e) {
      toast.error('加载公告失败')
    } finally {
      setIsLoading(false)
    }
  }

  const handleOpenModal = (announcement?: Announcement) => {
    if (announcement) {
      setEditingAnnouncement(announcement)
      setFormData({
        title: announcement.title,
        content: announcement.content,
        is_active: announcement.is_active,
        priority: announcement.priority,
      })
    } else {
      setEditingAnnouncement(null)
      setFormData({ title: '', content: '', is_active: true, priority: 0 })
    }
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!formData.title.trim() || !formData.content.trim()) {
      toast.error('请填写标题和内容')
      return
    }

    try {
      if (editingAnnouncement) {
        const res = await adminApi.updateAnnouncement(editingAnnouncement.id, formData)
        setAnnouncements((prev) =>
          prev.map((a) => (a.id === editingAnnouncement.id ? res.data : a))
        )
        toast.success('公告已更新')
      } else {
        const res = await adminApi.createAnnouncement(formData)
        setAnnouncements((prev) => [res.data, ...prev])
        toast.success('公告已创建')
      }
      setShowModal(false)
    } catch (e) {
      toast.error('保存失败')
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这个公告吗？')) return
    try {
      await adminApi.deleteAnnouncement(id)
      setAnnouncements((prev) => prev.filter((a) => a.id !== id))
      toast.success('公告已删除')
    } catch (e) {
      toast.error('删除失败')
    }
  }

  const handleToggleActive = async (announcement: Announcement) => {
    try {
      const res = await adminApi.updateAnnouncement(announcement.id, {
        is_active: !announcement.is_active,
      })
      setAnnouncements((prev) =>
        prev.map((a) => (a.id === announcement.id ? res.data : a))
      )
    } catch (e) {
      toast.error('更新失败')
    }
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
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">公告管理</h1>
          <p className="mt-1 text-gray-500 dark:text-gray-400">管理平台公告和通知</p>
        </div>
        <button onClick={() => handleOpenModal()} className="btn-primary">
          <Plus className="h-4 w-4" />
          新建公告
        </button>
      </div>

      <div className="space-y-4">
        {announcements.length === 0 ? (
          <div className="card p-12 text-center">
            <Bell className="mx-auto mb-4 h-12 w-12 text-gray-300 dark:text-gray-700" />
            <p className="text-gray-500 dark:text-gray-400">暂无公告，创建第一条公告吧</p>
          </div>
        ) : (
          announcements.map((announcement) => (
            <div key={announcement.id} className="card p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold">{announcement.title}</h3>
                    {announcement.is_active ? (
                      <span className="badge badge-success">已启用</span>
                    ) : (
                      <span className="badge badge-warning">已禁用</span>
                    )}
                    {announcement.priority > 0 && (
                      <span className="badge badge-danger">优先级 {announcement.priority}</span>
                    )}
                  </div>
                  <p className="text-gray-600 dark:text-gray-400 whitespace-pre-wrap">
                    {announcement.content}
                  </p>
                  <div className="mt-4 flex items-center gap-4 text-sm text-gray-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      {formatDate(announcement.created_at)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleActive(announcement)}
                    className="btn-ghost p-2"
                    title={announcement.is_active ? '禁用' : '启用'}
                  >
                    {announcement.is_active ? (
                      <ToggleRight className="h-5 w-5 text-green-500" />
                    ) : (
                      <ToggleLeft className="h-5 w-5 text-gray-400" />
                    )}
                  </button>
                  <button
                    onClick={() => handleOpenModal(announcement)}
                    className="btn-ghost p-2"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(announcement.id)}
                    className="btn-ghost p-2 text-red-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card w-full max-w-lg p-6">
            <h3 className="text-lg font-semibold mb-4">
              {editingAnnouncement ? '编辑公告' : '新建公告'}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium">标题</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="请输入公告标题"
                  className="input"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium">内容</label>
                <textarea
                  rows={4}
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="请输入公告内容"
                  className="input resize-none"
                />
              </div>
              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm">立即启用</span>
                </label>
                <div className="flex items-center gap-2">
                  <label className="text-sm">优先级</label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 0 })}
                    className="input w-20 py-1"
                  />
                </div>
              </div>
            </div>
            <div className="mt-6 flex gap-3 justify-end">
              <button onClick={() => setShowModal(false)} className="btn-secondary">
                取消
              </button>
              <button onClick={handleSave} className="btn-primary">
                {editingAnnouncement ? '更新' : '创建'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
