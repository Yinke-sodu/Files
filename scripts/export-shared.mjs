// ===== 只读站点数据导出 =====
// 扫描 public/shared 目录（可放多级文件夹），生成：
//   public/shared-index.json  条目索引（parentId 表达层级）
// 文件本身随 public 一起被打包进站点，路径为 /shared/...
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(__dirname, '..', 'public', 'shared')
const OUT = path.join(__dirname, '..', 'public', 'shared-index.json')

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let i = 0
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024
    i++
  }
  return `${value >= 10 ? Math.round(value) : value.toFixed(1)} ${units[i]}`
}

function formatTime(ms) {
  const d = new Date(ms)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}–${pad(d.getMonth() + 1)}–${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const idByPath = new Map()
const mkId = (rel) => {
  if (!idByPath.has(rel)) idByPath.set(rel, `shared-${idByPath.size + 1}-${Buffer.from(rel).toString('hex').slice(0, 12)}`)
  return idByPath.get(rel)
}

const entries = []

async function walk(dir, relDir) {
  const items = await fs.readdir(dir, { withFileTypes: true })
  items.sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN'))
  for (const item of items) {
    if (item.name.startsWith('.')) continue
    const rel = relDir ? `${relDir}/${item.name}` : item.name
    const abs = path.join(dir, item.name)
    const stat = await fs.stat(abs)
    if (item.isDirectory()) {
      entries.push({
        id: mkId(rel),
        parentId: relDir ? mkId(relDir) : null,
        name: item.name,
        kind: 'folder',
        size: '–',
        createdAt: formatTime(stat.mtimeMs),
        modifiedAt: formatTime(stat.mtimeMs),
      })
      await walk(abs, rel)
    } else if (item.isFile()) {
      entries.push({
        id: mkId(rel),
        parentId: relDir ? mkId(relDir) : null,
        name: item.name,
        kind: 'file',
        size: formatSize(stat.size),
        createdAt: formatTime(stat.mtimeMs),
        modifiedAt: formatTime(stat.mtimeMs),
        // 静态站点下的直接访问地址
        url: `/shared/${rel.split('/').map(encodeURIComponent).join('/')}`,
      })
    }
  }
}

try {
  await fs.access(ROOT)
  await walk(ROOT, '')
  await fs.writeFile(OUT, JSON.stringify(entries, null, 2))
  console.log(`只读索引已生成：${entries.length} 条 -> public/shared-index.json`)
} catch {
  console.log('未找到 public/shared 目录，跳只读索引生成')
}
