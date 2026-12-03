// ===== 文件管理系统类型定义 =====

export type FileKind = 'folder' | 'file'
export type ViewMode = 'list' | 'grid' | 'column'

export interface FileItem {
  id: string
  name: string
  kind: FileKind
  size?: string
  modifiedAt?: string
  createdAt?: string
  owner?: string
}

export interface SidebarItem {
  id: string
  label: string
  icon?: string // Lucide icon name
  count?: number
  children?: SidebarItem[]
}

export interface SidebarSection {
  id: string
  title: string
  collapsible?: boolean
  collapsed?: boolean
  items: SidebarItem[]
}
