import { ChevronDown, ChevronRight, Folder, Trash2, Settings } from 'lucide-react'
import { cn } from '@/utils/cn'

interface MenuSubItem {
  id: string
  label: string
}

interface SidebarNavItem {
  id: string
  label: string
  children?: MenuSubItem[]
  showChevronRight?: boolean
}

interface SidebarProps {
  activeId?: string
}

/**
 * 精确还原 Figma Sidebar:
 * - 整体 padding: top=20, right=12, bottom=16, left=12
 * - 内部 gap=32
 * - 菜单 item: h=40, padding=[10,14,10,14], gap=12, bg=#ffffff
 * - 子项: paddingLeft=44 (缩进)
 */
export function Sidebar({ activeId = 'my-files' }: SidebarProps) {
  const navItems: SidebarNavItem[] = [
    {
      id: 'my-files',
      label: '我的文件',
      children: [
        { id: 'mf-1', label: '我的文件' },
        { id: 'mf-2', label: '我的文件' },
        { id: 'mf-3', label: '我的文件' },
      ],
    },
    { id: 'favorites', label: '知识库', showChevronRight: true },
    { id: 'recycle', label: '我的收藏', showChevronRight: true },
    { id: 'trash', label: '回收站', showChevronRight: true },
  ]

  const createdItems: MenuSubItem[] = [
    { id: 'to-1', label: 'To 1' },
    { id: 'to-2', label: 'To 2' },
  ]

  return (
    <aside className="w-[260px] h-full bg-[#f4f4f4] shrink-0 flex flex-col">
      {/* === 整体容器 padding + gap === */}
      <div className="flex flex-col gap-8 py-5 pr-3 pl-3 h-full">
        {/* --- 上半部分 --- */}
        <div className="flex flex-col gap-3">
          {/* Brand Header: 236x32, gap=8 */}
          <div className="flex items-center gap-2 h-8">
            <div className="flex items-center gap-2.5">
              {/* Logo 32x32 */}
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#5B8FF9] to-[#4A6FE3] flex items-center justify-center">
                <Folder size={18} strokeWidth={2.5} className="text-white" />
              </div>
              <span className="text-base font-semibold text-[#090909]">文件管理</span>
            </div>
          </div>

          {/* 菜单 section 1: gap=1 （菜单项间距） */}
          <div className="flex flex-col gap-[1px]">
            {/* 第一组：展开状态 我的文件 */}
            {navItems.slice(0, 1).map((item) => (
              <div key={item.id}>
                {/* 展开项（chevron-down + 文字） */}
                <MenuRow
                  label={item.label}
                  isActive={item.id === activeId}
                  showChevronDown
                />
                {/* 子项 paddingLeft=44 缩进 */}
                {item.children?.map((child) => (
                  <MenuRow
                    key={child.id}
                    label={child.label}
                    padLeft="pl-[44px]"
                  />
                ))}
              </div>
            ))}
            {/* 剩余项 */}
            {navItems.slice(1).map((item) => (
              <MenuRow
                key={item.id}
                label={item.label}
                icon={<Folder size={15} strokeWidth={2} />}
                showChevronRight={item.showChevronRight}
              />
            ))}
          </div>

          {/* "我创建的" section: gap=1 */}
          <div className="flex flex-col gap-[1px]">
            {/* 标题行: "我创建的" + 删除按钮 */}
            <div className="flex items-center justify-between h-10 pl-[9px] pr-[1px]">
              <span className="text-[12px] font-normal text-[#525252]">我创建的</span>
              <button
                className="w-8 h-8 rounded-lg bg-[#f4f4f7] flex items-center justify-center text-[#888] hover:text-[var(--color-text-primary)] transition-colors"
                title="删除标签"
              >
                <Trash2 size={16} strokeWidth={2} />
              </button>
            </div>
            {createdItems.map((item) => (
              <MenuRow
                key={item.id}
                label={item.label}
                icon={<Folder size={15} strokeWidth={2} />}
                showChevronRight
              />
            ))}
          </div>
        </div>

        {/* --- 底部设置（用 flex-1 + mt-auto 推到底） --- */}
        <div className="flex-1" />
        <div className="flex flex-col pt-2.5 gap-1">
          <div className="flex flex-col gap-1">
            <MenuRow
              label="设置"
              padH="px-[9px]"
              icon={<Settings size={16} strokeWidth={2} />}
              showChevronRight
              labelColor="#525252"
            />
          </div>
        </div>
      </div>
    </aside>
  )
}

/**
 * 菜单项 row 组件 — 精确还原 Figma
 * h=40, padding=[10,14,10,14], gap=12, bg=#ffffff
 */
function MenuRow({
  label,
  isActive,
  showChevronDown,
  showChevronRight,
  icon,
  padLeft,
  padH = 'px-[14px]',
  labelColor = '#090909',
}: {
  label: string
  isActive?: boolean
  showChevronDown?: boolean
  showChevronRight?: boolean
  icon?: React.ReactNode
  padLeft?: string
  padH?: string
  labelColor?: string
}) {
  return (
    <div
      className={cn(
        'flex items-center h-10 rounded-md cursor-pointer',
        'transition-colors duration-150',
        padH,
        padLeft,
        isActive
          ? 'bg-white shadow-[var(--shadow-card)]'
          : 'bg-transparent hover:bg-white/80',
      )}
    >
      {/* 左部图标或 chevron */}
      {showChevronDown ? (
        <span className="flex items-center justify-center w-[18px] h-[18px] text-[var(--color-text-tertiary)]">
          <ChevronDown size={14} strokeWidth={2.5} />
        </span>
      ) : icon ? (
        <span className="flex items-center justify-center w-[18px] h-[18px] text-[#484849]">
          {icon}
        </span>
      ) : null}

      {/* 标签文字 */}
      <span
        className={cn(
          'text-sm truncate ml-3',
          isActive ? 'font-medium' : 'font-normal',
        )}
        style={{ color: labelColor }}
      >
        {label}
      </span>

      {/* 右部 chevron-right */}
      {showChevronRight && (
        <span className="ml-auto flex items-center justify-center w-[18px] h-[18px] text-[#a4a3aa]">
          <ChevronRight size={14} strokeWidth={2} />
        </span>
      )}
    </div>
  )
}
