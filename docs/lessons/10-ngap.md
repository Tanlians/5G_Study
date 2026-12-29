---
title: 第 10 课：NGAP 协议详解
description: 理解 N2 接口的 NGAP 协议：ASN.1 PER 编码、过程与消息、UE 标识对、Criticality 和透传容器。
---

# 第 10 课：NGAP 协议详解

::: info 本章为知识框架
本章正文正在整理中。下面先列出 NGAP 的过程分类、编码要点和高频排查点。
:::

## 学习目标

- 说出 NGAP 在 N2 上的承载方式（SCTP）和常见过程
- 理解 ASN.1 PER 编码、InitiatingMessage / SuccessfulOutcome / UnsuccessfulOutcome
- 掌握 AMF UE NGAP ID 与 RAN UE NGAP ID 的配对与生命周期
- 理解 NAS-PDU 与 N2 SM 信息容器的封装层次

## NGAP 的过程分类

| 类别 | 典型过程 | 作用 |
| --- | --- | --- |
| 接口管理 | NG Setup、AMF Configuration Update、Error Indication | N2 偶联建立与运行维护 |
| UE 上下文与 NAS | Initial UE Message、Downlink/Uplink NAS Transport、Initial Context Setup、UE Context Release | UE 接入、NAS 透传、上下文管理 |
| PDU 会话资源 | PDU Session Resource Setup / Modify / Release | 建立和调整 N3 用户面资源 |
| 寻呼 | Paging | 网络触达空闲态 UE |
| 移动性 | Handover Preparation、Handover Resource Allocation、Path Switch Request | 切换与用户面路径切换 |
| 复位 | NG Reset、AMF Reset | 异常恢复 |

## 编码与消息结构

- NGAP 使用 **ASN.1 PER** 编码，承载在 **SCTP** 上（典型端口 38412，Payload Protocol Identifier 60）
- 一个 NGAP 消息通常有 `InitiatingMessage`、`SuccessfulOutcome`、`UnsuccessfulOutcome` 三种结构之一
- 每个过程有 **Procedure Code**，消息中有 **Criticality**（`reject` / `ignore` / `notify`）
- **Criticality 不是可选项**：收到不认识的关键 IE 时，接收方按 Criticality 决定拒绝、忽略还是通知

## 两个 UE 标识

| 标识 | 分配方 | 作用域 | 说明 |
| --- | --- | --- | --- |
| AMF UE NGAP ID | AMF | N2 接口内唯一 | AMF 侧 UE 上下文标识 |
| RAN UE NGAP ID | gNB | N2 接口内唯一 | gNB 侧 UE 上下文标识 |

- 一对 ID 唯一确定一次 N2 上的 UE 关联
- Initial UE Message 由 gNB 带上 RAN UE NGAP ID；AMF 在响应或后续消息中分配 AMF UE NGAP ID
- UE 上下文释放后，这对 ID 才能被回收复用

## 两类透传容器

1. **NAS-PDU**：NGAP 把 NAS 消息当作字节串透传，AMF 取出后交给 NAS 编解码器
2. **N2 SM 信息**：例如 PDU Session Resource Setup Request Transfer，是定义在 38.413 中的透明容器，携带 QoS Flow 列表、CN Tunnel Info、UE IP 等；需要按对应的 ASN.1 类型进行二次解码

## 开发关注点

- **ASN.1 工具链**：使用规范 ASN.1 生成编解码代码，校验必填字段与扩展字段
- **UE ID 配对**：查找和创建上下文时键值设计要同时考虑 AMF UE NGAP ID 与 RAN UE NGAP ID
- **SCTP 管理**：偶联建立、多宿主、心跳、流数量、发送队列与拥塞
- **错误处理**：Error Indication、未知过程、Criticality 处理、资源不足导致部分 QoS Flow 失败
- **容器嵌套**：N2 SM 信息内部还可能包含 GTP-U TEID/UE IP 等字段，抓包时需要逐层展开

## 规范出处

- 3GPP TS 38.413：NGAP 过程、消息与 IE（ASN.1）
- 3GPP TS 23.502：N2 过程在端到端流程中的使用
- 3GPP TS 24.501：NAS-PDU 内容
- RFC 4960 / RFC 9260：SCTP

## 思考题

1. 为什么 NGAP 的 Initial UE Message 中必须携带 RAN UE NGAP ID，而 AMF UE NGAP ID 可以在后续分配？
2. 如果一个 NGAP 消息包含多个 PDU 会话的资源请求，部分成功部分失败，会如何反馈？
3. NGAP 的 Criticality 设计对版本升级和字段扩展有什么好处？

上一课：[第 9 课：NAS 协议详解](/lessons/09-nas) ｜ 下一课：[第 11 课：PFCP 与 N4 会话](/lessons/11-pfcp)
