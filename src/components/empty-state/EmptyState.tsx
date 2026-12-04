import { useRef } from 'react'
import uploadFolderImg from '@/assets/illustration-upload-folder.png'
import newFolderImg from '@/assets/illustration-new-folder.png'
import uploadFileImg from '@/assets/illustration-upload-file.png'
import hoverBgImg from '@/assets/card-hover-bg.png'

interface EmptyStateProps {
  onUploadFolder?: (folderName: string, files: FileList) => void
  onNewFolder?: () => void
  onUploadFile?: (files: FileList) => void
}

/**
 * 精确还原 Figma 空状态:
 * - 拖拽提示: font-size=18, weight=600, color=#161616
 * - "或者": font-size=14, weight=400, color=#525252
 * - 卡片容器: 170×186, padding=24, 间距 gap=22（3121-2927=194, 194-170=22）
 * - 内部卡片区域: 120×136, gap=12, 居中
 * - 插图: 100×100
 * - 卡片文字: font-size=18, weight=600
 */
export function EmptyState({ onUploadFolder, onNewFolder, onUploadFile }: EmptyStateProps) {
  const folderInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFolderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      // 仅取文件夹名，整体作为一个文件夹上传，不拆分内部文件
      const relativePath = (files[0] as File & { webkitRelativePath?: string }).webkitRelativePath ?? ''
      const folderName = relativePath.split('/')[0] || '未命名文件夹'
      onUploadFolder?.(folderName, files)
    }
    // 重置以支持再次选择同一文件夹
    e.target.value = ''
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) onUploadFile?.(files)
    // 重置以支持再次选择同一文件
    e.target.value = ''
  }

  const cards = [
    {
      title: '上传文件夹',
      img: uploadFolderImg,
      onClick: () => folderInputRef.current?.click(),
    },
    {
      title: '新建文件夹',
      img: newFolderImg,
      onClick: onNewFolder,
    },
    {
      title: '上传文件',
      img: uploadFileImg,
      onClick: () => fileInputRef.current?.click(),
    },
  ]

  return (
    <div className="flex flex-col items-center">
      {/* 隐藏的文件夹选择框：webkitdirectory 让系统选择器仅能选文件夹 */}
      <input
        ref={folderInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFolderChange}
        {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
      />

      {/* 隐藏的文件选择框 */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFileChange}
      />

      {/* 拖拽提示 */}
      <p className="text-[18px] font-semibold leading-6 text-[#161616]">
        将文件拖拽到此处
      </p>
      {/* "或者" */}
      <p className="mt-[8px] text-[14px] font-normal leading-5 text-[#525252]">
        或者
      </p>

      {/* 三个卡片: gap=22px (170+22=194) */}
      <div className="mt-[22px] flex items-start gap-[22px]">
        {cards.map((card) => (
          <button
            key={card.title}
            type="button"
            onClick={card.onClick}
            className="group relative w-[170px] h-[186px] p-6 flex flex-col items-center gap-3 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
          >
            {/* hover 背景：340×372 压缩图，按卡片尺寸铺满并淡入 */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-lg bg-cover bg-center opacity-0 transition-opacity duration-200 group-hover:opacity-100"
              style={{ backgroundImage: `url(${hoverBgImg})` }}
            />
            {/* 内部区域: 120×136, gap=12, 居中 */}
            <div className="relative w-[120px] flex flex-col items-center gap-3">
              {/* 插图 100×100, 按 2x scale 显示为 100px */}
              <img
                src={card.img}
                alt={card.title}
                width={100}
                height={100}
                className="w-[100px] h-[100px] block group-hover:animate-[upload-folder-wiggle_0.4s_ease-in-out]"
                draggable={false}
              />
              {/* 标题 120×24, font-size=18, weight=600 */}
              <span className="text-[18px] font-semibold leading-6 text-[#090909]">
                {card.title}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
