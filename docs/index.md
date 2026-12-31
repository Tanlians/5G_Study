---
layout: home

hero:
  name: "5G Study"
  text: "5G 基础协议学习笔记"
  tagline: "把 Markdown 放进 docs/protocols/ 对应协议目录，导航与文档索引自动更新"
  image:
    src: /logo.svg
    alt: 5G Study
  actions:
    - theme: brand
      text: 进入「5G 基础协议」
      link: /protocols/
    - theme: alt
      text: GitHub 仓库
      link: https://github.com/Tanlians/5G_Study

features:
  - icon: 📁
    title: 目录即内容
    details: 在 docs/protocols/ 下新增目录或 Markdown 文件即可，侧边栏与文档索引会自动生成，无需修改配置。
  - icon: 🧩
    title: 按协议组织
    details: NGAP、HTTP/2、PFCP 等协议各自使用独立目录，后续可按自己的理解持续补充和拆分文档。
  - icon: 🚀
    title: 自动部署
    details: 推送到 main 分支后由 GitHub Actions 自动构建并发布到 GitHub Pages。
---

<div class="home-section">
  <p class="section-kicker">Documents</p>
  <h2>文档索引</h2>
  <p class="section-lead">下面列出 docs/protocols/ 目录中的全部文档；把 Markdown 文件放进对应协议目录后，这里会自动更新。</p>
  <ProtocolDocs />
</div>

::: tip 如何新增文档
在 `docs/protocols/` 下按协议建立目录（例如 `docs/protocols/NGAP/`），把 Markdown 文件放进去即可；可选在文件开头用 frontmatter 指定 `title`、`description`、`order`。新增目录会自动成为一个新的协议分组。
:::
