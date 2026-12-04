import { useEffect, useRef, useState } from 'react'

interface RenameInputProps {
  initialValue: string
  onCommit: (value: string) => void
  onCancel: () => void
  className?: string
}

/** 行内重命名输入框：自动聚焦并全选文本，回车/失焦提交，Esc 取消 */
export function RenameInput({ initialValue, onCommit, onCancel, className }: RenameInputProps) {
  const [value, setValue] = useState(initialValue)
  const inputRef = useRef<HTMLInputElement>(null)
  const settled = useRef(false)

  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  const commit = () => {
    if (settled.current) return
    settled.current = true
    const next = value.trim()
    if (next && next !== initialValue) onCommit(next)
    else onCancel()
  }

  const cancel = () => {
    if (settled.current) return
    settled.current = true
    onCancel()
  }

  return (
    <input
      ref={inputRef}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          commit()
        } else if (e.key === 'Escape') {
          e.preventDefault()
          cancel()
        }
      }}
      onBlur={commit}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      className={['min-w-0 h-[26px] px-[6px] rounded-[4px] border border-[#e5e5e5] bg-white text-sm leading-[19px] text-[#0b0b0c] outline-none', className].join(' ')}
    />
  )
}
