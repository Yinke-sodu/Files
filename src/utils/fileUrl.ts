import type { FileItem } from '@/types'

/** 文件预览地址：只读站点使用静态路径，在线模式走后端接口 */
export function previewUrl(file: FileItem): string {
  return file.url ?? `/api/files/${file.id}?inline=1`
}
