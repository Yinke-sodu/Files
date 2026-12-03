// ===== Mock：空状态时的侧边栏数据 =====
import type { SidebarSection, SidebarItem } from '@/types'

export const sidebarSections: SidebarSection[] = [
  {
    id: 'mine',
    title: '',
    collapsible: true,
    collapsed: false,
    items: [
      {
        id: 'my-files',
        label: '我的文件',
        children: [
          { id: 'mf-1', label: '我的文件' },
          { id: 'mf-2', label: '我的文件' },
          { id: 'mf-3', label: '我的文件' },
        ],
      },
      { id: 'knowledge', label: '知识库' },
      { id: 'favorites', label: '我的收藏' },
      { id: 'trash', label: '回收站' },
    ],
  },
  {
    id: 'created',
    title: '我创建的',
    items: [
      { id: 'to-1', label: 'To 1' },
      { id: 'to-2', label: 'To 2' },
    ],
  },
]

export const bottomItems: SidebarItem[] = [
  { id: 'settings', label: '设置' },
]

export const breadcrumb = ['我的文件', 'DeepTutor']
