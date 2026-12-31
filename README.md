# 5G Study

5G 基础协议学习笔记，使用 [VitePress](https://vitepress.dev/) 构建，站点地址：<https://tanlians.github.io/5G_Study/>。

当前只保留「**5G 基础协议**」一个大章节，预置了 `NGAP`、`HTTP2`、`PFCP` 三个协议目录，具体内容按个人理解逐步补充。

## 核心约定：目录即内容

所有笔记都放在 `docs/protocols/` 目录下：

```text
docs/protocols/
├── index.md              # 「5G 基础协议」章节概览
├── NGAP/
│   └── index.md          # NGAP 协议概览（可替换/新增文件）
├── HTTP2/
│   └── index.md          # HTTP/2 协议概览
└── PFCP/
    └── index.md          # PFCP 协议概览
```

**新增或修改 Markdown 后，侧边栏、首页文档索引、章节索引都会自动更新，不需要修改任何配置或 JSON。**

规则：

- 在 `docs/protocols/` 下新建 `.md` 文件，会自动成为章节下的一个文档
- 新建一级子目录，会自动成为一个协议分组，例如 `docs/protocols/SBI/`
- 目录内的 `index.md` 自动作为该分组的「概览」页
- 支持继续嵌套子目录，自动生成多级目录
- 以 `.` 或 `_` 开头的文件和目录会被忽略
- 排序默认按标题/文件名；可以在 frontmatter 中加 `order`（数字越小越靠前）

### 推荐的文档写法

frontmatter 全部是可选的：

```markdown
---
title: NGAP 基础
description: 出现在文档索引里的一句话说明
order: 10
---

# NGAP 基础

正文……
```

- `title`：侧边栏和索引显示的标题；不写时取正文第一个 `#` 标题，再没有就用文件名
- `description`：文档索引里的摘要；不写时取正文第一段
- `order`：排序权重，数字越小越靠前
- `draft: true`：暂时不显示在侧边栏和索引中
- 分组概览页（目录下的 `index.md`）可以在 frontmatter 里用 `order` 控制该协议分组的顺序

模板见 `docs/_templates/note.md`。

## 新增文档示例

在 NGAP 目录下新增一篇笔记：

```bash
cd /home/land/work/5G_Study
# 直接新建文件即可，例如：
# docs/protocols/NGAP/ngap-basic.md
```

新增一个协议分组：

```bash
mkdir -p docs/protocols/SBI
# 在 docs/protocols/SBI/ 下放入任意 .md 文件即可
```

本地开发时，在 `docs/protocols/` 下新增或删除 Markdown/目录会自动重启开发服务器并刷新侧边栏；修改已有文件的内容则直接热更新（如果修改了已有文件的 `title`/`order`，刷新页面或重启 `npm run dev` 即可看到排序变化）。

## 本地开发

环境要求：Node.js 18+（推荐 20 LTS 或更高）与 npm。

```bash
cd docs
npm install
npm run dev       # 本地开发，默认 http://localhost:5173/5G_Study/
npm run build     # 生产构建，输出到 docs/.vitepress/dist
npm run preview   # 预览构建结果
```

> 站点配置了 `base: '/5G_Study/'`，本地访问时请带上 `/5G_Study/` 路径。

## 目录结构

| 路径 | 说明 |
| --- | --- |
| `docs/protocols/` | **所有协议笔记（唯一需要日常维护的内容目录）** |
| `docs/index.md` | 首页 Hero、特性卡片和自动文档索引 |
| `docs/.vitepress/protocols.mjs` | 扫描 `docs/protocols/` 并生成侧边栏的脚本 |
| `docs/.vitepress/config.mts` | VitePress 配置（自动引用扫描结果） |
| `docs/.vitepress/theme/protocols.data.ts` | 自动文档索引的数据加载器 |
| `docs/.vitepress/theme/components/ProtocolDocs.vue` | 文档索引组件 |
| `docs/.vitepress/theme/` | 主题样式（含 Mermaid 图表配色） |
| `docs/_templates/note.md` | 新文档 frontmatter 模板（不参与构建） |
| `docs/public/` | 站点静态资源（Logo、favicon、图片等） |
| `.github/workflows/deploy.yml` | GitHub Actions 自动构建并部署到 Pages |

## 部署

推送到 `main` 分支后，GitHub Actions 会自动执行 `npm ci`、`npm run build`，并将 `docs/.vitepress/dist` 部署到 GitHub Pages。

仓库 **Settings → Pages → Build and deployment → Source** 需要保持为 **GitHub Actions**（当前已启用）。

## 技术栈

- [VitePress 1.6](https://vitepress.dev/)：静态文档站点
- [Mermaid 11](https://mermaid.js.org/) + [vitepress-plugin-mermaid](https://github.com/emersonbottero/vitepress-plugin-mermaid)：在 Markdown 中直接写 ```` ```mermaid ```` 即可渲染时序图/流程图
- GitHub Pages + GitHub Actions：自动部署

## License

[Apache-2.0](./LICENSE)
