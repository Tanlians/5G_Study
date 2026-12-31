import { createContentLoader } from 'vitepress'
import { extractSummary, extractTitle, parseFrontmatter } from '../protocols.mjs'

export interface ProtocolDoc {
  title: string
  description: string
  link: string
  isIndex: boolean
  order: number
}

export interface ProtocolGroup {
  title: string
  link: string | null
  order: number
  docs: ProtocolDoc[]
}

function normalizeLink(url: string): string {
  const clean = url.split('#')[0].split('?')[0]
  if (clean.endsWith('/index.html')) return clean.slice(0, -'index.html'.length)
  if (clean.endsWith('/')) return clean
  return clean.endsWith('.html') ? clean : `${clean}.html`
}

export default createContentLoader('protocols/**/*.md', {
  includeSrc: true,
  transform(raw): ProtocolGroup[] {
    const docs = raw
      .filter((item) => item.frontmatter?.draft !== true)
      .map((item) => {
        const { body } = parseFrontmatter(item.src || '')
        const link = normalizeLink(item.url)
        const pathOnly = link.replace(/^\/+|\/+$/g, '')
        const parts = pathOnly.split('/').filter(Boolean)

        const isRootIndex = parts.length === 1 && parts[0] === 'protocols'
        const isGroupIndex = link.endsWith('/') && parts.length === 2
        const folder = link.endsWith('/') ? parts[1] || '' : parts.length >= 3 ? parts[1] : ''
        const fallbackTitle = parts[parts.length - 1] || '文档'

        const rawOrder = Number(item.frontmatter?.order)
        const title =
          typeof item.frontmatter?.title === 'string' && item.frontmatter.title.trim()
            ? item.frontmatter.title.trim()
            : extractTitle(body, fallbackTitle)
        const description =
          typeof item.frontmatter?.description === 'string' && item.frontmatter.description.trim()
            ? item.frontmatter.description.trim()
            : extractSummary(body, '')

        return {
          title,
          description,
          link,
          isIndex: isGroupIndex,
          isRootIndex,
          order: Number.isFinite(rawOrder) ? rawOrder : 9999,
          folder
        }
      })
      .filter((doc) => !doc.isRootIndex)

    const groupMeta = new Map<string, { title: string; link: string | null; order: number }>()
    const rootDocs = []

    for (const doc of docs) {
      if (!doc.folder) {
        rootDocs.push(doc)
        continue
      }
      if (!groupMeta.has(doc.folder)) {
        groupMeta.set(doc.folder, { title: doc.folder, link: null, order: 9999 })
      }
      if (doc.isIndex) {
        groupMeta.set(doc.folder, { title: doc.title, link: doc.link, order: doc.order })
      }
    }

    const groups: ProtocolGroup[] = []
    for (const [folder, meta] of groupMeta.entries()) {
      const members = docs
        .filter((doc) => doc.folder === folder)
        .sort((a, b) => {
          if (a.isIndex !== b.isIndex) return a.isIndex ? -1 : 1
          if (a.order !== b.order) return a.order - b.order
          return a.title.localeCompare(b.title, 'zh-CN', { numeric: true })
        })
        .map((doc) => ({
          title: doc.isIndex ? '概览' : doc.title,
          description: doc.description,
          link: doc.link,
          isIndex: doc.isIndex,
          order: doc.order
        }))

      if (members.length) {
        groups.push({ title: meta.title, link: meta.link, order: meta.order, docs: members })
      }
    }

    groups.sort(
      (a, b) => a.order - b.order || a.title.localeCompare(b.title, 'zh-CN', { numeric: true })
    )

    if (rootDocs.length) {
      const members = rootDocs
        .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'zh-CN', { numeric: true }))
        .map((doc) => ({
          title: doc.title,
          description: doc.description,
          link: doc.link,
          isIndex: false,
          order: doc.order
        }))
      groups.push({ title: '章节文档', link: null, order: 9998, docs: members })
    }

    return groups
  }
})
