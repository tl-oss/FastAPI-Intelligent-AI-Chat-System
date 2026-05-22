import api from '@/lib/api'
import type { SystemStats, User, TokenUsage, SystemConfig, Announcement } from '@/types'

export const adminApi = {
  getStats: () => api.get<SystemStats>('/admin/stats'),

  getUsers: (params?: { skip?: number; limit?: number; search?: string; is_active?: boolean }) =>
    api.get<User[]>('/admin/users', { params }),

  getUserDetail: (id: number) => api.get<User>(`/admin/users/${id}`),

  updateUser: (id: number, data: Partial<User>) =>
    api.put<User>(`/admin/users/${id}`, data),

  getUserUsage: (id: number, params?: { skip?: number; limit?: number }) =>
    api.get<TokenUsage[]>(`/admin/users/${id}/usage`, { params }),

  getConfigs: () => api.get<SystemConfig[]>('/admin/configs'),

  updateConfig: (key: string, data: { value: any; description?: string }) =>
    api.put<SystemConfig>(`/admin/configs/${key}`, data),

  getAnnouncements: (params?: { is_active?: boolean }) =>
    api.get<Announcement[]>('/admin/announcements', { params }),

  createAnnouncement: (data: { title: string; content: string; is_active?: boolean; priority?: number }) =>
    api.post<Announcement>('/admin/announcements', data),

  updateAnnouncement: (id: number, data: Partial<Announcement>) =>
    api.put<Announcement>(`/admin/announcements/${id}`, data),

  deleteAnnouncement: (id: number) => api.delete(`/admin/announcements/${id}`),

  getSessions: (params?: { skip?: number; limit?: number }) =>
    api.get<any[]>('/admin/sessions', { params }),
}
