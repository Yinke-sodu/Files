import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { StatusBar } from './StatusBar'
import type { SortField, SortOrder, ViewMode, FileItem } from '@/types'

interface AppLayoutProps {
  breadcrumbItems: string[]
  onBreadcrumbClick?: (index: number) => void
  onBack?: () => void
  onNavigate?: (label: string) => void
  onUploadFiles?: (files: FileList) => void
  onNewFolder?: () => void
  hasSelection?: boolean
  onDelete?: () => void
  /** 只读站点：隐藏写操作按钮 */
  readOnly?: boolean
  /** 刷新当前文件列表 */
  onRefresh?: () => void
  /** 搜索关键字（受控） */
  searchValue?: string
  onSearchChange?: (value: string) => void
  /** 侧边栏「我的文件」下展示的一级文件夹 */
  folders?: FileItem[]
  onFolderOpen?: (folder: FileItem) => void
  viewMode: ViewMode
  onViewModeChange: (mode: ViewMode) => void
  sortField: SortField
  sortOrder: SortOrder
  onSortFieldChange: (field: SortField) => void
  onSortOrderChange: (order: SortOrder) => void
  statusCount: number
  /** 内容区空白处右键菜单 */
  onBlankContextMenu?: (x: number, y: number) => void
  /** 内容区对齐方式：center 用于空状态，top 用于文件列表 */
  contentAlign?: 'center' | 'top'
  children: React.ReactNode
}

export function AppLayout({
  breadcrumbItems,
  onBreadcrumbClick,
  onBack,
  onNavigate,
  onUploadFiles,
  onNewFolder,
  hasSelection,
  onDelete,
  readOnly,
  onRefresh,
  searchValue,
  onSearchChange,
  folders,
  onFolderOpen,
  viewMode,
  onViewModeChange,
  sortField,
  sortOrder,
  onSortFieldChange,
  onSortOrderChange,
  statusCount,
  contentAlign = 'center',
  onBlankContextMenu,
  children,
}: AppLayoutProps) {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--color-bg-page)]">
      <Sidebar folders={folders} onFolderOpen={onFolderOpen} onNavigate={onNavigate} />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          breadcrumbItems={breadcrumbItems}
          onBreadcrumbClick={onBreadcrumbClick}
          onBack={onBack}
          onUploadFiles={onUploadFiles}
          onNewFolder={onNewFolder}
          hasSelection={hasSelection}
          onDelete={onDelete}
          readOnly={readOnly}
          onRefresh={onRefresh}
          searchValue={searchValue}
          onSearchChange={onSearchChange}
          viewMode={viewMode}
          onViewModeChange={onViewModeChange}
          sortField={sortField}
          sortOrder={sortOrder}
          onSortFieldChange={onSortFieldChange}
          onSortOrderChange={onSortOrderChange}
        />
        {/* 内容区：空状态上下居中并上移约 48px；列表从顶部开始 */}
        <div
          className={
            contentAlign === 'top'
              ? 'flex-1 overflow-auto'
              : 'flex-1 flex items-center justify-center overflow-auto pb-24'
          }
          onContextMenu={
            onBlankContextMenu
              ? (event) => {
                  // 行内右键已 stopPropagation，这里只响应空白处
                  event.preventDefault()
                  onBlankContextMenu(event.clientX, event.clientY)
                }
              : undefined
          }
        >
          {children}
        </div>
        <StatusBar count={statusCount} />
      </div>
    </div>
  )
}
