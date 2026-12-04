import { useEffect, useState } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { EmptyState } from '@/components/empty-state/EmptyState'
import { FileList } from '@/components/file-list/FileList'
import { FileGrid } from '@/components/file-grid/FileGrid'
import { ColumnView } from '@/components/file-column/ColumnView'
import { deleteEntry, loadFileTree, moveEntry, renameEntry, saveEntries, type StoredEntry } from '@/utils/fileStore'
import { previewUrl } from '@/utils/fileUrl'
import { typeLabel } from '@/components/file-list/FileList'
import type { FileItem, SortField, SortOrder, ViewMode } from '@/types'

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let i = 0
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024
    i++
  }
  return `${value >= 10 ? Math.round(value) : value.toFixed(1)} ${units[i]}`
}

function formatTime(ms: number) {
  const d = new Date(ms)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}–${pad(d.getMonth() + 1)}–${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function findItem(items: FileItem[], id: string): FileItem | null {
  for (const item of items) {
    if (item.id === id) return item
    if (item.children) {
      const found = findItem(item.children, id)
      if (found) return found
    }
  }
  return null
}

/** 按路径名称逐层查找文件夹 */
function findFolderByPath(items: FileItem[], names: string[]): FileItem | null {
  let list = items
  let current: FileItem | null = null
  for (const name of names) {
    const found = list.find((item) => item.kind === 'folder' && item.name === name)
    if (!found) return null
    current = found
    list = found.children ?? []
  }
  return current
}

const uid = () => crypto.randomUUID()

/** 把 "2.5 MB" 这类大小文案换算为字节数，无法解析时返回 -1 */
function parseSize(size?: string) {
  if (!size) return -1
  const match = /^([\d.]+)\s*(B|KB|MB|GB|TB)$/.exec(size.trim())
  if (!match) return -1
  const units: Record<string, number> = { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 }
  return parseFloat(match[1]) * units[match[2]]
}

export function FileManager() {
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  // 当前文件路径，首项为根目录
  const [path, setPath] = useState<string[]>(['我的文件'])
  // 已上传的文件/文件夹
  const [files, setFiles] = useState<FileItem[]>([])
  // 当前打开的文件夹
  const [openedFolder, setOpenedFolder] = useState<FileItem | null>(null)
  const [loaded, setLoaded] = useState(false)
  // 只读站点（无后端，数据来自构建产物）
  const [readOnly, setReadOnly] = useState(false)
  // 当前选中的行 id（用于工具栏操作按钮）
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const hasSelection = selectedIds.length > 0
  // 新建后进入重命名状态的条目 id
  const [renamingId, setRenamingId] = useState<string | null>(null)
  // 排序
  const [sortField, setSortField] = useState<SortField>('name')
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc')
  // 全屏预览的图片
  const [previewImage, setPreviewImage] = useState<FileItem | null>(null)

  // 从后端恢复数据；后端不可用时退回只读静态数据
  useEffect(() => {
    loadFileTree()
      .then(({ entries, readOnly }) => {
        setFiles(entries)
        setReadOnly(readOnly)
      })
      .catch((err) => console.error('读取本地文件失败', err))
      .finally(() => setLoaded(true))
  }, [])

  // 全屏预览：Esc 关闭
  useEffect(() => {
    if (!previewImage) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewImage(null)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [previewImage])

  // 重新读取并保持当前打开的文件夹
  const refresh = (keepFolderId: string | null) => {
    loadFileTree()
      .then(({ entries }) => {
        setFiles(entries)
        setOpenedFolder(keepFolderId ? findItem(entries, keepFolderId) : null)
      })
      .catch((err) => console.error('刷新文件列表失败', err))
  }

  // 当前层级展示的条目
  const visibleFiles = openedFolder?.children ?? files

  // 按当前排序规则排列（同值时按文件名兜底）
  const sortedFiles = [...visibleFiles].sort((a, b) => {
    const typeOf = (item: FileItem) => (item.kind === 'folder' ? '文件夹' : typeLabel(item.name))
    let result = 0
    if (sortField === 'name') result = a.name.localeCompare(b.name, 'zh-Hans-CN')
    else if (sortField === 'type') result = typeOf(a).localeCompare(typeOf(b), 'zh-Hans-CN')
    else if (sortField === 'size') result = parseSize(a.size) - parseSize(b.size)
    else result = (a.createdAt ?? '').localeCompare(b.createdAt ?? '')
    if (result === 0) result = a.name.localeCompare(b.name, 'zh-Hans-CN')
    return sortOrder === 'asc' ? result : -result
  })

  const addFiles = (list: FileList) => {
    const parentId = openedFolder?.id ?? null
    const entries: StoredEntry[] = Array.from(list).map((file) => ({
      id: uid(),
      parentId,
      name: file.name,
      kind: 'file',
      size: formatSize(file.size),
      createdAt: formatTime(file.lastModified),
      modifiedAt: formatTime(file.lastModified),
      blob: file,
    }))
    saveEntries(entries)
      .then(() => refresh(parentId))
      .catch((err) => console.error('保存文件失败', err))
  }

  // 上传文件夹：整个文件夹作为一项，内部文件挂在 children 上
  const addFolder = (folderName: string, list: FileList) => {
    const parentId = openedFolder?.id ?? null
    const folderId = uid()
    const now = formatTime(Date.now())
    const children: StoredEntry[] = Array.from(list).map((file) => ({
      id: uid(),
      parentId: folderId,
      name: file.webkitRelativePath.split('/').slice(1).join('/') || file.name,
      kind: 'file',
      size: formatSize(file.size),
      createdAt: formatTime(file.lastModified),
      modifiedAt: formatTime(file.lastModified),
      blob: file,
    }))
    const folder: StoredEntry = {
      id: folderId,
      parentId,
      name: folderName,
      kind: 'folder',
      size: '–',
      createdAt: now,
      modifiedAt: now,
    }
    saveEntries([folder, ...children])
      .then(() => refresh(parentId))
      .catch((err) => console.error('保存文件夹失败', err))
  }

  const openFolder = (folder: FileItem) => {
    setOpenedFolder(folder)
    setPath((prev) => [...prev, folder.name])
    setSelectedIds([])
  }

  // 新建文件夹（默认名称自动去重）
  const createFolder = () => {
    const base = '新建文件夹'
    let name = base
    let n = 2
    while (visibleFiles.some((item) => item.name === name)) {
      name = `${base} ${n}`
      n++
    }
    const parentId = openedFolder?.id ?? null
    const now = formatTime(Date.now())
    const folder: StoredEntry = {
      id: uid(),
      parentId,
      name,
      kind: 'folder',
      size: '–',
      createdAt: now,
      modifiedAt: now,
    }
    const folderId = folder.id
    saveEntries([folder])
      .then(() => {
        refresh(parentId)
        // 新建后直接进入重命名状态
        setRenamingId(folderId)
      })
      .catch((err) => console.error('新建文件夹失败', err))
  }

  // 重命名后刷新列表并退出编辑态
  const handleRename = (id: string, name: string) => {
    renameEntry(id, name)
      .then(() => refresh(openedFolder?.id ?? null))
      .catch((err) => console.error('重命名失败', err))
      .finally(() => setRenamingId(null))
  }

  // 删除选中的文件/文件夹
  const handleDelete = () => {
    if (selectedIds.length === 0) return
    Promise.all(selectedIds.map(deleteEntry))
      .then(() => {
        setSelectedIds([])
        refresh(openedFolder?.id ?? null)
      })
      .catch((err) => console.error('删除失败', err))
  }

  // 拖拽移动文件/文件夹到目标文件夹
  const handleMove = (dragId: string, targetFolderId: string) => {
    moveEntry(dragId, targetFolderId)
      .then(() => {
        setSelectedIds([])
        refresh(openedFolder?.id ?? null)
      })
      .catch((err) => console.error('移动失败', err))
  }

  return (
    <>
      <AppLayout
      breadcrumbItems={path}
      onBreadcrumbClick={(index) => {
        const next = path.slice(0, index + 1)
        setPath(next)
        setOpenedFolder(next.length === 1 ? null : findFolderByPath(files, next.slice(1)))
        setSelectedIds([])
        setRenamingId(null)
      }}
      onBack={() => {
        // 根目录不再向上返回
        if (path.length <= 1) return
        const next = path.slice(0, -1)
        setPath(next)
        setOpenedFolder(next.length === 1 ? null : findFolderByPath(files, next.slice(1)))
        setSelectedIds([])
        setRenamingId(null)
      }}
      onNavigate={(label) => {
        setOpenedFolder(null)
        setPath([label])
        setSelectedIds([])
        setRenamingId(null)
      }}
      onUploadFiles={addFiles}
      onNewFolder={createFolder}
      hasSelection={hasSelection}
      onDelete={handleDelete}
      readOnly={readOnly}
      folders={files}
      onFolderOpen={(folder) => {
        setOpenedFolder(folder)
        setPath(['我的文件', folder.name])
        setSelectedIds([])
        setRenamingId(null)
      }}
      viewMode={viewMode}
      onViewModeChange={setViewMode}
      sortField={sortField}
      sortOrder={sortOrder}
      onSortFieldChange={setSortField}
      onSortOrderChange={setSortOrder}
      statusCount={visibleFiles.length}
      contentAlign={visibleFiles.length > 0 ? 'top' : 'center'}
    >
      {!loaded ? null : visibleFiles.length > 0 ? (
        viewMode === 'grid' ? (
          <FileGrid
            files={sortedFiles}
            onFolderOpen={openFolder}
            renamingId={renamingId}
            onRename={handleRename}
            onRenameDone={() => setRenamingId(null)}
          />
        ) : viewMode === 'column' ? (
          <ColumnView files={sortedFiles} onSelectionChange={setSelectedIds} onMove={handleMove} />
        ) : (
          <FileList
            files={sortedFiles}
            onFolderOpen={openFolder}
            onSelectionChange={setSelectedIds}
            onMove={handleMove}
            onImageOpen={setPreviewImage}
            renamingId={renamingId}
            onRename={handleRename}
            onRenameDone={() => setRenamingId(null)}
          />
        )
      ) : readOnly ? (
        <div className="text-sm text-[#a4a3aa]">暂无文件</div>
      ) : (
        <EmptyState
          onUploadFolder={addFolder}
          onNewFolder={createFolder}
          onUploadFile={addFiles}
        />
      )}
      </AppLayout>

      {/* 全屏图片预览：黑底，点击任意处或按 Esc 关闭 */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 bg-black flex items-center justify-center cursor-zoom-out"
        >
          <img
            src={previewUrl(previewImage)}
            alt={previewImage.name}
            draggable={false}
            className="max-w-full max-h-full object-contain"
          />
        </div>
      )}
    </>
  )
}
