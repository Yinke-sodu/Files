import { useEffect, useRef } from 'react'

export interface ContextMenuItem {
  label: string
  onClick?: () => void
  disabled?: boolean
}

interface ContextMenuProps {
  x: number
  y: number
  items: ContextMenuItem[]
  onClose: () => void
}

/**
 * 右键菜单 — 还原 Figma 17-7237：
 * 宽 150、内边距 4、圆角 12、白底
 * 菜单项 140×40、圆角 8、左内边距 12、文字 14/500 #181819
 */
export function ContextMenu({ x, y, items, onClose }: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) onClose()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('scroll', onClose, true)
    window.addEventListener('resize', onClose)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('scroll', onClose, true)
      window.removeEventListener('resize', onClose)
    }
  }, [onClose])

  // 避免菜单超出视口
  const width = 150
  const height = items.length * 40 + 8
  const left = Math.min(x, window.innerWidth - width - 8)
  const top = Math.min(y, window.innerHeight - height - 8)

  return (
    <div
      ref={ref}
      className="fixed z-50 w-[150px] p-1 rounded-xl bg-white shadow-[0_4px_16px_-4px_rgba(24,24,26,0.16)]"
      style={{ left, top }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className="flex flex-col">
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            disabled={item.disabled || !item.onClick}
            onClick={() => {
              item.onClick?.()
              onClose()
            }}
            className="h-10 w-full flex items-center px-3 rounded-lg text-left text-sm font-medium text-[#181819] hover:bg-[#f5f5f5] disabled:text-[#bdbdbd] disabled:hover:bg-transparent transition-colors"
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  )
}
