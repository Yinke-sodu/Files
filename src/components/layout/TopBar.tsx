import { ArrowLeft, ArrowRight, RotateCw, ArrowUpToLine, FolderPlus, ArrowDownUp } from 'lucide-react'
import type { ViewMode } from '@/types'

interface TopBarProps {
  breadcrumbItems: string[]
  viewMode: ViewMode
  onViewModeChange: (mode: ViewMode) => void
}

/**
 * 精确还原 Figma TopBar:
 * - 地址栏 56px: padding=[20,20,8,20], gap=12
 * - 工具栏 40px: padding=[8,20,8,20]
 */
export function TopBar({ breadcrumbItems, viewMode, onViewModeChange }: TopBarProps) {
  return (
    <div>
      {/* === 地址栏 + 搜索 (56px) === */}
      <div className="flex items-center gap-3 h-14 px-5 pt-5 pb-2">
        {/* 历史导航: 后退 27×28, 分隔线, 前进 27×28 */}
        <div className="flex items-center gap-0">
          <button className="w-[27px] h-7 flex items-center justify-center rounded hover:bg-[#f4f4f4] transition-colors">
            <ArrowLeft size={14} strokeWidth={2} className="text-[#484849]" />
          </button>
          <div className="w-px h-[27px] bg-[#f4f4f7] mx-px" />
          <button className="w-[27px] h-7 flex items-center justify-center rounded opacity-40 cursor-not-allowed">
            <ArrowRight size={14} strokeWidth={2} className="text-[#484849]" />
          </button>
        </div>

        {/* 刷新 28×28 */}
        <button className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#f4f4f4] transition-colors">
          <RotateCw size={14} strokeWidth={2} className="text-[#484849]" />
        </button>

        {/* 文件路径 bg=#f9f9f9, gap=8, padding-left=14 padding-right=12 */}
        <div className="h-7 px-[14px] pr-3 gap-2 flex items-center rounded-md bg-[#f9f9f9]">
          {breadcrumbItems.map((item, idx) => (
            <span key={idx} className="flex items-center gap-2 text-sm text-[#0b0b0c]">
              {idx > 0 && <span className="text-[#484849] text-[10px]">›</span>}
              {item}
            </span>
          ))}
        </div>

        {/* 搜索框 200×28, bg=#f9f9f9, padding-right=9 */}
        <div className="ml-auto w-[200px] h-7 px-2 gap-2 rounded-md bg-[#f9f9f9] flex items-center">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="7.25" cy="7.25" r="5.5" stroke="#484849" strokeWidth="1.5" />
            <path d="M11.5 11.5L14 14" stroke="#484849" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span className="text-sm text-[#bdbdbd]">搜索</span>
        </div>
      </div>

      {/* === 操作工具栏 (40px) === */}
      <div className="flex items-center gap-2 h-10 px-5 py-2">
        {/* 上传: gap=7 */}
        <button className="h-7 gap-[7px] px-2 inline-flex items-center rounded-md hover:bg-[#f4f4f4] transition-colors">
          <ArrowUpToLine size={15} strokeWidth={2} className="text-[#484849]" />
          <span className="text-sm font-medium text-[#484849]">上传</span>
        </button>

        {/* 新建文件夹: gap=7 */}
        <button className="h-7 gap-[7px] px-2 inline-flex items-center rounded-md hover:bg-[#f4f4f4] transition-colors">
          <FolderPlus size={15} strokeWidth={2} className="text-[#484849]" />
          <span className="text-sm font-medium text-[#484849]">新建文件夹</span>
        </button>

        {/* 右侧区域 */}
        <div className="ml-auto flex items-center gap-2">
          {/* 排序: 28×28, bg=#f4f4f4 */}
          <button className="w-7 h-7 flex items-center justify-center rounded-md bg-[#f4f4f4] text-[#484849] hover:text-[var(--color-text-primary)] transition-colors">
            <ArrowDownUp size={14} strokeWidth={2} />
          </button>

          {/* 视图模式: 76×28, bg=#f4f4f4, padding-x=2 */}
          <div className="h-7 bg-[#f4f4f4] rounded-md px-[2px] inline-flex items-center">
            <ViewBtn active={viewMode === 'list'} onClick={() => onViewModeChange('list')} label="列表">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="2" y="3" width="12" height="2" rx="0.5" fill="currentColor" />
                <rect x="2" y="7" width="12" height="2" rx="0.5" fill="currentColor" />
                <rect x="2" y="11" width="12" height="2" rx="0.5" fill="currentColor" />
              </svg>
            </ViewBtn>
            <ViewBtn active={viewMode === 'grid'} onClick={() => onViewModeChange('grid')} label="网格">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="2" y="2" width="5" height="5" rx="0.5" fill="currentColor" />
                <rect x="9" y="2" width="5" height="5" rx="0.5" fill="currentColor" />
                <rect x="2" y="9" width="5" height="5" rx="0.5" fill="currentColor" />
                <rect x="9" y="9" width="5" height="5" rx="0.5" fill="currentColor" />
              </svg>
            </ViewBtn>
            <ViewBtn active={viewMode === 'column'} onClick={() => onViewModeChange('column')} label="分栏">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="2" y="2" width="4" height="12" rx="0.5" fill="currentColor" />
                <rect x="7" y="2" width="1" height="12" fill="currentColor" />
                <rect x="10" y="2" width="4" height="12" rx="0.5" fill="currentColor" />
              </svg>
            </ViewBtn>
          </div>
        </div>
      </div>
    </div>
  )
}

function ViewBtn({
  active,
  onClick,
  label,
  children,
}: {
  active: boolean
  onClick: () => void
  label: string
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={[
        'w-6 h-6 flex items-center justify-center rounded transition-colors',
        active
          ? 'bg-white shadow-[0_1px_1px_rgba(0,0,0,0.04)] text-[#161616]'
          : 'text-[#484849] hover:text-[#161616]',
      ].join(' ')}
    >
      {children}
    </button>
  )
}
