import { useState } from 'react'
import { ChevronDown, ChevronRight, Settings, Trash2, Star } from 'lucide-react'
import { cn } from '@/utils/cn'
import brandLogo from '@/assets/brand-logo.png'
import sidebarFolderIcon from '@/assets/sidebar-folder.svg'
import type { FileItem } from '@/types'

interface SidebarNavItem {
  id: string
  label: string
}

interface SidebarProps {
  activeId?: string
  onNavigate?: (label: string) => void
  /** 一级文件夹（「我的文件」下展示） */
  folders?: FileItem[]
  onFolderOpen?: (folder: FileItem) => void
}

/**
 * 精确还原 Figma Sidebar (2-1224):
 * - 260 宽, bg=#f5f5f5, padding=[20,12,16,12]
 * - 菜单项 h=40, radius=8, gap=12; 子项 paddingLeft=44
 * - 文字 14/19.6, 字重 500, #0a0a0a
 */
export function Sidebar({ activeId = 'my-files', onNavigate, folders = [], onFolderOpen }: SidebarProps) {
  // 当前选中项（顶层菜单或子项）
  const [selectedId, setSelectedId] = useState(activeId)
  const navItems: SidebarNavItem[] = [
    { id: 'my-files', label: '我的文件' },
    { id: 'favorites', label: '我的收藏' },
    { id: 'recycle', label: '回收站' },
  ]
  // 仅展示一级文件夹
  const topFolders = folders.filter((item) => item.kind === 'folder')
  // 「我的文件」子菜单展开状态
  const [myFilesOpen, setMyFilesOpen] = useState(true)

  return (
    <aside className="w-[260px] h-full bg-[#f5f5f5] shrink-0 flex flex-col">
      <div className="flex flex-col gap-8 pt-5 pb-4 px-3 h-full">
        <div className="flex flex-col gap-3">
          {/* Brand Header: 236×32, logo 32 + 文字 16/600, gap=10 */}
          <div className="flex items-center gap-2.5 h-8">
            <img
              src={brandLogo}
              alt="文件管理"
              width={32}
              height={32}
              draggable={false}
              className="w-8 h-8 rounded-lg block shrink-0"
            />
            <span className="text-[16px] font-semibold leading-[22px] text-[#0a0a0a]">文件管理</span>
          </div>

          {/* 菜单 section: 间距 1 */}
          <div className="flex flex-col gap-[1px]">
            {/* 我的文件（可收起/展开子菜单） */}
            <MenuRow
              label={navItems[0].label}
              isActive={selectedId === navItems[0].id}
              leading="chevron"
              expanded={myFilesOpen}
              onClick={() => {
                setSelectedId(navItems[0].id)
                onNavigate?.(navItems[0].label)
                setMyFilesOpen((open) => !open)
              }}
            />
            {myFilesOpen &&
              topFolders.map((folder) => (
                <MenuRow
                  key={folder.id}
                  label={folder.name}
                  indent
                  isActive={selectedId === folder.id}
                  onClick={() => {
                    setSelectedId(folder.id)
                    onFolderOpen?.(folder)
                  }}
                />
              ))}

            {/* 我的收藏 / 回收站 */}
            {navItems.slice(1).map((item) => (
              <MenuRow
                key={item.id}
                label={item.label}
                isActive={selectedId === item.id}
                leading={item.id === 'recycle' ? 'trash' : item.id === 'favorites' ? 'star' : 'icon'}
                onClick={() => {
                  setSelectedId(item.id)
                  onNavigate?.(item.label)
                }}
              />
            ))}
          </div>
        </div>

        {/* 底部设置 */}
        <div className="flex-1" />
        <div className="flex flex-col pt-2.5">
          <button
            type="button"
            className="flex items-center h-10 px-[9px] gap-[10px] rounded-md cursor-pointer transition-colors duration-150 bg-transparent hover:bg-white/80"
          >
            <span className="flex items-center justify-center w-4 h-4 text-[#525252]">
              <Settings size={16} strokeWidth={1.6} />
            </span>
            <span className="text-sm font-normal leading-[20px] text-[#525252] truncate">设置</span>
            <span className="ml-auto flex items-center justify-center w-[15px] h-[15px] text-[#0a0a0a]">
              <ChevronRight size={15} strokeWidth={1.5} />
            </span>
          </button>
        </div>
      </div>
    </aside>
  )
}

/**
 * 菜单项 row — Figma sidebar-item:
 * h=40, padding=[10,14,10,14], gap=12, radius=8, 选中白底
 * 子项 paddingLeft=44, gap=8
 */
function MenuRow({
  label,
  isActive,
  leading = 'icon',
  indent,
  expanded,
  onClick,
}: {
  label: string
  isActive?: boolean
  leading?: 'icon' | 'chevron' | 'trash' | 'star'
  indent?: boolean
  /** chevron 展开方向：false 时朝右 */
  expanded?: boolean
  onClick?: () => void
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'flex items-center h-10 rounded-lg cursor-pointer',
        'transition-colors duration-150',
        indent ? 'pl-[44px] pr-[14px] gap-2' : 'px-[14px] gap-3',
        isActive ? 'bg-white' : 'bg-transparent hover:bg-white/80',
      )}
    >
      {/* 左部：chevron / 文件夹图标 / 回收站垃圾桶图标 */}
      {leading === 'chevron' ? (
        <span className="flex items-center justify-center w-[18px] h-[18px] text-[#0a0a0a]">
          <ChevronDown
            size={18}
            strokeWidth={2}
            className="transition-transform"
            style={{ transform: expanded === false ? 'rotate(-90deg)' : undefined }}
          />
        </span>
      ) : leading === 'trash' ? (
        <span className="flex items-center justify-center w-[18px] h-[18px] text-[#0a0a0a]">
          <Trash2 size={18} strokeWidth={2} />
        </span>
      ) : leading === 'star' ? (
        <span className="flex items-center justify-center w-[18px] h-[18px] text-[#0a0a0a]">
          <Star size={18} strokeWidth={2} />
        </span>
      ) : (
        <span className="flex items-center justify-center w-[18px] h-[18px] text-[#0a0a0a]">
          <img src={sidebarFolderIcon} alt="" width={18} height={18} draggable={false} className="w-[18px] h-[18px] block" />
        </span>
      )}

      <span className="text-sm font-medium leading-[19.6px] text-[#0a0a0a] truncate">{label}</span>
    </div>
  )
}
