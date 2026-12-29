---
title: 第 13 课：HTTP/2 服务化接口
description: 理解 SBI 的 HTTP/2 + JSON 调用方式、NRF 服务发现、SCP 间接通信，以及 SBI 开发中的常见问题。
---

# 第 13 课：HTTP/2 服务化接口

::: info 本章为知识框架
本章正文正在整理中。下面先列出 SBI 的调用链路、HTTP/2 关键特性和开发排障要点。
:::

## 学习目标

- 理解一次 SBI 服务调用从 NF 发现到 HTTP/2 请求响应的完整链路
- 说出 SBI URI 的组成与 OpenAPI 定义的作用
- 区分直接通信、间接通信和委托发现
- 知道 HTTP/2 连接复用、流控、超时重试对网元性能的影响

## 一次 SBI 调用的典型链路

```text
Consumer NF
  → （可选）查询 NRF 发现 Producer NF
  → 选择目标 NF 实例（容量、优先级、位置、切片等）
  → 发起 HTTP/2 请求：POST /nsmf-pdusession/v1/sm-contexts
  → Producer NF 返回 HTTP 状态码 + JSON 响应体
  → 失败时解析 ProblemDetails 并按错误类型决定是否重试
```

采用间接通信时，请求先发给 **SCP**，由 SCP 负责路由或转发；采用委托发现时，Consumer 甚至不需要先查询 NRF。

## SBI URI 组成

典型结构可以理解为：

```text
{scheme}://{authority}/{apiRoot}/{apiName}/{apiVersion}/{resource}
```

例如（仅示意，实际以部署和规范为准）：

```text
https://smf.example.com/nsmf-pdusession/v1/sm-contexts
```

- `apiName` 对应服务，如 `nsmf-pdusession`、`namf-comm`、`nudm-sdm`
- `apiVersion` 如 `v1`、`v2`
- 请求方法（POST/GET/PUT/PATCH/DELETE）、请求体、响应码都以对应 TS 29.5xx 的 OpenAPI 为准

## HTTP/2 的关键特性

| 特性 | 对 SBI 的意义 |
| --- | --- |
| 多路复用 | 一个 TCP/TLS 连接上并发多个请求，减少连接开销 |
| 头部压缩（HPACK） | 降低重复 HTTP 头的传输开销 |
| 流控 | 生产者/消费者需要正确处理窗口与背压 |
| 连接复用 | 长连接需要处理超时、GOAWAY、断线重连 |
| TLS（h2） | 安全传输，可能涉及双向认证与证书校验 |

## 常见交互模式

- **Request / Response**：创建 SM 上下文、查询签约数据等
- **Subscribe / Notify**：订阅签约变更、状态变化，由生产者回调通知
- **间接通信**：通过 SCP 转发，可能带有目标 NF、路由绑定等 3GPP 自定义头

## 开发关注点

- **连接池与并发**：HTTP/2 连接复用、最大并发流、超时与重试策略
- **幂等与重试**：明确哪些请求可重试、重试次数与退避策略，避免重复创建会话
- **TLS 与证书**：证书校验、SNI、mTLS、证书轮换
- **错误模型**：HTTP 状态码（201/204/400/403/404/500/504 等）与 ProblemDetails
- **服务发现缓存**：NRF 查询结果缓存与刷新、生产者下线/故障时的切换
- **可观测性**：在跨多个 SBI 调用的链路中传递关联信息，便于日志追踪

## 规范出处

- 3GPP TS 29.500：SBI 技术实现
- 3GPP TS 29.501：服务定义原则与指南
- 3GPP TS 29.510：NRF 与 NF 发现
- 3GPP TS 29.502（Nsmf）、TS 29.503（Nudm）、TS 29.518（Namf）等服务规范
- 3GPP TS 33.501：SBA 安全

## 思考题

1. 直接通信和经过 SCP 的间接通信，在抓包和排障上有什么不同？
2. HTTP/2 多路复用下，一个流很慢会不会影响同一连接上的其他请求？如何避免？
3. 为什么 SBI 需要 OpenAPI 定义，而不是只靠文档描述 JSON？

上一课：[第 12 课：GTP-C / GTP-U 与隧道转发](/lessons/12-gtp) ｜ 下一课：[第 14 课：4G/5G 互操作](/lessons/14-interworking)
