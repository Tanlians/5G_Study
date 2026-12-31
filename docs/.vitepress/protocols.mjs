import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = path.dirname(fileURLToPath(import.meta.url))

/** docs 根目录 */
export const DOCS_DIR = path.resolve(currentDir, '..')
/** 协议文档根目录：新增/删除这里的 Markdown 会自动反映到导航与索引 */
export const PROTOCOLS_DIR = path.join(DOCS_DIR, 'protocols')

/**
 * 轻量 frontmatter 解析：只处理常用的一层 key: value
 * 支持 title、description、order、draft、navTitle 等字段。
 */
export function parseFrontmatter(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (!match) return { data: {}, body: source }

  const data = {}
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/)
    if (!kv) continue
    const key = kv[1]
    let value = kv[2].trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (value === 'true') value = true
    else if (value === 'false') value = false
    else if (value !== '' && Number.isFinite(Number(value))) value = Number(value)
    data[key] = value
  }

  return { data, body: source.slice(match[0].length) }
}

function stripMarkdown(text) {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[*_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** 优先取 frontmatter.title，其次取正文第一个一级标题，最后用文件名 */
export function extractTitle(body, fallback) {
  const heading = body.match(/^#\s+(.+?)\s*$/m)
  if (heading) return stripMarkdown(heading[1]) || fallback
  return fallback
}

/** 优先取 frontmatter.description，其次取正文第一段作为摘要 */
export function extractSummary(body, fallback = '') {
  const lines = body.split(/\r?\n/)
  const paragraph = []
  let inFence = false

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (line.startsWith('```')) {
      if (inFence) {
        inFence = false
        if (paragraph.length) break
      } else {
        inFence = true
      }
      continue
    }
    if (inFence) continue
    if (!line) {
      if (paragraph.length) break
      continue
    }
    if (/^(#{1,6}\s|:::|<!--|\|)/.test(line) || /^([-*_]\s*){3,}$/.test(line)) {
      if (paragraph.length) break
      continue
    }
    paragraph.push(line.replace(/^>\s?/, ''))
  }

  const text = stripMarkdown(paragraph.join(' '))
  if (!text) return fallback
  return text.length > 110 ? `${text.slice(0, 110)}…` : text
}

function readMarkdown(file) {
  const source = fs.readFileSync(file, 'utf8')
  const { data, body } = parseFrontmatter(source)
  const base = path.basename(file, path.extname(file))
  const rel = path.relative(DOCS_DIR, file).split(path.sep).join('/')
  const isIndex = /^index$/i.test(base)

  const link = isIndex
    ? `/${rel.replace(/index\.md$/i, '')}`
    : `/${rel.replace(/\.md$/i, '.html')}`

  const explicitOrder = Number(data.order)
  const title =
    typeof data.title === 'string' && data.title.trim()
      ? data.title.trim()
      : extractTitle(body, base)
  const description =
    typeof data.description === 'string' ? data.description.trim() : ''

  return {
    file,
    rel,
    isIndex,
    draft: data.draft === true,
    title,
    navTitle: typeof data.navTitle === 'string' ? data.navTitle.trim() : '',
    description,
    summary: description || extractSummary(body, ''),
    order: Number.isFinite(explicitOrder) ? explicitOrder : 9999,
    link
  }
}

function sortDocs(a, b) {
  if (a.isIndex !== b.isIndex) return a.isIndex ? -1 : 1
  if (a.order !== b.order) return a.order - b.order
  return a.title.localeCompare(b.title, 'zh-CN', { numeric: true })
}

function readDir(dir) {
  if (!fs.existsSync(dir)) return { docs: [], groups: [] }

  const entries = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith('.') && !entry.name.startsWith('_'))

  const docs = []
  const groups = []

  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      const group = readGroup(full)
      if (group) groups.push(group)
    } else if (entry.isFile() && /\.md$/i.test(entry.name)) {
      const doc = readMarkdown(full)
      if (!doc.draft) docs.push(doc)
    }
  }

  docs.sort(sortDocs)
  groups.sort(
    (a, b) => a.order - b.order || a.title.localeCompare(b.title, 'zh-CN', { numeric: true })
  )

  return { docs, groups }
}

function readGroup(dir) {
  const folderName = path.basename(dir)
  const { docs, groups } = readDir(dir)
  const indexDoc = docs.find((doc) => doc.isIndex && path.dirname(doc.file) === dir)
  const childDocs = docs.filter((doc) => !(doc.isIndex && path.dirname(doc.file) === dir))

  const items = []
  if (indexDoc) {
    items.push({ text: indexDoc.navTitle || '概览', link: indexDoc.link })
  }
  for (const doc of childDocs) {
    items.push({ text: doc.title, link: doc.link })
  }
  for (const group of groups) {
    if (group.items.length) {
      items.push({ text: group.title, collapsed: false, items: group.items })
    }
  }

  if (!items.length) return null

  return {
    title: indexDoc ? indexDoc.title : folderName,
    order: indexDoc ? indexDoc.order : 9999,
    items
  }
}

/** 扫描 docs/protocols/，返回目录树数据（调试/扩展用） */
export function scanProtocols() {
  return readDir(PROTOCOLS_DIR)
}

/**
 * 生成 VitePress 侧边栏：
 * - 根目录 index.md 作为「章节概览」
 * - 一级子目录自动成为协议分组
 * - 更深层目录继续递归嵌套
 */
export function buildProtocolsSidebar() {
  const { docs, groups } = scanProtocols()
  const rootIndex = docs.find(
    (doc) => doc.isIndex && path.dirname(doc.file) === PROTOCOLS_DIR
  )
  const rootDocs = docs.filter(
    (doc) => !(doc.isIndex && path.dirname(doc.file) === PROTOCOLS_DIR)
  )

  const items = []
  if (rootIndex) items.push({ text: '章节概览', link: rootIndex.link })
  for (const doc of rootDocs) items.push({ text: doc.title, link: doc.link })
  for (const group of groups) {
    items.push({ text: group.title, collapsed: false, items: group.items })
  }

  if (!items.length) return []
  return [{ text: '5G 基础协议', collapsed: false, items }]
}
