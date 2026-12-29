---
title: 第 16 课：AMF 开发要点
description: 聚焦 AMF 研发：NAS/NGAP 处理、UE 上下文与状态机、AMF 重选、SBI 服务调用和常见并发/定时器问题。
---

# 第 16 课：AMF 开发要点

::: info 本章为知识框架
本章正文正在整理中。下面先梳理 AMF 的核心职责、上下文模型、N2/N11 交互和开发易错点。
:::

## 学习目标

- 列出 AMF 的核心职责与主要对外接口
- 设计 AMF UE 上下文的关键字段和索引方式
- 理解 RM/CM 状态机与 5GMM 状态机的关系
- 掌握 AMF 在 NGAP、NAS、SBI 三条链路上的典型处理逻辑

## AMF 的核心职责

| 职责 | 涉及接口/协议 |
| --- | --- |
| 注册、去注册、移动性更新、周期性注册 | N1 NAS、N2 NGAP |
| 鉴权触发与 NAS 安全 | N12/N13 SBI、N1 NAS |
| UE 可达性与寻呼 | N2 NGAP Paging、N1 Service Request |
| N1/N2 消息转发（含 SM 消息中继） | NAS、NGAP、N11 SBI |
| SMF 选择与 SM 上下文转发 | N11 SBI（Nsmf_PDUSession） |
| AMF 重选与上下文转移 | N14 SBI |
| 策略与切片选择 | N15 PCF、N22 NSSF |
| 切换与连接释放 | N2 NGAP |

## 上下文模型

一个 UE 在 AMF 上通常对应一个 UE 上下文，核心字段包括：

| 分类 | 字段 |
| --- | --- |
| 身份 | SUPI、5G-GUTI、PEI、SUCI 解析结果 |
| N2 标识 | AMF UE NGAP ID、RAN UE NGAP ID、SCTP 偶联 |
| 状态 | RM 状态、CM 状态、5GMM 状态、注册类型 |
| 安全 | KAMF、ngKSI、NAS 算法、安全能力 |
| 注册信息 | 注册区域（TAI list）、Allowed NSSAI、服务 PLMN |
| 会话关联 | PDU Session ID 列表、对应 SMF |
| 可达性 | 当前 TAI/小区、寻呼状态、周期性注册定时器 |
| 策略 | AM 策略关联信息 |

常见索引：`SUPI`、`5G-GUTI`、`AMF UE NGAP ID`、`RAN UE NGAP ID + SCTP 偶联`。注意不同索引指向同一上下文时的同步更新与回收。

## 状态机

- **RM 状态**：RM-DEREGISTERED ↔ RM-REGISTERED
- **CM 状态**：CM-IDLE ↔ CM-CONNECTED
- **5GMM 状态**：描述注册/服务请求过程中的中间状态（如注册进行中、服务请求进行中）

状态机设计要点：

- 事件驱动：收到 NAS 消息、NGAP 响应、定时器超时、SBI 回调，都作为事件输入
- 明确每个状态允许的事件，非法事件记录日志并拒绝
- 中间状态要有超时和回滚，避免上下文卡死

## 三条主要处理链路

### 1. NGAP / N2 链路

- 处理 `InitialUEMessage`：解析 NAS-PDU，选择 AMF（或处理重选），创建/查找 UE 上下文
- 处理上行 NAS、Initial Context Setup 响应、PDU Session Resource Setup 响应、Path Switch、UE Context Release
- 处理下行：Downlink NAS Transport、Initial Context Setup Request、Paging、UE Context Release Command、Handover Request 等
- 维护 SCTP 偶联与 UE 上下文的归属关系

### 2. NAS 链路

- 解析 5GMM 消息，驱动注册、服务请求、去注册等流程
- 检查安全头，校验完整性/解密；安全失败时按规范拒绝
- 识别 5GSM 容器（UL NAS Transport、N1 SM container），通过 N11 转给 SMF
- 处理重传、PTI 匹配和定时器

### 3. SBI / N11 链路

- 调用 SMF 的 `Nsmf_PDUSession` 服务：CreateSMContext、UpdateSMContext、ReleaseSMContext
- 向 SMF 传递 N1 SM 信息、N2 SM 信息、用户位置、接入类型等
- 消费 SMF 返回的 N1/N2 信息，再组织 N2 消息下发给 gNB
- 与 UDM（N8）、AUSF（N12）、PCF（N15）、NSSF（N22）、NRF 等交互

## 开发关注点

| 问题 | 说明 |
| --- | --- |
| 重传与幂等 | 同一 NAS 消息重传不能重复创建上下文或重复触发流程 |
| 定时器 | 注册、服务请求、寻呼等流程都要有超时与清理 |
| N2 ID 分配 | AMF UE NGAP ID 的唯一性、回收与释放顺序 |
| AMF 重选 | N14 上下文转移失败、重选循环、NSSAI 不兼容 |
| 并发 | 同一 UE 的定时器回调、SBI 回调、N2 消息可能并发到达 |
| 安全 | KAMF/ngKSI 生命周期、算法协商失败、密钥不匹配 |
| 寻呼 | 寻呼范围、重试策略、寻呼风暴下的限流 |
| 内存 | UE 上下文数量大时的内存占用与淘汰策略 |

## 规范出处

- 3GPP TS 23.501：AMF 职责与架构
- 3GPP TS 23.502：注册、服务请求、寻呼、切换、去注册等流程
- 3GPP TS 24.501：5GMM 消息与状态
- 3GPP TS 38.413：NGAP 过程
- 3GPP TS 29.518：Namf 服务
- 3GPP TS 33.501：安全

## 思考题

1. 同一个 UE 的 Initial UE Message 重传两次，AMF 应如何保证只创建一个 UE 上下文？
2. AMF 重选过程中，源 AMF 和目标 AMF 各自需要保存/清理哪些数据？
3. 如果 SBI 调用超时，但 SMF 实际上已经创建了 SM 上下文，AMF 应如何处理？

上一课：[第 15 课：网元工程架构](/lessons/15-ne-architecture) ｜ 下一课：[第 17 课：SMF 开发要点](/lessons/17-smf-dev)
