// ===== 后端存储：元数据 + 文件内容均保存在服务器本地磁盘 =====
import type { FileItem, FileKind } from '@/types'

/** 扁平化存储记录（树结构通过 parentId 还原） */
export interface StoredEntry {
  id: string
  parentId: string | null
  name: string
  kind: FileKind
  size?: string
  createdAt?: string
  modifiedAt?: string
  /** 是否已收藏 */
  favorite?: boolean
  /** 文件内容（仅 kind=file） */
  blob?: Blob
  /** 只读站点的静态访问地址 */
  url?: string
}

/** 读取结果：只读站点（无后端）时 readOnly=true */
export interface LoadResult {
  entries: FileItem[]
  readOnly: boolean
}

/** 静态站点兜底：读取构建时生成的 shared-index.json */
async function loadSharedTree(): Promise<FileItem[]> {
  const res = await fetch('/shared-index.json')
  if (!res.ok) throw new Error('没有可展示的文件')
  const records: StoredEntry[] = await res.json()

  const byParent = new Map<string | null, StoredEntry[]>()
  for (const record of records) {
    const key = record.parentId ?? null
    const list = byParent.get(key) ?? []
    list.push(record)
    byParent.set(key, list)
  }

  const build = (parentId: string | null): FileItem[] =>
    (byParent.get(parentId) ?? []).map((record) => ({
      id: record.id,
      name: record.name,
      kind: record.kind,
      size: record.size,
      createdAt: record.createdAt,
      modifiedAt: record.modifiedAt,
      favorite: record.favorite,
      url: record.url,
      children: record.kind === 'folder' ? build(record.id) : undefined,
    }))

  return build(null)
}

/** 请求后端条目；静态站点会返回 HTML，解析 JSON 时抛错 */
async function fetchEntries(): Promise<StoredEntry[]> {
  const res = await fetch('/api/entries', { cache: 'no-store' })
  if (!res.ok) throw new Error(`读取文件列表失败（${res.status}）`)
  const data = JSON.parse(await res.text())
  if (!Array.isArray(data)) throw new Error('返回格式无效')
  return data
}

/**
 * 读取全部记录并还原为树：
 * 优先调用后端；仅在确认没有后端（重试后仍失败且存在静态索引）时退回只读数据
 */
export async function loadFileTree(): Promise<LoadResult> {
  let records: StoredEntry[] | null = null
  let lastError: unknown = null

  for (let attempt = 0; attempt < 2 && !records; attempt++) {
    try {
      records = await fetchEntries()
    } catch (err) {
      lastError = err
      // 短暂抖动先重试，避免误判为只读站点
      if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 300))
    }
  }

  if (!records) {
    const shared = await loadSharedTree().catch(() => null)
    if (shared) return { entries: shared, readOnly: true }
    throw lastError ?? new Error('读取文件列表失败')
  }

  const byParent = new Map<string | null, StoredEntry[]>()
  for (const record of records) {
    const key = record.parentId ?? null
    const list = byParent.get(key) ?? []
    list.push(record)
    byParent.set(key, list)
  }

  const build = (parentId: string | null): FileItem[] =>
    (byParent.get(parentId) ?? []).map((record) => ({
      id: record.id,
      name: record.name,
      kind: record.kind,
      size: record.size,
      createdAt: record.createdAt,
      modifiedAt: record.modifiedAt,
      favorite: record.favorite,
      children: record.kind === 'folder' ? build(record.id) : undefined,
    }))

  return { entries: build(null), readOnly: false }
}

/** 下载单个文件（由服务端以附件形式返回） */
export function downloadEntry(id: string): void {
  const link = document.createElement('a')
  link.href = `/api/files/${id}`
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
}

/** 删除条目（文件夹会级联删除子项） */
export async function deleteEntry(id: string): Promise<void> {
  const res = await fetch(`/api/entries/${id}`, { method: 'DELETE' })
  if (!res.ok) throw new Error(`删除失败（${res.status}）`)
}

/** 移动条目到指定文件夹（parentId 为 null 表示根目录） */
export async function moveEntry(id: string, parentId: string | null): Promise<void> {
  const res = await fetch(`/api/entries/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ parentId }),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => null)
    throw new Error(data?.error ?? `移动失败（${res.status}）`)
  }
}

/** 重命名单个条目 */
export async function renameEntry(id: string, name: string): Promise<void> {
  const res = await fetch(`/api/entries/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  })
  if (!res.ok) throw new Error(`重命名失败（${res.status}）`)
}

/** 设置条目收藏状态 */
export async function setFavorite(id: string, favorite: boolean): Promise<void> {
  const res = await fetch(`/api/entries/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ favorite }),
  })
  if (!res.ok) throw new Error(`收藏失败（${res.status}）`)
}

/** 批量写入（存在则覆盖），文件内容以 multipart 一并上传 */
export async function saveEntries(entries: StoredEntry[]): Promise<void> {
  if (entries.length === 0) return

  const form = new FormData()
  const meta = entries.map(({ blob, ...rest }) => rest)
  form.append('meta', JSON.stringify(meta))
  for (const entry of entries) {
    if (entry.blob) form.append(entry.id, entry.blob, entry.name)
  }

  const res = await fetch('/api/import', { method: 'POST', body: form })
  if (!res.ok) throw new Error(`保存失败（${res.status}）`)
}
