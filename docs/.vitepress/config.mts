import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'
import { buildProtocolsSidebar, DOCS_DIR, PROTOCOLS_DIR } from './protocols.mjs'

const CONFIG_PATH = path.resolve(DOCS_DIR, '.vitepress', 'config.mts')

const protocolsSidebar = buildProtocolsSidebar()

/**
 * 开发模式下监听 docs/protocols/ 的增删：
 * 新增/删除 Markdown 或目录后自动重启 dev server，重新扫描并生成侧边栏。
 */
function protocolsWatchPlugin() {
  let timer: ReturnType<typeof setTimeout> | undefined

  return {
    name: 'protocols-auto-sidebar',
    apply: 'serve' as const,
    configureServer(server: any) {
      const scheduleRestart = (file: string) => {
        const resolved = path.resolve(file)
        const inProtocols =
          resolved === PROTOCOLS_DIR || resolved.startsWith(PROTOCOLS_DIR + path.sep)
        if (!inProtocols) return

        if (timer) clearTimeout(timer)
        timer = setTimeout(() => {
          timer = undefined
          // 更新配置文件 mtime，触发 VitePress 自己的配置重载与服务器重建，
          // 这样 config 会重新执行 buildProtocolsSidebar() 扫描新目录。
          const now = new Date()
          try {
            fs.utimesSync(CONFIG_PATH, now, now)
          } catch {
            server.restart?.()
          }
        }, 400)
      }

      server.watcher.on('add', scheduleRestart)
      server.watcher.on('unlink', scheduleRestart)
      server.watcher.on('unlinkDir', scheduleRestart)
    }
  }
}

export default withMermaid(
  defineConfig({
    title: '5G Study',
    titleTemplate: ':title | 5G Study',
    description: '5G 核心网基础协议学习笔记',
    lang: 'zh-CN',
    base: '/5G_Study/',
    srcExclude: ['_templates/**'],
    lastUpdated: true,

    head: [
      ['link', { rel: 'icon', type: 'image/svg+xml', href: '/5G_Study/favicon.svg' }],
      ['meta', { name: 'theme-color', content: '#0891b2' }],
      ['meta', { property: 'og:type', content: 'website' }],
      ['meta', { property: 'og:title', content: '5G Study · 5G 基础协议学习笔记' }],
      [
        'meta',
        {
          property: 'og:description',
          content: '5G 核心网基础协议学习笔记：NGAP、HTTP/2、PFCP 等。'
        }
      ]
    ],

    markdown: {
      lineNumbers: true
    },

    mermaid: {
      flowchart: { useMaxWidth: true, curve: 'basis' },
      sequence: {
        useMaxWidth: true,
        width: 140,
        height: 54,
        actorMargin: 26,
        boxMargin: 8,
        noteMargin: 8,
        messageMargin: 34,
        mirrorActors: true,
        wrap: true
      }
    },

    vite: {
      plugins: [protocolsWatchPlugin()]
    },

    themeConfig: {
      logo: '/logo.svg',
      siteTitle: '5G Study',

      nav: [
        { text: '首页', link: '/' },
        { text: '5G 基础协议', link: '/protocols/', activeMatch: '^/protocols/' },
        {
          text: '参考资源',
          items: [
            { text: '3GPP 官方网站', link: 'https://www.3gpp.org/' },
            { text: '3GPP 规范归档', link: 'https://www.3gpp.org/ftp/Specs/archive/' }
          ]
        }
      ],

      sidebar: {
        '/protocols/': protocolsSidebar
      },

      socialLinks: [{ icon: 'github', link: 'https://github.com/Tanlians/5G_Study' }],

      editLink: {
        pattern: 'https://github.com/Tanlians/5G_Study/edit/main/docs/:path',
        text: '在 GitHub 上编辑此页'
      },

      lastUpdated: {
        text: '最后更新于',
        formatOptions: {
          dateStyle: 'short',
          timeStyle: 'short'
        }
      },

      search: {
        provider: 'local',
        options: {
          translations: {
            button: {
              buttonText: '搜索文档',
              buttonAriaLabel: '搜索文档'
            },
            modal: {
              noResultsText: '无法找到相关结果',
              resetButtonTitle: '清除查询条件',
              resetButtonAriaLabel: '清除查询条件',
              footer: {
                selectText: '选择',
                navigateText: '切换',
                closeText: '关闭'
              }
            }
          }
        }
      },

      outline: {
        label: '本页目录',
        level: [2, 3]
      },

      docFooter: {
        prev: '上一篇',
        next: '下一篇'
      },

      notFound: {
        title: '页面不存在',
        quote: '这个文档还没整理好，先回到首页看看吧。',
        linkLabel: '返回首页',
        linkText: '返回首页'
      },

      footer: {
        message: 'Released under the Apache-2.0 License.',
        copyright: 'Copyright © 2026 5G Study'
      },

      darkModeSwitchLabel: '主题',
      sidebarMenuLabel: '菜单',
      returnToTopLabel: '回到顶部'
    }
  })
)
