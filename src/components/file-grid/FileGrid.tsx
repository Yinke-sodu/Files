import { useEffect, useState } from 'react'
import type { FileItem } from '@/types'
import { iconFor, isImageFile } from '@/components/file-list/FileList'
import { RenameInput } from '@/components/common/RenameInput'
import { previewUrl } from '@/utils/fileUrl'
import folderIcon from '@/assets/file-icons/folder.svg'

interface FileGridProps {
  files: FileItem[]
  onFolderOpen?: (file: FileItem) => void
  onSelectionChange?: (selectedIds: string[]) => void
  /** 双击图片文件：全屏预览 */
  onImageOpen?: (file: FileItem) => void
  /** 处于重命名状态的条目 id */
  renamingId?: string | null
  onRename?: (id: string, name: string) => void
  onRenameDone?: () => void
}

/**
 * 网格视图 — 还原 Figma「网格」(15-3784):
 * - 卡片 132×162, 内边距 24/32, 圆角 16, 白底
 * - 图标 76×76, 名称 16px/22px, 500, #0b0b0c
 * - 卡片间距 12, 内容左右 20
 * - 悬浮背景 #f5f5f5，选中背景 #edf5ff
 */
export function FileGrid({
  files,
  onFolderOpen,
  onSelectionChange,
  onImageOpen,
  renamingId,
  onRename,
  onRenameDone,
}: FileGridProps) {
  // 选中的卡片 id
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  const updateSelection = (ids: Set<string>) => {
    setSelectedIds(ids)
    onSelectionChange?.([...ids])
  }

  // 文件列表刷新后清掉已不存在的选中项
  useEffect(() => {
    const existing = new Set(files.map((item) => item.id))
    setSelectedIds((prev) => {
      const next = new Set([...prev].filter((id) => existing.has(id)))
      if (next.size === prev.size) return prev
      onSelectionChange?.([...next])
      return next
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files])

  return (
    <div className="w-full flex flex-wrap gap-3 px-5 pt-3">
      {files.map((file) => (
        <button
          key={file.id}
          type="button"
          onClick={() => updateSelection(new Set([file.id]))}
          onDoubleClick={
            file.kind === 'folder' && file.id !== renamingId
              ? () => onFolderOpen?.(file)
              : isImageFile(file.name)
                ? () => onImageOpen?.(file)
                : undefined
          }
          className={[
            'w-[132px] h-[162px] shrink-0 px-8 py-6 flex flex-col items-center justify-center gap-4 rounded-2xl border-0 cursor-pointer transition-colors',
            selectedIds.has(file.id) ? 'bg-[#edf5ff]' : 'bg-white hover:bg-[#f5f5f5]',
          ].join(' ')}
        >
          <div className="w-[76px] flex flex-col items-center gap-4">
            {file.kind === 'folder' ? (
              <img
                src={folderIcon}
                alt=""
                width={76}
                height={76}
                draggable={false}
                className="w-[76px] h-[76px] block"
              />
            ) : isImageFile(file.name) ? (
              /* 图片文件展示真实图片内容 */
              <img
                src={previewUrl(file)}
                alt=""
                draggable={false}
                loading="lazy"
                className="w-[76px] max-h-[76px] object-contain rounded-[4px]"
              />
            ) : (
              <img
                src={iconFor(file.name)}
                alt=""
                width={76}
                height={76}
                draggable={false}
                className="w-[76px] h-[76px] block"
              />
            )}
            {file.id === renamingId ? (
              <RenameInput
                initialValue={file.name}
                onCommit={(name) => onRename?.(file.id, name)}
                onCancel={() => onRenameDone?.()}
                className="w-full flex-none text-center"
              />
            ) : (
              <span className="w-full text-center text-[16px] font-medium leading-[22px] text-[#0b0b0c] truncate">
                {file.name}
              </span>
            )}
          </div>
        </button>
      ))}
    </div>
  )
}

