---
layout: home

hero:
  name: "5G Study"
  text: "5G 核心网开发笔记"
  tagline: "从 3GPP 架构、信令流程到网元工程实战，系统梳理 5G 核心网开发知识"
  image:
    src: /logo.svg
    alt: 5G Study
  actions:
    - theme: brand
      text: 开始学习
      link: /lessons/01-5gc-overview
    - theme: alt
      text: GitHub 仓库
      link: https://github.com/Tanlians/5G_Study

features:
  - icon: 🗺️
    title: 体系化课程
    details: 课程分为「基础入门 → 关键流程 → 协议详解 → 开发实战」四个阶段，按核心网研发的实际需要循序渐进。
  - icon: 🔁
    title: 信令流程拆解
    details: 用 Mermaid 时序图逐步拆解注册、PDU 会话建立等核心流程，配合关键消息、字段与参数说明。
  - icon: 🧩
    title: 协议字段速查
    details: 梳理 NAS、NGAP、PFCP、GTP、HTTP/2 SBI 的关键消息、IE 结构、端口与排障要点。
  - icon: 🛠️
    title: 开发实战视角
    details: 从状态机、上下文管理、隧道转发到负载均衡与性能压测，贴近 AMF / SMF / UPF 等网元的研发日常。
---

<div class="home-section">
  <p class="section-kicker">Learning Path</p>
  <h2>学习路线</h2>
  <p class="section-lead">建议先建立全景认知，再沿两条主线吃透信令流程，最后进入协议细节与网元开发实战。每个阶段都可以单独查阅。</p>
  <LearningPath />
</div>

<div class="home-section">
  <p class="section-kicker">Curriculum</p>
  <h2>课程概览</h2>
  <p class="section-lead">标记为「完整」的章节已经整理了正文、图表与自测题；标记为「大纲」的章节先给出学习目标和问题清单，内容会持续补充。</p>

<CurriculumTable />

</div>

::: tip 怎么使用这套笔记
1. 先读 **第 1–2 课**，建立「网元—接口—协议」的整体地图，遇到缩写先查第 2 课的标识表。
2. 沿 **注册** 和 **PDU 会话建立** 两条主线读第 4、5 课，对照时序图把每条消息的发送方、接收方和关键参数弄清楚。
3. 打开 Wireshark，按 [实战：注册与 PDU 会话抓包分析](./guides/signaling-pcap) 走一遍真实报文，再进入协议详解与开发实战部分。
:::

<div class="home-section">
  <p class="section-kicker">Quick Start</p>
  <h2>推荐阅读顺序</h2>
  <p class="section-lead">第一次接触 5G 核心网开发，可以按下面的路径推进；有明确任务时，也可以直接跳到对应章节。</p>

| 目标 | 推荐阅读 |
| --- | --- |
| 快速了解 5GC 全貌 | [01 · 5GC 全景与演进](./lessons/01-5gc-overview) → [02 · 网元与接口总览](./lessons/02-nf-interfaces) |
| 搞懂用户开机入网 | [04 · 注册流程](./lessons/04-registration) → [实战：抓包分析](./guides/signaling-pcap) |
| 搞懂上网会话建立 | [05 · PDU 会话建立](./lessons/05-pdu-session) → [11 · PFCP 与 N4 会话](./lessons/11-pfcp) |
| 开始写网元代码 | [15 · 网元工程架构](./lessons/15-ne-architecture) → [16 · AMF 开发要点](./lessons/16-amf-dev) / [17 · SMF 开发要点](./lessons/17-smf-dev) |
| 查规范原文 | [3GPP 规范阅读指南](./guides/3gpp-spec-reading) |

</div>

<div class="home-section">
  <p class="section-kicker">Specifications</p>
  <h2>核心规范速查</h2>
  <p class="section-lead">所有笔记都以 3GPP 公开规范为准；不同 Release 的实现细节可能不同，排查问题时请核对项目实际使用的版本。</p>
  <div class="spec-grid">
    <a class="spec-card" href="https://www.3gpp.org/DynaReport/23501.htm" target="_blank" rel="noreferrer">
      <strong>TS 23.501 · 系统架构</strong>
      <span>5GS 组成、网元职责、SBA、切片与漫游</span>
    </a>
    <a class="spec-card" href="https://www.3gpp.org/DynaReport/23502.htm" target="_blank" rel="noreferrer">
      <strong>TS 23.502 · 系统流程</strong>
      <span>注册、PDU 会话、切换、互操作等端到端流程</span>
    </a>
    <a class="spec-card" href="https://www.3gpp.org/DynaReport/24501.htm" target="_blank" rel="noreferrer">
      <strong>TS 24.501 · 5G NAS</strong>
      <span>5GMM / 5GSM 消息、IE 与状态机</span>
    </a>
    <a class="spec-card" href="https://www.3gpp.org/DynaReport/38413.htm" target="_blank" rel="noreferrer">
      <strong>TS 38.413 · NGAP</strong>
      <span>N2 接口流程、消息与 ASN.1 编码</span>
    </a>
    <a class="spec-card" href="https://www.3gpp.org/DynaReport/29244.htm" target="_blank" rel="noreferrer">
      <strong>TS 29.244 · PFCP</strong>
      <span>N4 会话管理、PDR/FAR/QER/URR 规则</span>
    </a>
    <a class="spec-card" href="https://www.3gpp.org/DynaReport/29281.htm" target="_blank" rel="noreferrer">
      <strong>TS 29.281 · GTP-U</strong>
      <span>N3/N9 用户面隧道与扩展头</span>
    </a>
  </div>
</div>

---

::: info 内容说明
本站是个人学习笔记，内容基于 3GPP Release 17/18 公开规范整理，不代表任何厂商实现。涉及的抓包字段、消息顺序和定时器以规范原文及项目实际版本为准。
:::
