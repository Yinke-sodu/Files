import type { FileItem } from '@/types'
import { iconFor, isImageFile } from '@/components/file-list/FileList'
import { RenameInput } from '@/components/common/RenameInput'
import { previewUrl } from '@/utils/fileUrl'
import folderIcon from '@/assets/file-icons/folder.svg'

interface FileGridProps {
  files: FileItem[]
  onFolderOpen?: (file: FileItem) => void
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
 */
export function FileGrid({ files, onFolderOpen, renamingId, onRename, onRenameDone }: FileGridProps) {
  return (
    <div className="w-full flex flex-wrap gap-3 px-5 pt-3">
      {files.map((file) => (
        <button
          key={file.id}
          type="button"
          onClick={file.kind === 'folder' && file.id !== renamingId ? () => onFolderOpen?.(file) : undefined}
          className={[
            'w-[132px] h-[162px] shrink-0 px-8 py-6 flex flex-col items-center justify-center gap-4 rounded-2xl bg-white border-0',
            file.kind === 'folder' && file.id !== renamingId ? 'cursor-pointer' : 'cursor-default',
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

