import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, RotateCw, ArrowUpToLine, FolderPlus, ArrowDownUp, Download, Trash2, Ellipsis } from 'lucide-react'
import type { SortField, SortOrder, ViewMode } from '@/types'

interface TopBarProps {
  breadcrumbItems: string[]
  onBreadcrumbClick?: (index: number) => void
  /** 返回上一层级（根目录时不可用） */
  onBack?: () => void
  onUploadFiles?: (files: FileList) => void
  onNewFolder?: () => void
  hasSelection?: boolean
  onDelete?: () => void
  /** 只读站点：隐藏上传、新建、删除等写操作 */
  readOnly?: boolean
  /** 刷新当前文件列表 */
  onRefresh?: () => void
  /** 搜索关键字（受控） */
  searchValue?: string
  onSearchChange?: (value: string) => void
  viewMode: ViewMode
  onViewModeChange: (mode: ViewMode) => void
  sortField: SortField
  sortOrder: SortOrder
  onSortFieldChange: (field: SortField) => void
  onSortOrderChange: (order: SortOrder) => void
}

/**
 * 精确还原 Figma TopBar:
 * - 地址栏 56px: padding=[20,20,8,20], gap=12
 * - 工具栏 40px: padding=[8,20,8,20]
 */
export function TopBar({
  breadcrumbItems,
  onBreadcrumbClick,
  onBack,
  onUploadFiles,
  onNewFolder,
  hasSelection,
  onDelete,
  readOnly,
  onRefresh,
  searchValue = '',
  onSearchChange,
  viewMode,
  onViewModeChange,
  sortField,
  sortOrder,
  onSortFieldChange,
  onSortOrderChange,
}: TopBarProps) {
  const uploadInputRef = useRef<HTMLInputElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  // 排序菜单开关
  const [sortOpen, setSortOpen] = useState(false)
  const sortWrapRef = useRef<HTMLDivElement>(null)

  // 点击外部或按 Esc 关闭排序菜单
  useEffect(() => {
    if (!sortOpen) return
    const onPointerDown = (e: MouseEvent) => {
      if (!sortWrapRef.current?.contains(e.target as Node)) setSortOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSortOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [sortOpen])

  const handleUploadChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) onUploadFiles?.(files)
    e.target.value = ''
  }

  return (
    <div>
      {/* 隐藏的文件选择框（工具栏上传） */}
      <input type="file" multiple className="hidden" onChange={handleUploadChange} ref={uploadInputRef} />
      {/* === 地址栏 + 搜索 (56px) === */}
      <div className="flex items-center gap-3 h-14 px-5 pt-5 pb-2">
        {/* 历史导航: 55×28, border=#f4f4f7, radius=5, 后退 27×28 + 分隔线 + 前进 27×28 */}
        <div className="flex items-center h-7 rounded-[5px] ring-1 ring-inset ring-[#f4f4f7] overflow-hidden">
          <button
            onClick={onBack}
            disabled={breadcrumbItems.length <= 1}
            aria-label="返回上一级"
            className={[
              'w-[27px] h-7 flex items-center justify-center transition-colors',
              breadcrumbItems.length <= 1 ? 'cursor-not-allowed' : 'hover:bg-[#f4f4f4]',
            ].join(' ')}
          >
            <ArrowLeft
              size={14}
              strokeWidth={2}
              className={breadcrumbItems.length <= 1 ? 'text-[#bdbdbd]' : 'text-[#484849]'}
            />
          </button>
          <div className="w-px h-[27px] bg-[#f4f4f7]" />
          <button className="w-[27px] h-7 flex items-center justify-center cursor-not-allowed">
            <ArrowRight size={14} strokeWidth={2} className="text-[#bdbdbd]" />
          </button>
        </div>

        {/* 刷新 28×28, border=#f4f4f7, radius=5 */}
        <button
          onClick={onRefresh}
          title="刷新"
          className="w-7 h-7 flex items-center justify-center rounded-[5px] ring-1 ring-inset ring-[#f4f4f7] hover:bg-[#f4f4f4] transition-colors"
        >
          <RotateCw size={14} strokeWidth={2} className="text-[#484849]" />
        </button>

        {/* 文件路径 bg=#fafafa, border=#f5f5f5, radius=5, padding-left=14 padding-right=12, gap=8 */}
        <div
          className="flex-1 min-w-0 h-7 pl-[14px] pr-3 gap-2 flex items-center rounded-[5px] bg-[#fafafa] border border-[#f5f5f5] hover:bg-[#f5f5f5] hover:border-[#ebebeb] transition-colors overflow-hidden"
          title={breadcrumbItems.join(' / ')}
        >
          {breadcrumbItems.map((item, idx) => {
            const isCurrent = idx === breadcrumbItems.length - 1
            return (
              <span key={`${item}-${idx}`} className="flex items-center gap-2 text-sm text-[#0b0b0c] leading-[19px] min-w-0">
                {idx > 0 && (
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true" className="shrink-0">
                    <path d="M3.4 2.4 6.4 5l-3 2.6" stroke="#484849" strokeWidth="0.85" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
                <button
                  type="button"
                  onClick={() => onBreadcrumbClick?.(idx)}
                  disabled={isCurrent}
                  className={[
                    'truncate transition-colors',
                    isCurrent ? 'cursor-default font-normal' : 'cursor-pointer hover:text-[#161616]',
                  ].join(' ')}
                >
                  {item}
                </button>
              </span>
            )
          })}
        </div>

        {/* 搜索框 200×28, bg=#fafafa, border=#f5f5f5, radius=5, padding-left=9, gap=8；点击聚焦输入框 */}
        <div
          onClick={() => searchInputRef.current?.focus()}
          className="ml-auto w-[200px] h-7 pl-[9px] pr-2 gap-2 rounded-[5px] bg-[#fafafa] border border-[#f5f5f5] hover:bg-[#f5f5f5] hover:border-[#ebebeb] transition-colors flex items-center cursor-text"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="shrink-0">
            <circle cx="8" cy="8" r="5.4" stroke="#858585" strokeWidth="1.275" />
            <path d="M12.6 12.6 15.9 15.9" stroke="#858585" strokeWidth="1.275" strokeLinecap="round" />
          </svg>
          <input
            ref={searchInputRef}
            type="text"
            value={searchValue}
            onChange={(event) => onSearchChange?.(event.target.value)}
            placeholder="搜索"
            aria-label="搜索"
            className="flex-1 min-w-0 bg-transparent outline-none text-sm text-[#0b0b0c] leading-[19px] placeholder:text-[#bdbdbd]"
          />
        </div>
      </div>

      {/* === 操作工具栏 (40px): padding=[8,20,8,20] === */}
      <div className="flex items-center h-10 px-5 py-2">
        {/* 文件操作: gap=8 */}
        <div className="flex items-center gap-2">
          {/* 上传 / 新建文件夹 / 下载 / 删除 / 更多：统一 h=28, border=#e5e5e5, radius=5, gap=7 */}
          {!readOnly && (
            <>
          <button
            onClick={() => uploadInputRef.current?.click()}
            className="h-7 gap-[7px] px-3 inline-flex items-center justify-center rounded-[5px] border border-[#e5e5e5] hover:bg-[#f4f4f4] transition-colors"
          >
            <ArrowUpToLine size={15} strokeWidth={1.6} className="text-[#404040]" />
            <span className="text-sm font-medium text-[#404040] leading-[19px]">上传</span>
          </button>

          <button
            onClick={onNewFolder}
            className="h-7 gap-[7px] px-3 inline-flex items-center justify-center rounded-[5px] border border-[#e5e5e5] hover:bg-[#f4f4f4] transition-colors"
          >
            <FolderPlus size={15} strokeWidth={1.6} className="text-[#404040]" />
            <span className="text-sm font-medium text-[#404040] leading-[19px]">新建文件夹</span>
          </button>
            </>
          )}

          {hasSelection && !readOnly && (
            <>
              <button className="h-7 gap-[7px] px-3 inline-flex items-center justify-center rounded-[5px] border border-[#e5e5e5] hover:bg-[#f4f4f4] transition-colors">
                <Download size={15} strokeWidth={1.6} className="text-[#404040]" />
                <span className="text-sm font-medium text-[#404040] leading-[19px]">下载</span>
              </button>
              <button
                onClick={onDelete}
                className="h-7 gap-[7px] px-3 inline-flex items-center justify-center rounded-[5px] border border-[#e5e5e5] hover:bg-[#f4f4f4] transition-colors"
              >
                <Trash2 size={15} strokeWidth={1.6} className="text-[#404040]" />
                <span className="text-sm font-medium text-[#404040] leading-[19px]">删除</span>
              </button>
              <button className="h-7 gap-[7px] px-3 inline-flex items-center justify-center rounded-[5px] border border-[#e5e5e5] hover:bg-[#f4f4f4] transition-colors">
                <Ellipsis size={15} strokeWidth={1.6} className="text-[#404040]" />
                <span className="text-sm font-medium text-[#404040] leading-[19px]">更多</span>
              </button>
            </>
          )}
        </div>

        {/* 排序与视图切换: gap=8 */}
        <div className="ml-auto flex items-center gap-2">
          {/* 排序 28×28, bg=#f5f5f5, radius=6, 图标 18；点击展开排序菜单 */}
          <div ref={sortWrapRef} className="relative">
            <button
              onClick={() => setSortOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={sortOpen}
              className="w-7 h-7 flex items-center justify-center rounded-[6px] bg-[#f5f5f5] text-[#484849] hover:text-[#161616] transition-colors"
            >
              <ArrowDownUp size={18} strokeWidth={2} />
            </button>

            {sortOpen && (
              <div
                role="menu"
                className="absolute right-0 top-[34px] z-30 w-[148px] rounded-[12px] bg-white p-1 shadow-[0_2px_16px_-4px_rgba(24,24,26,0.05)]"
              >
                <MenuItem
                  label="文件名"
                  active={sortField === 'name'}
                  onClick={() => {
                    onSortFieldChange('name')
                    setSortOpen(false)
                  }}
                />
                <MenuItem
                  label="类型"
                  active={sortField === 'type'}
                  onClick={() => {
                    onSortFieldChange('type')
                    setSortOpen(false)
                  }}
                />
                <MenuItem
                  label="大小"
                  active={sortField === 'size'}
                  onClick={() => {
                    onSortFieldChange('size')
                    setSortOpen(false)
                  }}
                />
                <MenuItem
                  label="创建时间"
                  active={sortField === 'time'}
                  onClick={() => {
                    onSortFieldChange('time')
                    setSortOpen(false)
                  }}
                />

                {/* 分组分隔线 */}
                <div className="my-1 h-px bg-[#f5f5f5]" />

                <MenuItem
                  label="升序"
                  active={sortOrder === 'asc'}
                  onClick={() => {
                    onSortOrderChange('asc')
                    setSortOpen(false)
                  }}
                />
                <MenuItem
                  label="降序"
                  active={sortOrder === 'desc'}
                  onClick={() => {
                    onSortOrderChange('desc')
                    setSortOpen(false)
                  }}
                />
              </div>
            )}
          </div>

          {/* 视图模式 76×28, bg=#f5f5f5, radius=6, padding-x=2 */}
          <div className="h-7 bg-[#f5f5f5] rounded-[6px] px-[2px] inline-flex items-center">
            <ViewBtn active={viewMode === 'list'} onClick={() => onViewModeChange('list')} label="列表">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <circle cx="2.4" cy="4.2" r="0.85" fill="currentColor" />
                <circle cx="2.4" cy="8" r="0.85" fill="currentColor" />
                <circle cx="2.4" cy="11.8" r="0.85" fill="currentColor" />
                <path d="M5.2 4.2H14M5.2 8H14M5.2 11.8H14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
            </ViewBtn>
            <ViewBtn active={viewMode === 'grid'} onClick={() => onViewModeChange('grid')} label="网格">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="2.2" y="2.2" width="4.6" height="4.6" rx="1" stroke="currentColor" strokeWidth="1.3" />
                <rect x="9.2" y="2.2" width="4.6" height="4.6" rx="1" stroke="currentColor" strokeWidth="1.3" />
                <rect x="2.2" y="9.2" width="4.6" height="4.6" rx="1" stroke="currentColor" strokeWidth="1.3" />
                <rect x="9.2" y="9.2" width="4.6" height="4.6" rx="1" stroke="currentColor" strokeWidth="1.3" />
              </svg>
            </ViewBtn>
            <ViewBtn active={viewMode === 'column'} onClick={() => onViewModeChange('column')} label="分栏">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="2.2" y="2.2" width="11.6" height="11.6" rx="2" stroke="currentColor" strokeWidth="1.3" />
                <path d="M6.1 2.2v11.6M9.9 2.2v11.6" stroke="currentColor" strokeWidth="1.3" />
              </svg>
            </ViewBtn>
          </div>
        </div>
      </div>
    </div>
  )
}

function MenuItem({
  label,
  active,
  onClick,
}: {
  label: string
  active?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={[
        'w-full h-10 px-3 flex items-center rounded-lg text-sm font-medium leading-5 text-left transition-colors hover:bg-[#f5f5f5]',
        active ? 'text-[#3379FF]' : 'text-[#181819]',
      ].join(' ')}
    >
      {label}
    </button>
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
        'w-6 h-6 flex items-center justify-center rounded-[5px] transition-colors',
        active ? 'bg-white text-[#484849]' : 'text-[#484849] hover:text-[#161616]',
      ].join(' ')}
    >
      {children}
    </button>
  )
}
