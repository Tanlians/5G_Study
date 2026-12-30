# 5G Study

5G 核心网开发学习笔记，使用 [VitePress](https://vitepress.dev/) 构建，参考 [DPDK Hands-on](https://haolipeng.github.io/dpdk-hands-on/) 的课程式组织方式。

- 在线站点：<https://tanlians.github.io/5G_Study/>
- 内容主线：5GC 架构、关键信令流程、接口协议（NAS / NGAP / PFCP / GTP / HTTP/2 SBI）与网元开发实战
- 首批完整内容：5GC 全景、网元与接口、注册流程、PDU 会话建立、PFCP 与 N4 会话，以及抓包实战和 3GPP 规范阅读指南

> 本站为个人学习笔记，内容基于 3GPP 公开规范整理，不代表任何厂商实现；具体实现以项目使用的规范版本和产品文档为准。

## 目录结构

| 路径 | 说明 |
| --- | --- |
| `docs/.vitepress/content.json` | **内容清单（单一数据源）**：课程分组、标题、状态、摘要、学习路线描述 |
| `docs/lessons/` | 课程笔记 Markdown |
| `docs/guides/` | 专题实战指南 Markdown |
| `docs/_templates/` | 新笔记模板（不参与构建） |
| `docs/scripts/new-note.mjs` | 新建笔记脚本 |
| `docs/public/` | 站点静态资源（Logo、favicon 等） |
| `docs/.vitepress/config.mts` | VitePress 配置；侧边栏由 `content.json` 自动生成 |
| `docs/.vitepress/theme/` | 自定义主题、样式与首页组件 |
| `.github/workflows/deploy.yml` | 推送到 `main` 后自动构建并部署到 GitHub Pages |

## 本地开发

环境要求：Node.js 18+（推荐 20 LTS）与 npm。

```bash
cd docs
npm install
npm run dev       # 本地开发，默认 http://localhost:5173/5G_Study/
npm run build     # 生产构建，输出到 docs/.vitepress/dist
npm run preview   # 预览构建结果
```

> 站点配置了 `base: '/5G_Study/'`，本地访问时请带上 `/5G_Study/` 路径。

## 如何新增一篇笔记

### 方式一：使用脚手架（推荐）

```bash
cd docs

# 新增课程：追加到指定部分末尾，编号自动取当前最大编号 + 1
npm run new -- lesson \
  --title "VoNR 呼叫流程" \
  --slug "vonr-call-flow" \
  --part 2 \
  --status outline \
  --summary "从 SIP 呼叫到语音承载建立"

# 新增实战指南
npm run new -- guide \
  --title "VoNR 抓包分析" \
  --slug "vonr-pcap" \
  --status outline \
  --summary "VoNR 呼叫建立过程的抓包与字段解读"
```

参数说明：

- `--part`：课程所属部分，可填 `1`–`4` 或部分名称（`基础入门` / `关键流程` / `协议详解` / `开发实战`），默认第 4 部分
- `--status`：`outline`（默认，知识框架）或 `complete`（完整内容）
- `--slug`：英文短横线命名，用于文件名与 URL，例如 `vonr-call-flow`
- `--summary`：显示在首页课程概览表中的一句话摘要
- 模板位于 `docs/_templates/lesson.md` 和 `docs/_templates/guide.md`，可以按自己的写作习惯调整

脚本会自动完成三件事：

1. 在 `docs/lessons/` 或 `docs/guides/` 下创建 Markdown 文件
2. 把条目写入 `docs/.vitepress/content.json`
3. 侧边栏、首页「学习路线」、首页「课程概览」表自动更新，无需改配置

### 方式二：手动添加

1. 复制 `docs/_templates/lesson.md` 或 `guide.md` 到 `docs/lessons/` 或 `docs/guides/` 并填写内容
2. 在 `docs/.vitepress/content.json` 的对应 `items` 数组中加入一条记录：

```json
{
  "slug": "21-vonr-call-flow",
  "num": "21",
  "title": "VoNR 呼叫流程",
  "status": "complete",
  "summary": "从 SIP 呼叫到语音承载建立"
}
```

3. 若新增/调整了课程分组，在 `lessons` 数组中同步维护 `part`、`stage`、`pathTitle`、`pathDescription` 字段
4. 运行 `npm run dev` 或 `npm run build` 验证

### 写作约定

- 完整笔记建议包含：学习目标、前置知识、核心概念、Mermaid 时序/流程图、关键消息与字段表、开发视角、常见误区、自测题、3GPP 规范出处
- 框架页开头使用 `::: info 本章为知识框架`，内容完成后把 `content.json` 中的 `status` 改为 `complete`
- 图片放在 `docs/public/` 下；图表直接使用 Markdown 的 ```` ```mermaid ```` 代码块
- 内部链接使用 `/lessons/...`、`/guides/...` 路径，构建时会检查死链
- 每节课末尾的「上一课/下一课」可写可不写，VitePress 会根据侧边栏自动生成页脚翻页

## 部署

仓库已配置 GitHub Actions：推送到 `main` 分支后自动执行 `npm ci`、`npm run build`，并将 `docs/.vitepress/dist` 部署到 GitHub Pages。

首次部署前，需要先在仓库的 **Settings → Pages → Build and deployment** 中将 Source 设为 **GitHub Actions**。工作流中的 `actions/configure-pages` 使用内置 `GITHUB_TOKEN`，不会自动开启 Pages。

## 技术栈

- [VitePress 1.6](https://vitepress.dev/)：静态文档站点
- [Mermaid 11](https://mermaid.js.org/) + [vitepress-plugin-mermaid](https://github.com/emersonbottero/vitepress-plugin-mermaid)：时序图与流程图
- GitHub Pages + GitHub Actions：自动部署

## License

[Apache-2.0](./LICENSE)
