---
title: 第 6 课：服务请求与寻呼
description: 理解 CM-IDLE 状态下的 UE 触发与网络触发服务请求流程，以及寻呼和用户面激活的配合。
---

# 第 6 课：服务请求与寻呼

::: info 本章为知识框架
本章正文正在整理中。下面列出核心问题、流程骨架和排障关注点。
:::

## 学习目标

- 区分 RM 状态与 CM 状态，理解 CM-IDLE 的含义
- 说清 UE 触发的 Service Request 与网络触发的 Service Request 的差异
- 理解下行数据到达 UPF 后，如何通过 N4 → SMF → AMF → 寻呼 → UE 响应，重新激活用户面
- 知道寻呼范围、寻呼标识和寻呼风暴的基本概念

## 两个状态：RM 与 CM

- **RM（Registration Management）**：UE 是否已注册到网络（RM-DEREGISTERED / RM-REGISTERED）
- **CM（Connection Management）**：UE 与 AMF 之间是否有信令连接（CM-IDLE / CM-CONNECTED）

一个 UE 可以处于 **RM-REGISTERED + CM-IDLE**：已经注册、网络知道它在哪个跟踪区列表内，但没有活跃的 N2 连接和用户面资源。这时如果 UE 要发数据，或网络有下行数据要发给 UE，就需要 Service Request 流程。

## 两种服务请求

| 类型 | 触发方 | 典型场景 |
| --- | --- | --- |
| **UE 触发的 Service Request** | UE | UE 在 CM-IDLE 下要发上行数据或信令，发起 Service Request |
| **网络触发的 Service Request** | 网络侧（UPF/AMF） | 下行数据到达 UPF、网络侧有信令要下发，需要寻呼并激活用户面 |

### UE 触发的主路径

```text
UE（CM-IDLE）发送 Service Request（NAS）
  → gNB 转给 AMF
  → AMF 校验安全上下文（必要时触发鉴权）
  → AMF 向 gNB 发 N2 Initial Context Setup Request
  → gNB 建立空口承载并返回响应
  → AMF 通知 SMF 更新会话（Nsmf_PDUSession_UpdateSMContext）
  → SMF 通过 N4 Session Modification 激活/更新 UPF 转发规则
  → 用户面恢复
```

### 网络触发的主路径

```text
下行数据到达 UPF
  → UPF 缓存报文并发送 Session Report Request（Downlink Data Report）
  → SMF 调用 Namf_Communication_N1N2MessageTransfer 通知 AMF
  → AMF 在 UE 所在跟踪区发起 NGAP Paging
  → UE 收到寻呼后发起 Service Request
  → 进入与 UE 触发类似的用户面激活流程
```

## 关键概念

| 概念 | 说明 |
| --- | --- |
| Paging | AMF 通过 NGAP Paging 通知 UE 所在区域内的 gNB 寻呼 UE |
| 5G-S-TMSI | 寻呼时常用临时标识，避免在空口暴露永久身份 |
| Paging DRX | UE 的寻呼监听周期，影响寻呼时延与终端功耗 |
| Downlink Data Report | PFCP Session Report 中的一种，通知 SMF 有下行数据待发送 |
| 用户面激活 | 由 SMF 通过 N4 修改 UPF 规则，恢复 N3 隧道的下行转发 |

## 开发关注点

- **寻呼定时器与重试**：AMF 的寻呼策略（单次/多次、范围大小）会影响接通率与信令开销
- **寻呼风暴**：大量 UE 同时被寻呼时，注意限流与优先级
- **DLDR 处理**：SMF 收到 Downlink Data Report 后要及时触发 N1N2MessageTransfer，并处理 UE 不可达场景
- **N4 状态同步**：UE 进入空闲后，UPF 的下行 FAR 应切换为 BUFFER 或按策略处理
- **失败原因**：UE 未响应寻呼、Service Request 被拒、安全上下文失效等

## 规范出处

- 3GPP TS 23.501：CM/RM 状态与可达性管理
- 3GPP TS 23.502：Service Request、Paging 相关流程
- 3GPP TS 24.501：Service Request 消息与 5GMM 过程
- 3GPP TS 38.413：NGAP Paging、Initial Context Setup
- 3GPP TS 29.244：Session Report 与 Downlink Data Report

## 思考题

1. UE 已经是 RM-REGISTERED，为什么还需要 Service Request？
2. 网络触发服务请求时，如果 UPF 不缓存下行报文会发生什么？
3. 寻呼范围过大或过小分别会带来什么问题？

上一课：[第 5 课：PDU 会话建立](/lessons/05-pdu-session) ｜ 下一课：[第 7 课：切换流程](/lessons/07-handover)
