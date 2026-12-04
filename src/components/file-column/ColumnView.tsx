import { useRef, useState } from 'react'
import type { FileItem } from '@/types'
import { iconFor, isImageFile } from '@/components/file-list/FileList'
import { previewUrl } from '@/utils/fileUrl'
import folderIcon from '@/assets/file-icons/folder.svg'

interface ColumnViewProps {
  files: FileItem[]
  onSelectionChange?: (selectedIds: string[]) => void
  /** 拖拽移动（支持批量）：把 dragIds 移动到 targetFolderId（null 表示当前层级/根目录） */
  onMove?: (dragIds: string[], targetFolderId: string | null) => void
  /** 右键菜单：回调给父级渲染菜单 */
  onContextMenu?: (file: FileItem, x: number, y: number) => void
  /** 当前所在文件夹 id（拖到空白处即回到该层级） */
  currentFolderId?: string | null
}

/**
 * 分栏视图 — 还原 Figma (15-6205):
 * - 左两栏各 285 宽，白底 + #e5e5e5 描边，内边距 12
 * - 行高 40，左右 14，圆角 8，图标 24，文字 14/500 #0a0a0a
 * - 选中行 #edf5ff，支持单击选中与 Shift 连选
 * - 第三栏为预览：图标 76、文件名 16/500、属性行 40（标签 12 #737373 / 值 12 #262626）
 */
export function ColumnView({ files, onSelectionChange, onMove, currentFolderId, onContextMenu }: ColumnViewProps) {
  // 第一栏中展开的文件夹（决定第二栏内容，只随第一栏文件夹变化）
  const [openFolderId, setOpenFolderId] = useState<string | null>(null)
  // 预览栏展示的条目
  const [preview, setPreview] = useState<FileItem | null>(null)
  // 多选：当前选中的行
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  // Shift 连选锚点
  const anchorId = useRef<string | null>(null)

  const active = files.find((file) => file.id === openFolderId) ?? null
  const children = active?.kind === 'folder' ? (active.children ?? []) : []

  const updateSelection = (ids: Set<string>) => {
    setSelectedIds(ids)
    onSelectionChange?.([...ids])
  }

  /** 点击行：普通点击选中单行；Shift 点击在当前栏内连选 */
  const selectRow = (file: FileItem, list: FileItem[], event: React.MouseEvent) => {
    const anchor = anchorId.current
    if (event.shiftKey && anchor && anchor !== file.id) {
      const from = list.findIndex((item) => item.id === anchor)
      const to = list.findIndex((item) => item.id === file.id)
      if (from !== -1 && to !== -1) {
        const [start, end] = from < to ? [from, to] : [to, from]
        updateSelection(new Set(list.slice(start, end + 1).map((item) => item.id)))
        setPreview(file)
        if (file.kind === 'folder' && list === files) setOpenFolderId(file.id)
        return
      }
    }
    anchorId.current = file.id
    updateSelection(new Set([file.id]))
    setPreview(file)
    // 只有第一栏的文件夹会切换第二栏内容，点击文件不改变当前展开的文件夹
    if (file.kind === 'folder' && list === files) setOpenFolderId(file.id)
  }

  return (
    <div
      className="flex items-stretch h-full"
      onDragOver={(event) => {
        // 拖到空白处：移动到当前所在层级
        if (event.dataTransfer.types.includes('text/plain')) event.preventDefault()
      }}
      onDrop={(event) => {
        const dragIds = parseDragIds(event)
        if (dragIds.length === 0) return
        event.preventDefault()
        onMove?.(dragIds, currentFolderId ?? null)
      }}
    >
      {/* 第一栏 */}
      <Column>
        {files.map((file) => (
          <ColumnRow
            key={file.id}
            file={file}
            selected={selectedIds.has(file.id)}
            selectedIds={selectedIds}
            onClick={(event) => selectRow(file, files, event)}
            onContextMenu={(event) => {
              if (!selectedIds.has(file.id)) {
                anchorId.current = file.id
                updateSelection(new Set([file.id]))
                setPreview(file)
              }
              onContextMenu?.(file, event.clientX, event.clientY)
            }}
            onMove={onMove}
          />
        ))}
      </Column>

      {/* 第二栏：无子项时不渲染空列；-ml-px 让相邻边框重叠为 1px，形成居中描边 */}
      {children.length > 0 && (
        <Column className="-ml-px">
          {children.map((file) => (
            <ColumnRow
              key={file.id}
              file={file}
              selected={selectedIds.has(file.id)}
              selectedIds={selectedIds}
              onClick={(event) => selectRow(file, children, event)}
              onContextMenu={(event) => {
                if (!selectedIds.has(file.id)) {
                  anchorId.current = file.id
                  updateSelection(new Set([file.id]))
                  setPreview(file)
                }
                onContextMenu?.(file, event.clientX, event.clientY)
              }}
              onMove={onMove}
            />
          ))}
        </Column>
      )}

      {/* 预览栏 */}
      <div className="-ml-px flex-1 min-w-0 bg-white border border-[#e5e5e5] overflow-auto">
        {preview ? (
          <div className="max-w-[498px] mx-auto px-9 py-10 flex flex-col gap-5">
            <div className="flex justify-center">
              {preview.kind === 'folder' ? (
                <img
                  src={folderIcon}
                  alt=""
                  width={76}
                  height={76}
                  draggable={false}
                  className="w-[76px] h-[76px] block"
                />
              ) : isImageFile(preview.name) ? (
                /* 图片文件展示真实图片内容：撑满容器宽度，高度自适应 */
                <img
                  src={previewUrl(preview)}
                  alt=""
                  draggable={false}
                  className="w-full h-auto block rounded-[4px]"
                />
              ) : (
                <img
                  src={iconFor(preview.name)}
                  alt=""
                  width={76}
                  height={76}
                  draggable={false}
                  className="w-[76px] h-[76px] block"
                />
              )}
            </div>
            <div className="flex flex-col gap-2.5">
              <p className="text-[16px] font-medium leading-[22px] text-[#0a0a0a] truncate">
                {preview.name}
              </p>
              <div className="flex flex-col">
                <InfoRow label="类型" value={typeLabel(preview)} />
                <InfoRow label="大小" value={preview.size ?? '–'} />
                <InfoRow label="占用空间" value={preview.size ?? '–'} />
                <InfoRow label="所有者" value={preview.owner ?? '–'} />
                <InfoRow label="修改时间" value={preview.modifiedAt ?? preview.createdAt ?? '–'} />
                <InfoRow label="创建时间" value={preview.createdAt ?? '–'} />
                <InfoRow label="位置" value={locationLabel(active, preview)} />
              </div>
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center text-sm text-[#a4a3aa]">
            选择文件查看详情
          </div>
        )}
      </div>
    </div>
  )
}

function Column({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={['w-[285px] shrink-0 h-full bg-white border border-[#e5e5e5] p-3 overflow-auto', className].join(' ')}>
      <div className="flex flex-col gap-[1px]">{children}</div>
    </div>
  )
}

/** 解析拖拽载荷（JSON 里的 id 数组，兼容纯文本 id） */
function parseDragIds(event: React.DragEvent): string[] {
  const raw = event.dataTransfer.getData('text/plain')
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed?.ids)) {
      return parsed.ids.filter((id: unknown): id is string => typeof id === 'string')
    }
    return []
  } catch {
    return [raw]
  }
}

function ColumnRow({
  file,
  selected,
  selectedIds,
  onClick,
  onContextMenu,
  onMove,
}: {
  file: FileItem
  selected: boolean
  selectedIds: Set<string>
  onClick: (event: React.MouseEvent) => void
  onContextMenu?: (event: React.MouseEvent) => void
  onMove?: (dragIds: string[], targetFolderId: string | null) => void
}) {
  // 拖拽悬停到本行（仅文件夹可接收）
  const [dragOver, setDragOver] = useState(false)
  const isFolder = file.kind === 'folder'
  return (
    <div
      draggable
      onDragStart={(event) => {
        const ids = selectedIds.has(file.id) && selectedIds.size > 1 ? [...selectedIds] : [file.id]
        event.dataTransfer.setData('text/plain', JSON.stringify({ ids }))
        event.dataTransfer.effectAllowed = 'move'
      }}
      onDragOver={
        isFolder
          ? (event) => {
              event.preventDefault()
              event.stopPropagation()
              event.dataTransfer.dropEffect = 'move'
              setDragOver(true)
            }
          : undefined
      }
      onDragLeave={isFolder ? () => setDragOver(false) : undefined}
      onDrop={
        isFolder
          ? (event) => {
              event.preventDefault()
              event.stopPropagation()
              setDragOver(false)
              const dragIds = parseDragIds(event).filter((id) => id !== file.id)
              if (dragIds.length > 0) onMove?.(dragIds, file.id)
            }
          : undefined
      }
      onClick={onClick}
      onContextMenu={
        onContextMenu
          ? (event) => {
              event.preventDefault()
              // 阻止冒泡到内容区，避免同时触发空白处菜单
              event.stopPropagation()
              onContextMenu(event)
            }
          : undefined
      }
      className={[
        'flex items-center h-10 px-[14px] gap-3 cursor-pointer select-none transition-colors',
        dragOver
          ? 'bg-[#edf5ff] ring-1 ring-inset ring-[#3379FF]'
          : selected
            ? 'bg-[#edf5ff]'
            : 'hover:bg-[#f5f5f5]',
      ].join(' ')}
    >
      {file.kind === 'folder' ? (
        <img
          src={folderIcon}
          alt=""
          width={24}
          height={24}
          draggable={false}
          className="w-6 h-6 shrink-0"
        />
      ) : isImageFile(file.name) ? (
        /* 图片文件展示缩略图：宽度 24px，高度最高 34px */
        <span className="w-6 shrink-0 flex items-center justify-center">
          <img
            src={previewUrl(file)}
            alt=""
            draggable={false}
            loading="lazy"
            className="w-6 max-h-[34px] object-contain rounded-[2px]"
          />
        </span>
      ) : (
        <img
          src={iconFor(file.name)}
          alt=""
          width={24}
          height={24}
          draggable={false}
          className="w-6 h-6 shrink-0"
        />
      )}
      <span className="flex-1 min-w-0 text-sm font-medium leading-[19.6px] text-[#0a0a0a] truncate">
        {file.name}
      </span>
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between h-10 border-b border-[#f5f5f5] gap-4">
      <span className="text-[12px] leading-4 text-[#737373] shrink-0">{label}</span>
      <span className="text-[12px] leading-4 text-[#262626] truncate text-right">{value}</span>
    </div>
  )
}

function typeLabel(file: FileItem) {
  if (file.kind === 'folder') return '文件夹'
  const ext = file.name.includes('.') ? file.name.split('.').pop()!.toUpperCase() : ''
  return ext ? `${ext} 文件（.${ext.toLowerCase()}）` : '文件'
}

function locationLabel(parent: FileItem | null, file: FileItem) {
  return parent && parent.id !== file.id ? `我的文件/${parent.name}` : '我的文件'
}
