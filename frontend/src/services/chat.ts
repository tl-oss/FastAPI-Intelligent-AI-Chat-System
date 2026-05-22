import api from '@/lib/api'
import type { ChatSession, Message, TokenUsage, UsageStats } from '@/types'

export const chatApi = {
  getSessions: (params?: { skip?: number; limit?: number }) =>
    api.get<ChatSession[]>('/chat/sessions', { params }),

  createSession: (data: {
    title?: string
    model?: string
    system_prompt?: string
    temperature?: number
    max_tokens?: number
  }) => api.post<ChatSession>('/chat/sessions', data),

  getSession: (id: number) => api.get<ChatSession>(`/chat/sessions/${id}`),

  updateSession: (id: number, data: Partial<ChatSession>) =>
    api.put<ChatSession>(`/chat/sessions/${id}`, data),

  deleteSession: (id: number) => api.delete(`/chat/sessions/${id}`),

  getMessages: (sessionId: number, params?: { skip?: number; limit?: number }) =>
    api.get<Message[]>(`/chat/sessions/${sessionId}/messages`, { params }),

  createMessage: (sessionId: number, data: { content: string; role?: string; file_ids?: number[] }) =>
    api.post<Message>(`/chat/sessions/${sessionId}/messages`, data),

  getUsageStats: (period: 'day' | 'week' | 'month' | 'year') =>
    api.get<UsageStats>(`/chat/usage/${period}`),

  getUsageHistory: (params?: { skip?: number; limit?: number }) =>
    api.get<TokenUsage[]>('/chat/usage', { params }),
}
