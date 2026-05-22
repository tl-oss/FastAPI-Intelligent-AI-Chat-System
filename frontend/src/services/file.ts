import api from '@/lib/api'
import type { FileItem } from '@/types'

export const fileApi = {
  getFiles: (params?: { skip?: number; limit?: number }) =>
    api.get<FileItem[]>('/files', { params }),

  uploadFile: (file: File, description?: string) => {
    const formData = new FormData()
    formData.append('file', file)
    if (description) {
      formData.append('description', description)
    }
    return api.post<FileItem>('/files/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  getFileInfo: (id: number) => api.get<FileItem>(`/files/${id}`),

  downloadFile: (id: number) =>
    api.get(`/files/${id}/download`, { responseType: 'blob' }),

  updateFile: (id: number, data: { description?: string }) =>
    api.put<FileItem>(`/files/${id}`, data),

  deleteFile: (id: number) => api.delete(`/files/${id}`),
}
