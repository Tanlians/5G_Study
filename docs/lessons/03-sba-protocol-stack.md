---
title: 第 3 课：SBA 与 5G 协议栈
description: 服务化架构 SBA 的组成、HTTP/2 与 JSON 的关系，以及 5G 核心网协议栈全景。
---

# 第 3 课：SBA 与 5G 协议栈

::: info 本章为知识框架
本章的正文正在整理中。下面先给出学习目标、核心问题和规范出处，方便对照规范阅读；后续会补充完整的消息示例与时序图。
:::

## 学习目标

- 说清 SBA 中 NF、NF Service、Service Operation、NRF、SCP 的关系
- 区分直接通信、间接通信（SCP）与委托发现
- 理解 SBI 为什么选择 HTTP/2 + JSON，以及 TLS 在其中的位置
- 能画出 N1/N2/N3/N4/SBI 各接口的协议栈

## 核心问题

1. **NF 注册什么？** NF 启动后向 NRF 注册 NF Profile，包含 NF 类型、实例 ID、PLMN、支持的切片、服务列表、Endpoint（URI）、容量与优先级等。
2. **消费者怎么找到生产者？** 通过 NRF 的发现服务（按 NF 类型、切片、DNN、位置等条件查询），拿到候选 NF 列表后按容量/优先级选择。
3. **直接通信和间接通信有什么区别？**
   - 直接通信：消费者发现生产者后直接调用生产者的服务
   - 间接通信：请求先发给 SCP，由 SCP 根据目标信息转发，可承担路由、负载均衡、协议适配等职责
   - 委托发现：消费者不查询 NRF，而是把发现工作交给 SCP
4. **SBI 长什么样？** 通常是一个 RESTful 风格的 URI + HTTP 方法 + JSON 请求/响应体，定义在 TS 29.5xx 及配套 OpenAPI 中。
5. **HTTP/2 带来了什么？** 多路复用（一个连接上并发多个 stream）、头部压缩、流控和连接复用，适合网元间大量短请求。

## 关键概念速览

| 概念 | 说明 |
| --- | --- |
| NF Service | NF 暴露的一组服务，例如 `Nsmf_PDUSession` |
| Service Operation | 服务下的具体操作，例如 `CreateSMContext` |
| NF Profile | 注册到 NRF 的网元描述信息 |
| Request / Response | 最常见交互模式，如创建 SM 上下文 |
| Subscribe / Notify | 订阅-通知模式，如签约数据变更通知 |
| SCP | 服务通信代理，间接通信的中转节点 |
| ProblemDetails | SBI 错误响应的结构化格式，便于定位失败原因 |

## 5G 协议栈定位

| 接口 | 典型协议栈 |
| --- | --- |
| N1 | 5GMM/5GSM NAS（经 RRC、N2 透传） |
| N2 | NGAP / SCTP / IP |
| N3 / N9 | GTP-U / UDP / IP |
| N4 | PFCP / UDP / IP |
| SBI | HTTP/2 / TLS / TCP / IP，负载为 JSON |

## 开发关注点

- HTTP/2 客户端/服务端实现：连接复用、并发流上限、流控窗口、超时与重试
- TLS 配置：证书校验、SNI、mTLS、安全算法
- 3GPP 自定义 HTTP 头：目标 NF、路由绑定、关联信息等
- 错误处理：HTTP 状态码、ProblemDetails、可重试错误与不可重试错误
- 服务发现缓存：TTL、订阅 NRF 变更通知、失效处理

## 规范出处

- 3GPP TS 23.501：SBA 与网元架构
- 3GPP TS 29.500：SBI 技术实现
- 3GPP TS 29.501：服务定义原则与指南
- 3GPP TS 29.510：NRF 与 NF 发现服务
- 3GPP TS 33.501：SBA 安全与 TLS

## 思考题

1. 如果 NRF 暂时不可用，消费者还能调用已经知道的 NF 吗？这会影响可靠性设计吗？
2. 间接通信经过 SCP 时，抓包应该抓哪些位置才能同时看到请求和转发？
3. 为什么 SBI 不只是「HTTP + JSON」这么简单？还有哪些 3GPP 特定的约束？

上一课：[第 2 课：5GC 网元与接口总览](/lessons/02-nf-interfaces) ｜ 下一课：[第 4 课：注册流程](/lessons/04-registration)
