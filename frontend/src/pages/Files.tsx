import { useState, useEffect } from 'react'
import { Upload, Download, Trash2, FileImage, FileText, File, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { fileApi } from '@/services/file'
import { cn, formatBytes, formatDate } from '@/lib/utils'
import type { FileItem } from '@/types'

export default function Files() {
  const [files, setFiles] = useState<FileItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isUploading, setIsUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)

  useEffect(() => {
    loadFiles()
  }, [])

  const loadFiles = async () => {
    try {
      const res = await fileApi.getFiles()
      setFiles(res.data)
    } catch (e) {
      toast.error('加载文件列表失败')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return

    setIsUploading(true)
    for (const file of Array.from(fileList)) {
      try {
        const res = await fileApi.uploadFile(file)
        setFiles((prev) => [res.data, ...prev])
        toast.success(`文件 "${res.data.original_filename}" 上传成功`)
      } catch (e: any) {
        toast.error(e.response?.data?.detail || `文件 "${file.name}" 上传失败`)
      }
    }
    setIsUploading(false)
  }

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!confirm('确定要删除这个文件吗？')) return
    try {
      await fileApi.deleteFile(id)
      setFiles((prev) => prev.filter((f) => f.id !== id))
      toast.success('文件已删除')
    } catch (e) {
      toast.error('删除失败')
    }
  }

  const handleDownload = async (file: FileItem, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      const res = await fileApi.downloadFile(file.id)
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement('a')
      link.href = url
      link.download = file.original_filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      toast.success('下载成功')
    } catch (e) {
      toast.error('下载失败')
    }
  }

  const getFileIcon = (mime: string | null) => {
    if (mime?.startsWith('image/')) return FileImage
    if (mime?.startsWith('text/') || mime === 'application/pdf') return FileText
    return File
  }

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8">
          <h1 className="text-2xl font-bold">文件管理</h1>
          <p className="mt-1 text-gray-500 dark:text-gray-400">
            管理您上传的文件，可以在聊天中引用这些文件
          </p>
        </div>

        <div
          className={cn(
            'mb-8 rounded-2xl border-2 border-dashed p-12 text-center transition-all',
            dragOver
              ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20'
              : 'border-gray-300 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-600'
          )}
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragOver(false)
            handleUpload(e.dataTransfer.files)
          }}
        >
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-100 dark:bg-brand-900/30">
            <Upload className="h-8 w-8 text-brand-500" />
          </div>
          <h3 className="text-lg font-semibold mb-2">拖拽文件到此处上传</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            支持图片、PDF、文本文件，单文件最大 10MB
          </p>
          <label className="btn-primary cursor-pointer">
            {isUploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                上传中...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                选择文件
              </>
            )}
            <input
              type="file"
              className="hidden"
              multiple
              onChange={(e) => handleUpload(e.target.files)}
              disabled={isUploading}
            />
          </label>
        </div>

        {files.length === 0 ? (
          <div className="py-16 text-center">
            <File className="mx-auto mb-4 h-16 w-16 text-gray-300 dark:text-gray-700" />
            <p className="text-gray-500 dark:text-gray-400">暂无文件，上传您的第一个文件吧</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {files.map((file) => {
              const Icon = getFileIcon(file.mime_type)
              return (
                <div
                  key={file.id}
                  className="card group p-4 transition-all hover:shadow-md"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-700">
                      <Icon className="h-6 w-6 text-gray-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="truncate font-medium">{file.original_filename}</div>
                      <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {formatBytes(file.file_size)} · {formatDate(file.created_at)}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                    <button
                      onClick={(e) => handleDownload(file, e)}
                      className="btn-ghost flex-1 py-1.5 text-sm"
                    >
                      <Download className="h-4 w-4" />
                      下载
                    </button>
                    <button
                      onClick={(e) => handleDelete(file.id, e)}
                      className="btn-ghost flex-1 py-1.5 text-sm text-red-500 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                      删除
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
