// ===== 文件管理系统类型定义 =====

export type FileKind = 'folder' | 'file'
export type ViewMode = 'list' | 'grid' | 'column'
/** 排序字段 */
export type SortField = 'name' | 'type' | 'size' | 'time'
/** 排序方向 */
export type SortOrder = 'asc' | 'desc'

export interface FileItem {
  id: string
  name: string
  kind: FileKind
  size?: string
  modifiedAt?: string
  createdAt?: string
  owner?: string
  /** 是否已收藏（展示在「我的收藏」） */
  favorite?: boolean
  /** 只读站点下的静态访问地址（在线模式由后端接口提供） */
  url?: string
  /** 文件夹内的文件（仅 kind=folder 时有值） */
  children?: FileItem[]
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
