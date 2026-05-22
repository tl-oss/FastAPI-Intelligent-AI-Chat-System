import { create } from 'zustand'
import type { ChatSession, Message } from '@/types'

interface ChatState {
  sessions: ChatSession[]
  currentSession: ChatSession | null
  messages: Message[]
  isStreaming: boolean
  isTyping: boolean
  streamContent: string

  setSessions: (sessions: ChatSession[]) => void
  addSession: (session: ChatSession) => void
  updateSession: (session: ChatSession) => void
  deleteSession: (id: number) => void
  setCurrentSession: (session: ChatSession | null) => void
  setMessages: (messages: Message[]) => void
  addMessage: (message: Message) => void
  updateLastMessage: (message: Message) => void
  setIsStreaming: (streaming: boolean) => void
  setIsTyping: (typing: boolean) => void
  appendStreamContent: (content: string) => void
  clearStreamContent: () => void
}

export const useChatStore = create<ChatState>((set) => ({
  sessions: [],
  currentSession: null,
  messages: [],
  isStreaming: false,
  isTyping: false,
  streamContent: '',

  setSessions: (sessions) => set({ sessions }),
  addSession: (session) => set((state) => ({ sessions: [session, ...state.sessions] })),
  updateSession: (session) =>
    set((state) => ({
      sessions: state.sessions.map((s) => (s.id === session.id ? session : s)),
      currentSession:
        state.currentSession?.id === session.id ? session : state.currentSession,
    })),
  deleteSession: (id) =>
    set((state) => ({
      sessions: state.sessions.filter((s) => s.id !== id),
      currentSession: state.currentSession?.id === id ? null : state.currentSession,
    })),
  setCurrentSession: (session) => set({ currentSession: session }),
  setMessages: (messages) => set({ messages }),
  addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
  updateLastMessage: (message) =>
    set((state) => {
      const messages = [...state.messages]
      messages[messages.length - 1] = message
      return { messages, streamContent: '' }
    }),
  setIsStreaming: (isStreaming) => set({ isStreaming }),
  setIsTyping: (isTyping) => set({ isTyping }),
  appendStreamContent: (content) =>
    set((state) => ({ streamContent: state.streamContent + content })),
  clearStreamContent: () => set({ streamContent: '' }),
}))
