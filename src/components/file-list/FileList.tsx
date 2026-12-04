import { useEffect, useRef, useState } from 'react'
import type { FileItem } from '@/types'
import { RenameInput } from '@/components/common/RenameInput'
import { previewUrl } from '@/utils/fileUrl'
import imageIcon from '@/assets/file-icons/image.svg'
import excelIcon from '@/assets/file-icons/excel.svg'
import wordIcon from '@/assets/file-icons/word.svg'
import pptIcon from '@/assets/file-icons/ppt.svg'
import pdfIcon from '@/assets/file-icons/pdf.svg'
import txtIcon from '@/assets/file-icons/txt.svg'
import svgIcon from '@/assets/file-icons/svg.svg'
import htmlIcon from '@/assets/file-icons/html.svg'
import zipIcon from '@/assets/file-icons/zip.svg'
import audioIcon from '@/assets/file-icons/audio.svg'
import videoIcon from '@/assets/file-icons/video.svg'
import fileIcon from '@/assets/file-icons/file.svg'
import folderIcon from '@/assets/file-icons/folder.svg'

const ICON_BY_EXT: Record<string, string> = {
  png: imageIcon,
  jpg: imageIcon,
  jpeg: imageIcon,
  gif: imageIcon,
  webp: imageIcon,
  bmp: imageIcon,
  avif: imageIcon,
  ico: imageIcon,
  doc: wordIcon,
  docx: wordIcon,
  rtf: wordIcon,
  xls: excelIcon,
  xlsx: excelIcon,
  csv: excelIcon,
  ppt: pptIcon,
  pptx: pptIcon,
  pdf: pdfIcon,
  txt: txtIcon,
  md: txtIcon,
  log: txtIcon,
  svg: svgIcon,
  html: htmlIcon,
  htm: htmlIcon,
  zip: zipIcon,
  rar: zipIcon,
  '7z': zipIcon,
  tar: zipIcon,
  gz: zipIcon,
  mp3: audioIcon,
  wav: audioIcon,
  flac: audioIcon,
  aac: audioIcon,
  m4a: audioIcon,
  ogg: audioIcon,
  mp4: videoIcon,
  mov: videoIcon,
  avi: videoIcon,
  mkv: videoIcon,
  webm: videoIcon,
  m4v: videoIcon,
}

export function iconFor(name: string) {
  const ext = name.includes('.') ? name.split('.').pop()!.toLowerCase() : ''
  return ICON_BY_EXT[ext] ?? fileIcon
}

/** 是否为可直接预览的图片类型 */
export function isImageFile(name: string) {
  const ext = name.includes('.') ? name.split('.').pop()!.toLowerCase() : ''
  return ICON_BY_EXT[ext] === imageIcon || ext === 'svg'
}

const TYPE_BY_EXT: Record<string, string> = {
  png: '图片',
  jpg: '图片',
  jpeg: '图片',
  gif: '图片',
  webp: '图片',
  bmp: '图片',
  avif: '图片',
  ico: '图片',
  doc: 'Word 文档',
  docx: 'Word 文档',
  rtf: 'Word 文档',
  xls: 'Excel 表格',
  xlsx: 'Excel 表格',
  csv: 'Excel 表格',
  ppt: 'PPT 演示',
  pptx: 'PPT 演示',
  pdf: 'PDF 文档',
  txt: '文本',
  md: '文本',
  log: '文本',
  svg: 'SVG 图片',
  html: '网页',
  htm: '网页',
  zip: '压缩包',
  rar: '压缩包',
  '7z': '压缩包',
  tar: '压缩包',
  gz: '压缩包',
  mp3: '音频',
  wav: '音频',
  flac: '音频',
  aac: '音频',
  m4a: '音频',
  ogg: '音频',
  mp4: '视频',
  mov: '视频',
  avi: '视频',
  mkv: '视频',
  webm: '视频',
  m4v: '视频',
}

/** 类型列展示的文案 */
export function typeLabel(name: string): string {
  const ext = name.includes('.') ? name.split('.').pop()!.toLowerCase() : ''
  return TYPE_BY_EXT[ext] ?? '文件'
}

interface FileListProps {
  files: FileItem[]
  onFolderOpen?: (file: FileItem) => void
  onSelectionChange?: (selectedIds: string[]) => void
  /** 拖拽移动（支持批量）：把 dragIds 移动到 targetFolderId */
  onMove?: (dragIds: string[], targetFolderId: string | null) => void
  /** 当前所在文件夹 id（拖到空白处即回到该层级） */
  currentFolderId?: string | null
  /** 双击图片文件：全屏预览 */
  onImageOpen?: (file: FileItem) => void
  /** 右键菜单：回调给父级渲染菜单 */
  onContextMenu?: (file: FileItem, x: number, y: number) => void
  /** 处于重命名状态的条目 id */
  renamingId?: string | null
  onRename?: (id: string, name: string) => void
  onRenameDone?: () => void
  /** 点击表头排序图标：按文件名排序 */
  onSortName?: () => void
}

/**
 * 文件列表 — 精确还原 Figma「文件列表」:
 * - 行高 40, 左右 padding=20
 * - 文件名列 563, 类型/大小/创建时间各 150（padding-left=10）
 * - 表头文字 #a4a3aa, 行文字 #0b0b0c, 字号 14/行高 19
 * - 行 hover 背景 #f5f5f5，选中背景 #edf5ff（无圆角）
 */
export function FileList({ files, onFolderOpen, onSelectionChange, onMove, currentFolderId, onImageOpen, onContextMenu, renamingId, onRename, onRenameDone, onSortName }: FileListProps) {
  // 已展开的文件夹 id
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  // 拖拽悬停的文件夹 id（高亮提示）
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  // 当前选中的行 id（支持全选）
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  // 全选框元素（用于同步 indeterminate 语义状态）
  const selectAllRef = useRef<HTMLInputElement>(null)
  // Shift 连选的起始锚点（最近一次单击的行）
  const anchorId = useRef<string | null>(null)

  // 当前列表中的全部条目 id（含嵌套子项）
  const collectIds = (items: FileItem[]): string[] =>
    items.flatMap((item) => [item.id, ...(item.children ? collectIds(item.children) : [])])
  const allIds = collectIds(files)
  const allSelected = allIds.length > 0 && allIds.every((id) => selectedIds.has(id))
  // 部分选中（选中了一部分但未全选）
  const partialSelected = selectedIds.size > 0 && !allSelected

  // 把部分选中状态同步到原生 checkbox（供无障碍与测试读取）
  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = partialSelected
  }, [partialSelected])

  const updateSelection = (ids: Set<string>) => {
    setSelectedIds(ids)
    onSelectionChange?.([...ids])
  }

  // 文件列表刷新后清掉已不存在的选中项
  useEffect(() => {
    const existing = new Set(collectIds(files))
    setSelectedIds((prev) => {
      const next = new Set([...prev].filter((id) => existing.has(id)))
      if (next.size === prev.size) return prev
      onSelectionChange?.([...next])
      return next
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files])

  const toggleAll = () => {
    updateSelection(allSelected ? new Set() : new Set(allIds))
  }

  // 按当前渲染顺序（含已展开的子项）收集可见 id，用于 Shift 连选
  const collectVisibleIds = (items: FileItem[]): string[] =>
    items.flatMap((item) => [
      item.id,
      ...(expanded.has(item.id) && item.children ? collectVisibleIds(item.children) : []),
    ])

  // Shift 点击：以最近一次单击项为锚点，选中两者之间的整段
  const handleRowClick = (id: string, event: React.MouseEvent) => {
    const anchor = anchorId.current
    if (event.shiftKey && anchor && anchor !== id) {
      const order = collectVisibleIds(files)
      const from = order.indexOf(anchor)
      const to = order.indexOf(id)
      if (from !== -1 && to !== -1) {
        const [start, end] = from < to ? [from, to] : [to, from]
        updateSelection(new Set(order.slice(start, end + 1)))
        return
      }
    }
    anchorId.current = id
    updateSelection(new Set([id]))
  }

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // 拖拽载荷：拖动行在选中集合内且为多选时，批量带上全部选中项
  const writeDragPayload = (event: React.DragEvent, fileId: string) => {
    const ids = selectedIds.has(fileId) && selectedIds.size > 1 ? [...selectedIds] : [fileId]
    event.dataTransfer.setData('text/plain', JSON.stringify({ ids }))
    event.dataTransfer.effectAllowed = 'move'
  }

  const readDragIds = (event: React.DragEvent): string[] => {
    const raw = event.dataTransfer.getData('text/plain')
    if (!raw) return []
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed?.ids)) {
        return parsed.ids.filter((id: unknown): id is string => typeof id === 'string')
      }
      return []
    } catch {
      // 兼容其他来源的纯文本 id
      return [raw]
    }
  }

  const renderRow = (file: FileItem, depth: number): React.ReactNode => {
    const hasChildren = file.kind === 'folder' && (file.children?.length ?? 0) > 0
    const isOpen = expanded.has(file.id)
    return (
      <div key={file.id}>
        <div className="flex items-center h-10 px-5">
          <div
            draggable
            onDragStart={(event) => writeDragPayload(event, file.id)}
            onDragOver={
              file.kind === 'folder'
                ? (event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    event.dataTransfer.dropEffect = 'move'
                    setDragOverId(file.id)
                  }
                : undefined
            }
            onDragLeave={
              file.kind === 'folder'
                ? () => setDragOverId((prev) => (prev === file.id ? null : prev))
                : undefined
            }
            onDrop={
              file.kind === 'folder'
                ? (event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    setDragOverId(null)
                    const dragIds = readDragIds(event).filter((id) => id !== file.id)
                    if (dragIds.length > 0) onMove?.(dragIds, file.id)
                  }
                : undefined
            }
            onClick={(event) => handleRowClick(file.id, event)}
            onContextMenu={(event) => {
              event.preventDefault()
              // 阻止冒泡到内容区，避免同时触发空白处菜单
              event.stopPropagation()
              // 右键的行若不在选中集合内，则改为仅选中它
              if (!selectedIds.has(file.id)) updateSelection(new Set([file.id]))
              onContextMenu?.(file, event.clientX, event.clientY)
            }}
            onDoubleClick={
              file.kind === 'folder'
                ? () => onFolderOpen?.(file)
                : isImageFile(file.name)
                  ? () => onImageOpen?.(file)
                  : undefined
            }
            className={[
              'flex-1 h-10 min-w-0 flex items-center transition-colors select-none text-sm leading-[19px] text-[#0b0b0c]',
              file.kind === 'folder' ? 'cursor-pointer' : 'cursor-default',
              dragOverId === file.id
                ? 'bg-[#edf5ff] ring-1 ring-inset ring-[#3379FF]'
                : selectedIds.has(file.id)
                  ? 'bg-[#edf5ff]'
                  : 'hover:bg-[#f5f5f5]',
            ].join(' ')}
          >
            <div
              className="w-[563px] shrink-0 flex items-center gap-2 min-w-0"
              style={{ paddingLeft: depth * 20 }}
            >
              {/* 固定 24px 的展开槽位，保证同一层级图标/文字对齐 */}
              <span className="w-6 h-6 shrink-0 flex items-center justify-center">
                {hasChildren && (
                  <button
                    type="button"
                    aria-label={isOpen ? '收起' : '展开'}
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleExpand(file.id)
                    }}
                    onDoubleClick={(e) => e.stopPropagation()}
                    className="w-6 h-6 flex items-center justify-center cursor-pointer"
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 14 14"
                      fill="none"
                      aria-hidden="true"
                      className="transition-transform"
                      style={{ transform: isOpen ? 'rotate(90deg)' : undefined }}
                    >
                      <path d="m5.4 3.3 3.7 3.7-3.7 3.7" stroke="#484849" strokeWidth="1.46" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                )}
              </span>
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
                /* 图片文件直接展示缩略图：宽度 24px，高度最高 34px */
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
              {file.id === renamingId ? (
                <RenameInput
                  initialValue={file.name}
                  onCommit={(name) => onRename?.(file.id, name)}
                  onCancel={() => onRenameDone?.()}
                  className="flex-1"
                />
              ) : (
                <span className="truncate">{file.name}</span>
              )}
            </div>
            <div className="w-[150px] shrink-0 pl-[10px] truncate">
              {file.kind === 'folder' ? '文件夹' : typeLabel(file.name)}
            </div>
            <div className="w-[150px] shrink-0 pl-[10px]">{file.size ?? '–'}</div>
            <div className="w-[150px] shrink-0 pl-[10px] truncate">{file.createdAt ?? '–'}</div>
            <div className="flex-1" />
          </div>
        </div>
        {isOpen && file.children?.map((child) => renderRow(child, depth + 1))}
      </div>
    )
  }

  return (
    <div
      className="w-full min-h-full"
      onDragOver={(event) => {
        // 允许拖到空白处：移动到当前所在层级
        if (event.dataTransfer.types.includes('text/plain')) event.preventDefault()
      }}
      onDrop={(event) => {
        const dragIds = readDragIds(event)
        if (dragIds.length === 0) return
        event.preventDefault()
        setDragOverId(null)
        onMove?.(dragIds, currentFolderId ?? null)
      }}
    >
      {/* 表头 40px */}
      <div className="flex items-center h-10 px-5 text-sm leading-[19px] text-[#a4a3aa]">
        <div className="w-[563px] shrink-0 flex items-center pr-3">
          {/* 全选复选框 24×24 容器，16×16 方框，圆角 4，描边 #d9d9dd；选中 #3379FF + 对勾，部分选中 #3379FF + 横杠 */}
          <label className="relative w-6 h-6 shrink-0 flex items-center justify-center cursor-pointer">
            <input
              ref={selectAllRef}
              type="checkbox"
              aria-label="全选"
              checked={allSelected}
              onChange={toggleAll}
              className={[
                'appearance-none w-4 h-4 rounded-[4px] border cursor-pointer transition-colors',
                allSelected || partialSelected
                  ? 'bg-[#3379FF] border-[#3379FF]'
                  : 'bg-white border-[#d9d9dd] hover:bg-[#f4f4f7]',
              ].join(' ')}
            />
            {/* 对勾：全部选中时显示（16×16 画布，与方框同尺寸，按 Figma 尺寸居中） */}
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              className={[
                'absolute pointer-events-none transition-opacity',
                allSelected ? 'opacity-100' : 'opacity-0',
              ].join(' ')}
            >
              <path d="M4.9 8.2 6.95 10.25 11.3 5.75" stroke="#ffffff" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {/* 横杠：部分选中时显示（宽 8 + 圆头，视觉宽 9，居中） */}
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              className={[
                'absolute pointer-events-none transition-opacity',
                partialSelected ? 'opacity-100' : 'opacity-0',
              ].join(' ')}
            >
              <path d="M4 8h8" stroke="#ffffff" strokeWidth="1.1" strokeLinecap="round" />
            </svg>
          </label>
          <span className="ml-2">文件名</span>
          {/* 排序指示：点击按文件名排序；实心三角，上 #a4a3aa / 下 #bdbdbd */}
          <button
            type="button"
            aria-label="按文件名排序"
            onClick={onSortName}
            className="ml-[10px] shrink-0 flex items-center cursor-pointer bg-transparent border-0 p-0"
          >
            <svg width="8" height="16" viewBox="0 0 8 16" fill="none" aria-hidden="true">
              <path d="M4 2.2 7 5.3H1L4 2.2Z" fill="#a4a3aa" />
              <path d="M4 13.8 1 10.7h6L4 13.8Z" fill="#bdbdbd" />
            </svg>
          </button>
        </div>
        <div className="w-[150px] shrink-0 pl-[9px]">类型</div>
        <div className="w-[150px] shrink-0 pl-[9px]">大小</div>
        <div className="w-[150px] shrink-0 pl-[9px]">创建时间</div>
        <div className="flex-1" />
      </div>

      {/* 数据行 40px：hover/选中背景铺满行宽，无圆角 */}
      {files.map((file) => renderRow(file, 0))}
    </div>
  )
}

