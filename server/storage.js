// ===== 存储层：对象存储（火山引擎 TOS）与本地磁盘两种实现 =====
// 配置了 TOS_BUCKET 时使用对象存储，否则回退到本地磁盘（本地开发默认）
import fs from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { TosClient } from '@volcengine/tos-sdk'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, 'storage')
export const FILES_DIR = path.join(DATA_DIR, 'files')
const INDEX_FILE = path.join(DATA_DIR, 'entries.json')

const bucket = process.env.TOS_BUCKET
const region = process.env.TOS_REGION || 'cn-beijing'
/** 是否使用对象存储 */
export const useObjectStorage = Boolean(bucket)
/** 元数据与文件在桶内的前缀 */
const INDEX_KEY = process.env.TOS_INDEX_KEY || 'file-manager/entries.json'
const FILE_PREFIX = 'file-manager/files/'

const tos = useObjectStorage
  ? new TosClient({
      accessKeyId: process.env.TOS_ACCESS_KEY_ID,
      accessKeySecret: process.env.TOS_SECRET_ACCESS_KEY,
      region,
      endpoint: process.env.TOS_ENDPOINT || `tos-${region}.volces.com`,
    })
  : null

export const storageLabel = useObjectStorage
  ? `对象存储 TOS：${bucket}/${FILE_PREFIX}`
  : `本地磁盘：${DATA_DIR}`

export async function initStorage() {
  if (useObjectStorage) return
  await fs.mkdir(FILES_DIR, { recursive: true })
}

/** 读取全部条目，索引不存在时返回空数组 */
export async function readIndex() {
  if (useObjectStorage) {
    try {
      const result = await tos.getObjectV2({ bucket, key: INDEX_KEY })
      const chunks = []
      for await (const chunk of result.data.content) chunks.push(chunk)
      const text = Buffer.concat(chunks).toString('utf8')
      const parsed = JSON.parse(text)
      return Array.isArray(parsed) ? parsed : []
    } catch (err) {
      // 首次部署时索引对象还不存在
      if (err?.statusCode === 404 || err?.code === 'NoSuchKey') return []
      throw err
    }
  } else {
    try {
      const parsed = JSON.parse(await fs.readFile(INDEX_FILE, 'utf8'))
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }
}

/** 写入全部条目（串行执行，避免并发覆盖与临时文件竞争） */
let writeQueue = Promise.resolve()
export async function writeIndex(entries) {
  // 立即快照，防止后续内存修改影响本次写入内容
  const body = JSON.stringify(entries, null, 2)
  const task = writeQueue.then(async () => {
    if (useObjectStorage) {
      await tos.putObject({
        bucket,
        key: INDEX_KEY,
        body: Buffer.from(body, 'utf8'),
        contentType: 'application/json',
      })
      return
    }
    // 唯一临时文件名，写入后原子替换
    const tmp = `${INDEX_FILE}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`
    await fs.writeFile(tmp, body)
    await fs.rename(tmp, INDEX_FILE)
  })
  // 队列不能因单次失败而中断
  writeQueue = task.catch((err) => console.error('写入索引失败', err))
  return task
}

/** 保存上传的文件内容，返回存储用的 storedName */
export async function putUpload({ id, ext, buffer, mimetype }) {
  if (useObjectStorage) {
    const key = `${FILE_PREFIX}${id}${ext}`
    await tos.putObject({ bucket, key, body: buffer, contentType: mimetype })
    return key
  }
  const fileName = `${id}${ext}`
  await fs.writeFile(path.join(FILES_DIR, fileName), buffer)
  return fileName
}

/** 删除已存储的文件内容，失败不抛错 */
export async function deleteStored(storedName) {
  if (!storedName) return
  try {
    if (useObjectStorage) await tos.deleteObject({ bucket, key: storedName })
    else await fs.unlink(path.join(FILES_DIR, path.basename(storedName)))
  } catch {
    // 清理失败不影响主流程
  }
}

/** 把已存储的文件内容输出到响应流 */
export async function pipeStored(storedName, res) {
  if (useObjectStorage) {
    const result = await tos.getObjectV2({ bucket, key: storedName })
    const { content, contentType, contentLength } = result.data
    if (contentType) res.setHeader('Content-Type', contentType)
    if (contentLength) res.setHeader('Content-Length', String(contentLength))
    content.on('error', () => res.destroy())
    content.pipe(res)
    return
  }

  const filePath = path.join(FILES_DIR, path.basename(storedName))
  await new Promise((resolve, reject) => {
    const stream = createReadStream(filePath)
    stream.on('error', reject)
    stream.on('end', resolve)
    stream.pipe(res)
  })
}
