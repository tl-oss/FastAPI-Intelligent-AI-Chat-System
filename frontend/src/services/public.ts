import api from '@/lib/api'
import type { Announcement } from '@/types'

export const publicApi = {
  getAnnouncements: () => api.get<Announcement[]>('/public/announcements'),
  healthCheck: () => api.get('/public/health'),
}
