import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'
import {
  Plus,
  Trash2,
  Send,
  Paperclip,
  MessageSquare,
  Edit2,
  Check,
  X,
  Loader2,
} from 'lucide-react'
import { toast } from 'sonner'
import { useChatStore } from '@/store/chat'
import { useAuthStore } from '@/store/auth'
import { chatApi } from '@/services/chat'
import { fileApi } from '@/services/file'
import { wsService } from '@/services/websocket'
import { cn, formatDate } from '@/lib/utils'
import type { Message, ChatSession } from '@/types'

export default function Chat() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const { accessToken, user } = useAuthStore()
  const {
    sessions,
    currentSession,
    messages,
    isStreaming,
    isTyping,
    streamContent,
    setSessions,
    addSession,
    setCurrentSession,
    setMessages,
    addMessage,
    updateLastMessage,
    setIsStreaming,
    setIsTyping,
    appendStreamContent,
    clearStreamContent,
    deleteSession,
    updateSession,
  } = useChatStore()

  const [inputValue, setInputValue] = useState('')
  const [editingSessionId, setEditingSessionId] = useState<number | null>(null)
  const [editingTitle, setEditingTitle] = useState('')
  const [selectedFiles, setSelectedFiles] = useState<number[]>([])
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (accessToken && !wsService.isConnected()) {
      wsService.connect(accessToken).catch((e) => {
        console.error('WebSocket connection failed:', e)
        toast.error('实时连接失败，将使用非实时模式')
      })
    }

    return () => {
      wsService.disconnect()
    }
  }, [accessToken])

  useEffect(() => {
    if (!wsService.isConnected()) return

    const unsub1 = wsService.on('message', (msg) => {
      const message = msg.data as Message
      addMessage(message)
    })

    const unsub2 = wsService.on('stream', (msg) => {
      if (msg.data.done) {
        const fullMessage: Message = {
          id: msg.data.message_id,
          session_id: currentSession?.id || 0,
          role: 'assistant',
          content: streamContent + msg.data.content,
          file_ids: [],
          metadata: {},
          created_at: msg.data.created_at,
        }
        updateLastMessage(fullMessage)
        setIsStreaming(false)
        loadSessions()
      } else {
        appendStreamContent(msg.data.content)
      }
    })

    const unsub3 = wsService.on('typing', (msg) => {
      setIsTyping(msg.data.status === 'start')
    })

    const unsub4 = wsService.on('error', (msg) => {
      toast.error(msg.data.message)
      setIsStreaming(false)
      setIsTyping(false)
    })

    return () => {
      unsub1()
      unsub2()
      unsub3()
      unsub4()
    }
  }, [wsService.isConnected(), currentSession, streamContent])

  useEffect(() => {
    loadSessions()
  }, [])

  useEffect(() => {
    if (sessionId) {
      const id = parseInt(sessionId)
      const session = sessions.find((s) => s.id === id)
      if (session) {
        setCurrentSession(session)
        loadMessages(id)
      } else {
        chatApi.getSession(id).then((res) => {
          setCurrentSession(res.data)
          loadMessages(id)
        }).catch(() => {
          toast.error('会话不存在')
          navigate('/')
        })
      }
    } else if (sessions.length > 0) {
      navigate(`/c/${sessions[0].id}`)
    }
  }, [sessionId, sessions])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamContent])

  const loadSessions = async () => {
    try {
      const res = await chatApi.getSessions()
      setSessions(res.data)
    } catch (e) {
      toast.error('加载会话列表失败')
    }
  }

  const loadMessages = async (id: number) => {
    try {
      const res = await chatApi.getMessages(id)
      setMessages(res.data)
      clearStreamContent()
    } catch (e) {
      toast.error('加载消息失败')
    }
  }

  const handleNewSession = async () => {
    try {
      const res = await chatApi.createSession({})
      addSession(res.data)
      navigate(`/c/${res.data.id}`)
    } catch (e) {
      toast.error('创建会话失败')
    }
  }

  const handleDeleteSession = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!confirm('确定要删除这个会话吗？')) return
    try {
      await chatApi.deleteSession(id)
      deleteSession(id)
      if (currentSession?.id === id) {
        navigate('/')
      }
      toast.success('会话已删除')
    } catch (e) {
      toast.error('删除失败')
    }
  }

  const handleRenameSession = (session: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation()
    setEditingSessionId(session.id)
    setEditingTitle(session.title)
  }

  const handleSaveRename = async (id: number) => {
    if (!editingTitle.trim()) return
    try {
      const res = await chatApi.updateSession(id, { title: editingTitle })
      updateSession(res.data)
      setEditingSessionId(null)
      toast.success('会话已重命名')
    } catch (e) {
      toast.error('重命名失败')
    }
  }

  const handleSendMessage = async () => {
    if (!currentSession || !inputValue.trim() || isStreaming) return
    if (user && user.balance <= 0) {
      toast.error('余额不足，请充值')
      return
    }

    const content = inputValue.trim()
    setInputValue('')
    setSelectedFiles([])
    clearStreamContent()

    if (wsService.isConnected()) {
      wsService.send({
        action: 'send_message',
        session_id: currentSession.id,
        content,
        file_ids: selectedFiles,
      })
      setIsStreaming(true)
    } else {
      try {
        const response = await chatApi.createMessage(currentSession.id, {
          content,
          file_ids: selectedFiles,
        })
        addMessage(response.data)

        setIsTyping(true)
        await new Promise((resolve) => setTimeout(resolve, 1000))

        const aiResponse = await chatApi.createMessage(currentSession.id, {
          content: `这是一个模拟的 AI 回复。您说的是："${content}"\n\n请配置好 OpenAI API Key 以获得真实的 AI 回复。`,
          role: 'assistant',
        })
        addMessage(aiResponse.data)
        setIsTyping(false)
        loadSessions()
      } catch (e) {
        toast.error('发送失败')
        setIsTyping(false)
      }
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    for (const file of Array.from(files)) {
      try {
        const res = await fileApi.uploadFile(file)
        setSelectedFiles((prev) => [...prev, res.data.id])
        toast.success(`文件 "${res.data.original_filename}" 已上传`)
      } catch (err: any) {
        toast.error(err.response?.data?.detail || '文件上传失败')
      }
    }
    e.target.value = ''
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <div className="flex h-full">
      <div className="hidden w-64 flex-col border-r bg-white lg:flex dark:border-gray-800 dark:bg-gray-900">
        <div className="p-4">
          <button onClick={handleNewSession} className="btn-primary w-full justify-center">
            <Plus className="h-4 w-4" />
            新建对话
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-4">
          {sessions.length === 0 ? (
            <div className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
              <MessageSquare className="mx-auto mb-2 h-12 w-12 opacity-50" />
              暂无对话，开始第一个对话吧
            </div>
          ) : (
            <div className="space-y-1">
              {sessions.map((session) => (
                <div
                  key={session.id}
                  className={cn(
                    'group relative rounded-lg transition-all cursor-pointer',
                    currentSession?.id === session.id
                      ? 'bg-brand-50 dark:bg-brand-900/20'
                      : 'hover:bg-gray-100 dark:hover:bg-gray-800'
                  )}
                  onClick={() => navigate(`/c/${session.id}`)}
                >
                  {editingSessionId === session.id ? (
                    <div className="flex items-center gap-2 p-3">
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        className="flex-1 bg-transparent text-sm outline-none"
                        autoFocus
                        onClick={(e) => e.stopPropagation()}
                      />
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleSaveRename(session.id)
                        }}
                        className="p-1 text-green-500 hover:bg-green-100 rounded dark:hover:bg-green-900/30"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          setEditingSessionId(null)
                        }}
                        className="p-1 text-red-500 hover:bg-red-100 rounded dark:hover:bg-red-900/30"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 p-3">
                      <MessageSquare className="h-4 w-4 shrink-0 text-gray-400" />
                      <div className="flex-1 min-w-0">
                        <div className="truncate text-sm">{session.title}</div>
                        <div className="truncate text-xs text-gray-400">
                          {session.message_count} 条消息
                        </div>
                      </div>
                      <div className="hidden group-hover:flex items-center">
                        <button
                          onClick={(e) => handleRenameSession(session, e)}
                          className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
                        >
                          <Edit2 className="h-3.5 w-3.5 text-gray-400" />
                        </button>
                        <button
                          onClick={(e) => handleDeleteSession(session.id, e)}
                          className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/30"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-500" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col">
        {!currentSession ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="text-center">
              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-500 to-purple-600">
                <MessageSquare className="h-10 w-10 text-white" />
              </div>
              <h2 className="text-2xl font-bold mb-2">欢迎使用 AI Chat</h2>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                选择左侧对话或开始新对话，开启智能之旅
              </p>
              <button onClick={handleNewSession} className="btn-primary">
                <Plus className="h-4 w-4" />
                开始新对话
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between border-b px-6 py-3 dark:border-gray-800">
              <div>
                <h2 className="font-semibold">{currentSession.title}</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  模型: {currentSession.model}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="badge badge-primary">{currentSession.model}</span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-6">
              <div className="mx-auto max-w-4xl space-y-6">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      'flex gap-4',
                      message.role === 'user' ? 'flex-row-reverse' : ''
                    )}
                  >
                    <div
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white',
                        message.role === 'user'
                          ? 'bg-gradient-to-br from-brand-500 to-purple-600'
                          : 'bg-gradient-to-br from-emerald-500 to-teal-600'
                      )}
                    >
                      {message.role === 'user' ? (
                        user?.username.charAt(0).toUpperCase()
                      ) : (
                        'AI'
                      )}
                    </div>
                    <div
                      className={cn(
                        'max-w-[85%] rounded-2xl px-5 py-3',
                        message.role === 'user'
                          ? 'bg-brand-600 text-white dark:bg-brand-500'
                          : 'bg-white shadow-sm dark:bg-gray-800'
                      )}
                    >
                      {message.role === 'assistant' ? (
                        <div className="markdown-body">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              code({ node, className, children, ...props }: any) {
                                const match = /language-(\w+)/.exec(className || '')
                                return !match ? (
                                  <code className={className} {...props}>
                                    {children}
                                  </code>
                                ) : (
                                  <SyntaxHighlighter
                                    style={oneDark as any}
                                    language={match[1]}
                                    PreTag="div"
                                    className="rounded-xl my-2 !p-4 text-sm"
                                    {...props}
                                  >
                                    {String(children).replace(/\n$/, '')}
                                  </SyntaxHighlighter>
                                )
                              },
                            }}
                          >
                            {message.content}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap">{message.content}</p>
                      )}
                      <div
                        className={cn(
                          'mt-2 text-xs',
                          message.role === 'user'
                            ? 'text-brand-200'
                            : 'text-gray-400'
                        )}
                      >
                        {formatDate(message.created_at)}
                      </div>
                    </div>
                  </div>
                ))}

                {isStreaming && streamContent && (
                  <div className="flex gap-4">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-sm font-semibold text-white">
                      AI
                    </div>
                    <div className="max-w-[85%] rounded-2xl bg-white px-5 py-3 shadow-sm dark:bg-gray-800">
                      <div className="markdown-body">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {streamContent}
                        </ReactMarkdown>
                      </div>
                      <span className="inline-block w-2 animate-pulse bg-gray-400" />
                    </div>
                  </div>
                )}

                {isTyping && !isStreaming && (
                  <div className="flex gap-4">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-sm font-semibold text-white">
                      AI
                    </div>
                    <div className="flex items-center gap-1 rounded-2xl bg-white px-5 py-4 shadow-sm dark:bg-gray-800">
                      <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: '0ms' }} />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: '150ms' }} />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            </div>

            <div className="border-t p-4 dark:border-gray-800">
              <div className="mx-auto max-w-4xl">
                {selectedFiles.length > 0 && (
                  <div className="mb-3 flex flex-wrap gap-2">
                    {selectedFiles.map((id) => (
                      <span key={id} className="badge badge-primary">
                        已附加文件 #{id}
                        <button
                          onClick={() => setSelectedFiles((prev) => prev.filter((f) => f !== id))}
                          className="ml-1"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="relative">
                  <textarea
                    ref={textareaRef}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="输入消息... (Enter 发送，Shift+Enter 换行)"
                    className="input pr-24 resize-none py-3 min-h-[56px] max-h-48"
                    rows={1}
                    disabled={isStreaming}
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    <label className="cursor-pointer rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700 dark:hover:text-gray-300">
                      <Paperclip className="h-5 w-5" />
                      <input
                        type="file"
                        className="hidden"
                        multiple
                        onChange={handleFileUpload}
                      />
                    </label>
                    <button
                      onClick={handleSendMessage}
                      disabled={!inputValue.trim() || isStreaming}
                      className="btn-primary p-2"
                    >
                      {isStreaming ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <Send className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-center text-xs text-gray-400">
                  AI 可能会产生不准确的信息，请核实重要内容
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
