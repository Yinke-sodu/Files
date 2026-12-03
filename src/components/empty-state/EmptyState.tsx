import uploadFolderImg from '@/assets/illustration-upload-folder.png'
import newFolderImg from '@/assets/illustration-new-folder.png'
import uploadFileImg from '@/assets/illustration-upload-file.png'

interface EmptyStateProps {
  onUploadFolder?: () => void
  onNewFolder?: () => void
  onUploadFile?: () => void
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
  const cards = [
    {
      title: '上传文件夹',
      img: uploadFolderImg,
      onClick: onUploadFolder,
    },
    {
      title: '新建文件夹',
      img: newFolderImg,
      onClick: onNewFolder,
    },
    {
      title: '上传文件',
      img: uploadFileImg,
      onClick: onUploadFile,
    },
  ]

  return (
    <div className="flex flex-col items-center">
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
            className="w-[170px] h-[186px] p-6 flex flex-col items-center gap-3 rounded-lg hover:bg-[#f9fafb] transition-colors cursor-pointer bg-transparent border-0"
          >
            {/* 内部区域: 120×136, gap=12, 居中 */}
            <div className="w-[120px] flex flex-col items-center gap-3">
              {/* 插图 100×100, 按 2x scale 显示为 100px */}
              <img
                src={card.img}
                alt={card.title}
                width={100}
                height={100}
                className="w-[100px] h-[100px] block"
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
