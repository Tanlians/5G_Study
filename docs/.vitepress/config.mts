import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'
import content from './content.json'

type ContentItem = {
  slug: string
  num: string
  title: string
  status: string
  summary: string
}

type LessonPart = {
  part: string
  stage: string
  items: ContentItem[]
}

const lessonParts = content.lessons as LessonPart[]
const guideItems = content.guides as ContentItem[]

// 侧边栏由 content.json 自动生成：新增笔记后只需在清单中加一条记录
const lessonSidebar = lessonParts.map((part) => ({
  text: part.part,
  collapsed: false,
  items: part.items.map((item) => ({
    text: `${item.num} · ${item.title}`,
    link: `/lessons/${item.slug}`
  }))
}))

const guideSidebar = [
  {
    text: '专题实战',
    collapsed: false,
    items: guideItems.map((item) => ({
      text: `${item.num} · ${item.title}`,
      link: `/guides/${item.slug}`
    }))
  }
]

const firstLesson = lessonParts[0].items[0]
const firstGuide = guideItems[0]

export default withMermaid(
  defineConfig({
    title: '5G Study',
    titleTemplate: ':title | 5G Study',
    description: '面向 5G 核心网开发的系统学习笔记：网元架构、信令流程、接口协议与工程实战',
    lang: 'zh-CN',
    base: '/5G_Study/',
    srcExclude: ['_templates/**'],
    lastUpdated: true,

    head: [
      ['link', { rel: 'icon', type: 'image/svg+xml', href: '/5G_Study/favicon.svg' }],
      ['meta', { name: 'theme-color', content: '#0891b2' }],
      ['meta', { property: 'og:type', content: 'website' }],
      ['meta', { property: 'og:title', content: '5G Study · 5G 核心网开发笔记' }],
      [
        'meta',
        {
          property: 'og:description',
          content: '从 3GPP 架构、信令流程到网元工程实战，系统梳理 5G 核心网开发知识。'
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

    themeConfig: {
      logo: '/logo.svg',
      siteTitle: '5G Study',

      nav: [
        { text: '首页', link: '/' },
        { text: '课程笔记', link: `/lessons/${firstLesson.slug}`, activeMatch: '^/lessons/' },
        { text: '实战指南', link: `/guides/${firstGuide.slug}`, activeMatch: '^/guides/' },
        {
          text: '参考资源',
          items: [
            { text: '3GPP 规范阅读指南', link: '/guides/3gpp-spec-reading' },
            { text: '3GPP 官方网站', link: 'https://www.3gpp.org/' },
            { text: '3GPP 规范归档', link: 'https://www.3gpp.org/ftp/Specs/archive/' }
          ]
        }
      ],

      sidebar: {
        '/lessons/': lessonSidebar,
        '/guides/': guideSidebar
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
        quote: '这个知识点还没整理好，先回到首页看看吧。',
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
