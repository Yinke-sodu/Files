interface StatusBarProps {
  count: number
}

/**
 * 精确还原 Figma 底部状态栏:
 * - h=32, padding-right=20
 * - text="共 8 项", font-size=12, color=#a4a3aa
 */
export function StatusBar({ count }: StatusBarProps) {
  return (
    <div className="h-8 px-5 flex items-center text-xs text-[#a4a3aa] bg-[#ffffff] border-t border-[#f4f4f7]">
      共 {count} 项
    </div>
  )
}
