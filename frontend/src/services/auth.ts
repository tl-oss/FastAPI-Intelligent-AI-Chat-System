import api from '@/lib/api'
import type { AuthResponse, TokenResponse, User } from '@/types'

export const authApi = {
  register: (data: { email: string; username: string; password: string }) =>
    api.post<AuthResponse>('/auth/register', data),

  login: (data: { username: string; password: string }) => {
    const formData = new FormData()
    formData.append('username', data.username)
    formData.append('password', data.password)
    return api.post<AuthResponse>('/auth/login', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  refreshToken: (refresh_token: string) =>
    api.post<TokenResponse>('/auth/refresh', { refresh_token }),

  getMe: () => api.get<User>('/auth/me'),

  updateMe: (data: { username?: string; avatar?: string; bio?: string }) =>
    api.put<User>('/auth/me', data),

  logout: () => api.post('/auth/logout'),
}
