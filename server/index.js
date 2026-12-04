// ===== 文件管理后端：元数据索引 + 文件存储（对象存储 / 本地磁盘） =====
import express from 'express'
import multer from 'multer'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  deleteStored,
  initStorage,
  pipeStored,
  putUpload,
  readIndex,
  storageLabel,
  writeIndex,
} from './storage.js'
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST_DIR = path.join(__dirname, '..', 'dist')
const PORT = Number(process.env.PORT) || 3100

await initStorage()

/** 条目索引（元数据） */
let entries = await readIndex()

const saveIndex = () => writeIndex(entries)

// 统一接收内存中的文件内容，再由存储层写入对象存储或本地磁盘
const upload = multer()

const app = express()
app.use(express.json())

const isValidId = (id) => typeof id === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(id)

/** 全部条目（去掉磁盘路径） */
app.get('/api/entries', (_req, res) => {
  res.json(
    entries.map(({ id, parentId, name, kind, size, createdAt, modifiedAt, favorite }) => ({
      id,
      parentId,
      name,
      kind,
      size,
      createdAt,
      modifiedAt,
      favorite: Boolean(favorite),
    })),
  )
})

/** 批量写入条目（文件以 multipart 字段名 = 条目 id 传入） */
app.post('/api/import', upload.any(), async (req, res) => {
  try {
    const meta = JSON.parse(req.body.meta || '[]')
    if (!Array.isArray(meta)) return res.status(400).json({ error: 'meta 必须是数组' })

    const filesByField = new Map()
    for (const file of req.files ?? []) filesByField.set(file.fieldname, file)

    for (const item of meta) {
      if (!isValidId(item.id)) return res.status(400).json({ error: '非法 id' })
      const next = {
        id: item.id,
        parentId: item.parentId ?? null,
        name: String(item.name ?? ''),
        kind: item.kind === 'folder' ? 'folder' : 'file',
        size: item.size ?? '–',
        createdAt: item.createdAt,
        modifiedAt: item.modifiedAt,
      }
      if (item.favorite !== undefined) next.favorite = Boolean(item.favorite)
      const file = filesByField.get(item.id)
      if (file) {
        next.storedName = await putUpload({
          id: next.id,
          ext: path.extname(file.originalname).slice(0, 16),
          buffer: file.buffer,
          mimetype: file.mimetype,
        })
      }

      const index = entries.findIndex((entry) => entry.id === next.id)
      if (index >= 0) entries[index] = { ...entries[index], ...next }
      else entries.push(next)
    }

    await saveIndex()
    res.json({ ok: true, count: meta.length })
  } catch (err) {
    console.error('写入失败', err)
    res.status(500).json({ error: '写入失败' })
  }
})

/** 删除条目（文件夹会连同所有子项一起删除） */
app.delete('/api/entries/:id', async (req, res) => {
  const root = entries.find((item) => item.id === req.params.id)
  if (!root) return res.status(404).json({ error: '条目不存在' })

  // 收集自身与所有后代
  const toRemove = new Set([root.id])
  let changed = true
  while (changed) {
    changed = false
    for (const item of entries) {
      if (item.parentId && toRemove.has(item.parentId) && !toRemove.has(item.id)) {
        toRemove.add(item.id)
        changed = true
      }
    }
  }

  const removed = entries.filter((item) => toRemove.has(item.id))
  entries = entries.filter((item) => !toRemove.has(item.id))
  await saveIndex()

  // 删除已存储的文件内容，失败不影响接口结果
  await Promise.all(removed.filter((item) => item.storedName).map((item) => deleteStored(item.storedName)))

  res.json({ ok: true, removed: removed.length })
})

/** 重命名条目 */
app.patch('/api/entries/:id', async (req, res) => {
  const entry = entries.find((item) => item.id === req.params.id)
  if (!entry) return res.status(404).json({ error: '条目不存在' })

  // 重命名（可选）
  if (req.body?.name !== undefined) {
    const name = String(req.body.name).trim()
    if (!name) return res.status(400).json({ error: '名称不能为空' })
    entry.name = name.slice(0, 255)
  }

  // 移动（可选）：parentId 为 null 表示根目录
  if (req.body?.parentId !== undefined) {
    const targetId = req.body.parentId === null ? null : String(req.body.parentId)
    if (targetId !== null) {
      const target = entries.find((item) => item.id === targetId)
      if (!target || target.kind !== 'folder') {
        return res.status(400).json({ error: '目标文件夹不存在' })
      }
      // 不能移动到自身或自身的子孙目录
      const forbidden = new Set([entry.id])
      let changed = true
      while (changed) {
        changed = false
        for (const item of entries) {
          if (item.parentId && forbidden.has(item.parentId) && !forbidden.has(item.id)) {
            forbidden.add(item.id)
            changed = true
          }
        }
      }
      if (forbidden.has(targetId)) {
        return res.status(400).json({ error: '不能移动到自身或其子目录' })
      }
    }
    entry.parentId = targetId
  }

  // 收藏（可选）
  if (req.body?.favorite !== undefined) {
    entry.favorite = Boolean(req.body.favorite)
  }

  await saveIndex()
  res.json({ ok: true })
})

/** 下载/预览文件内容（inline=1 时用于页面内预览） */
app.get('/api/files/:id', async (req, res) => {
  const entry = entries.find((item) => item.id === req.params.id)
  if (!entry?.storedName) return res.status(404).json({ error: '文件不存在' })

  const encodedName = encodeURIComponent(entry.name)
  const inline = req.query.inline === '1'
  res.setHeader(
    'Content-Disposition',
    inline ? `inline; filename*=UTF-8''${encodedName}` : `attachment; filename*=UTF-8''${encodedName}`,
  )

  try {
    await pipeStored(entry.storedName, res)
  } catch (err) {
    console.error('读取文件失败', err)
    if (!res.headersSent) res.status(404).json({ error: '文件内容不存在' })
    else res.destroy()
  }
})

/** 健康检查 */
app.get('/api/health', (_req, res) => res.json({ ok: true, count: entries.length }))

/** 生产环境托管构建产物 */
app.use(express.static(DIST_DIR))
app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(DIST_DIR, 'index.html')))

app.listen(PORT, () => {
  console.log(`文件服务已启动: http://localhost:${PORT} (存储: ${storageLabel})`)
})
