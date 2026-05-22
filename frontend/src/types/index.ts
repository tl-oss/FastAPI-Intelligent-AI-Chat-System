export interface User {
  id: number
  email: string
  username: string
  avatar: string | null
  is_active: boolean
  is_admin: boolean
  balance: number
  total_tokens_used: number
  bio: string | null
  created_at: string
  last_login_at: string | null
}

export interface AuthResponse {
  access_token: string
  refresh_token: string
  token_type: string
  user: User
}

export interface TokenResponse {
  access_token: string
  token_type: string
}

export interface ChatSession {
  id: number
  title: string
  model: string
  system_prompt: string | null
  temperature: number
  max_tokens: number
  is_active: boolean
  created_at: string
  updated_at: string | null
  message_count: number
}

export interface Message {
  id: number
  session_id: number
  role: 'user' | 'assistant' | 'system'
  content: string
  file_ids: number[]
  metadata: Record<string, any>
  created_at: string
}

export interface TokenUsage {
  id: number
  model: string
  prompt_tokens: number
  completion_tokens: number
  total_tokens: number
  cost: number
  created_at: string
}

export interface UsageStats {
  total_tokens: number
  total_cost: number
  session_count: number
  message_count: number
  period: string
}

export interface FileItem {
  id: number
  filename: string
  original_filename: string
  file_size: number
  mime_type: string | null
  description: string | null
  created_at: string
}

export interface SystemStats {
  total_users: number
  active_users: number
  total_sessions: number
  total_messages: number
  total_tokens: number
  total_revenue: number
  today_new_users: number
  today_active_users: number
}

export interface Announcement {
  id: number
  title: string
  content: string
  is_active: boolean
  priority: number
  created_at: string
}

export interface SystemConfig {
  id: number
  key: string
  value: any
  description: string | null
  created_at: string
  updated_at: string | null
}
