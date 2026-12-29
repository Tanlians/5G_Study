#!/usr/bin/env node
import { readFile, writeFile, access } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const docsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const contentPath = path.join(docsDir, '.vitepress', 'content.json')
const templatesDir = path.join(docsDir, '_templates')

function usage() {
  console.log(`用法：
  npm run new -- lesson --title "标题" --slug "my-slug" [--part 4] [--status outline] [--summary "一句话摘要"]
  npm run new -- guide  --title "标题" --slug "my-guide" [--status outline] [--summary "一句话摘要"]

说明：
  lesson 的 --part 可以是 1-4 或部分名称（基础入门 / 关键流程 / 协议详解 / 开发实战），默认第 4 部分；
  新条目会追加到所选部分的末尾，编号自动取当前最大编号 + 1。
  guide 会追加到实战指南列表末尾，文件名使用 --slug.md。
  --status 可选 outline（默认）或 complete。
  --slug 只能使用小写字母、数字和连字符。
`)
}

function parseArgs(argv) {
  const args = { kind: null, flags: {} }
  const rest = [...argv]
  if (rest[0] && !rest[0].startsWith('--')) args.kind = rest.shift()
  for (let i = 0; i < rest.length; i++) {
    const token = rest[i]
    if (!token.startsWith('--')) throw new Error(`无法识别的参数：${token}`)
    let key
    let value
    if (token.includes('=')) {
      const idx = token.indexOf('=')
      key = token.slice(2, idx)
      value = token.slice(idx + 1)
    } else {
      key = token.slice(2)
      value = rest[++i]
      if (value === undefined || value.startsWith('--')) throw new Error(`参数 --${key} 缺少值`)
    }
    args.flags[key] = value
  }
  return args
}

const toPosix = (p) => p.split(path.sep).join('/')
const pad = (n) => String(n).padStart(2, '0')

async function exists(file) {
  try {
    await access(file)
    return true
  } catch {
    return false
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  if (!args.kind || args.flags.help || args.flags.h) {
    usage()
    return
  }

  const kind = args.kind
  if (!['lesson', 'guide'].includes(kind)) {
    throw new Error(`未知类型：${kind}（应为 lesson 或 guide）`)
  }

  const { title, slug, summary, status = 'outline', part } = args.flags
  if (!title) throw new Error('缺少 --title')
  if (!slug) throw new Error('缺少 --slug')
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error('--slug 只能包含小写字母、数字和连字符')
  }
  if (!['outline', 'complete'].includes(status)) {
    throw new Error('--status 只能是 outline 或 complete')
  }

  const content = JSON.parse(await readFile(contentPath, 'utf8'))
  const allSlugs = new Set([
    ...content.lessons.flatMap((p) => p.items.map((i) => i.slug)),
    ...content.guides.map((i) => i.slug)
  ])
  if (allSlugs.has(slug)) throw new Error(`slug 已存在：${slug}`)

  let filePath
  let link
  let num

  if (kind === 'lesson') {
    const parts = content.lessons
    let targetPart
    if (part === undefined) {
      targetPart = parts[parts.length - 1]
    } else {
      const pIndex = Number(part)
      targetPart =
        Number.isInteger(pIndex) && pIndex >= 1 && pIndex <= parts.length
          ? parts[pIndex - 1]
          : parts.find((p) => p.stage === part || p.part === part || p.part.includes(part))
    }
    if (!targetPart) {
      throw new Error(
        `找不到部分：${part}（可用：${parts.map((p, i) => `${i + 1}=${p.stage}`).join('，')}）`
      )
    }
    const maxNum = Math.max(0, ...parts.flatMap((p) => p.items.map((i) => Number(i.num) || 0)))
    num = pad(maxNum + 1)
    const fileSlug = `${num}-${slug}`
    filePath = path.join(docsDir, 'lessons', `${fileSlug}.md`)
    link = `/lessons/${fileSlug}`
    targetPart.items.push({ slug: fileSlug, num, title, status, summary: summary || '内容整理中' })
    console.log(`将追加到「${targetPart.part}」末尾`)
  } else {
    const maxNum = Math.max(0, ...content.guides.map((i) => Number(i.num) || 0))
    num = pad(maxNum + 1)
    filePath = path.join(docsDir, 'guides', `${slug}.md`)
    link = `/guides/${slug}`
    content.guides.push({ slug, num, title, status, summary: summary || '内容整理中' })
  }

  if (await exists(filePath)) {
    throw new Error(`目标文件已存在：${toPosix(path.relative(process.cwd(), filePath))}`)
  }

  const heading =
    kind === 'lesson'
      ? `第 ${Number(num)} 课：${title}`
      : title.startsWith('实战')
        ? title
        : `实战：${title}`
  const templateName = kind === 'lesson' ? 'lesson.md' : 'guide.md'
  const template = await readFile(path.join(templatesDir, templateName), 'utf8')
  const subject = kind === 'lesson' ? '本章' : '本页'
  const statusBlock =
    status === 'outline'
      ? `::: info ${subject}为知识框架\n${subject}正文正在整理中。可以把下面的提纲作为写作起点，完成后把 \`docs/.vitepress/content.json\` 中对应条目的 \`status\` 改为 \`complete\`。\n:::`
      : '> 一句话概括：TODO：用一句话写清本页要解决的核心问题。'

  const body = template
    .replaceAll('{{heading}}', heading)
    .replaceAll('{{description}}', summary || `${title}：5G 核心网开发学习笔记`)
    .replaceAll('{{statusBlock}}', statusBlock)

  await writeFile(filePath, body, 'utf8')
  await writeFile(contentPath, JSON.stringify(content, null, 2) + '\n', 'utf8')

  console.log(`\n已创建 ${toPosix(path.relative(process.cwd(), filePath))}`)
  console.log(`已更新 ${toPosix(path.relative(process.cwd(), contentPath))}`)
  console.log(`页面地址：${link}`)
  console.log('\n下一步：')
  console.log('  1. 编辑新笔记，替换模板中的占位内容')
  console.log('  2. 运行 npm run dev 预览，或 npm run build 验证构建')
  console.log('  3. 内容写完后，把 content.json 中该条目的 status 改为 complete')
}

main().catch((err) => {
  console.error(`\n错误：${err.message}\n`)
  usage()
  process.exit(1)
})
