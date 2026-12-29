---
title: 第 12 课：GTP-C / GTP-U 与隧道转发
description: 理解 GTP-U 的报文头、TEID、扩展头与 Echo 机制，以及 GTPv2-C 在 4G/5G 互操作中的角色。
---

# 第 12 课：GTP-C / GTP-U 与隧道转发

::: info 本章为知识框架
本章正文正在整理中。下面先梳理 GTP-U 的头部、TEID 与扩展头，以及 GTPv2-C 的使用场景。
:::

## 学习目标

- 区分 GTP-U 与 GTP-C（GTPv2-C）的职责和使用接口
- 看懂 GTP-U 基本头、TEID、Sequence Number 与扩展头
- 理解 PDU Session Container 中的 QFI 如何承载 5G QoS 信息
- 掌握 GTP-U Echo、End Marker 等辅助消息的用途

## GTP-U 与 GTP-C

| 协议 | 作用 | 典型接口/端口 | 说明 |
| --- | --- | --- | --- |
| **GTP-U** | 用户面隧道封装 | N3、N9、S1-U 等，UDP 2152 | 承载业务报文，TEID 标识隧道 |
| **GTPv2-C** | 控制面隧道管理 | N26、S11、S5/S8 等，UDP 2123 | 创建/修改/删除会话与承载，传递上下文 |

在 5G 中，**N4 使用 PFCP，而不是 GTP-C**；GTPv2-C 主要出现在 4G EPC 和 4G/5G 互操作场景（如 N26）。

## GTP-U 报文头

GTP-U 的基本头（G-PDU，消息类型 `0xFF`）：

```text
| Flags (1B) | Message Type (1B) | Length (2B) | TEID (4B) |
可选字段（当 S / E / PN 标志置位时，共 4 字节）：
| Sequence Number (2B) | N-PDU Number (1B) | Next Extension Header Type (1B) |
扩展头（按 Next Extension Header Type 链式解析）
```

- **Flags**：包含版本（GTPv1）、PT、E、S、PN 等标志
- **TEID**：32 位隧道端点标识，接收端分配；本地有意义
- **Length**：指示后续载荷长度，计算时需包含可选字段与扩展头
- **S 标志**：带 Sequence Number；**E 标志**：存在扩展头；**PN 标志**：带 N-PDU Number
- 常见消息类型：`0xFF` G-PDU、`0x01` Echo Request、`0x02` Echo Response、`0xFE` End Marker、`0x1A` Error Indication

## 5G 的 PDU Session Container 扩展头

在 5G N3/N9 上，GTP-U 通过 **PDU Session Container** 扩展头携带 5G 特有的信息：

- **QFI**（QoS Flow Identifier）：让 gNB 和 UPF 识别报文属于哪条 QoS Flow
- 上行/下行 PDU Session Information 字段：用于 QoS 流映射、反射 QoS、计费/统计等
- 当报文需要携带 QFI 时，GTP-U 头部会置扩展头标志，并按扩展头链解析

> 如果只解析了固定头而没解析扩展头，可能会丢失 QFI，导致 QoS 映射、限速和统计出现偏差。

## GTP-U 的辅助机制

| 机制 | 作用 |
| --- | --- |
| Echo Request / Response | 检测路径存活与对端可达性，类似心跳 |
| End Marker | 标记一条路径上用户面报文的结束，配合切换/路径更新减少乱序与丢包 |
| Error Indication | 通知对端某些 TEID 或路径出现错误 |
| TEID 查表 | 接收端按 TEID 找到对应会话上下文，再执行解封装或转发 |

## GTPv2-C 简述

GTPv2-C 使用类似但是不同的头部：包含 TEID 标志、Sequence Number 等，运行在 UDP 2123。它在 4G EPC 中用于会话/承载管理，在 4G/5G 互操作（如 N26 接口）中传递 UE 上下文与会话信息。

## 开发关注点

- **TEID 分配与方向**：接收端分配；UL 由 UPF 分配、DL 由 gNB 分配；更新规则时不要写错方向
- **扩展头解析**：按 Next Extension Header Type 逐个解析，注意长度、填充和结束标志
- **校验与卸载**：内外层 IP 校验和、网卡 checksum offload、隧道 MTU 与分片
- **DPDK 数据面**：TEID 哈希查表、批量收发、零拷贝、QFI/QoS 处理、计数
- **异常路径**：未知 TEID、Echo 处理、Error Indication、End Marker 顺序

## 规范出处

- 3GPP TS 29.281：GPRS Tunnelling Protocol User Plane (GTPv1-U)
- 3GPP TS 29.274：GTPv2-C
- 3GPP TS 23.501 / TS 23.502：N3/N9 与隧道管理
- 3GPP TS 29.244：N4 PFCP（不要与 GTP-C 混淆）

## 思考题

1. 在 N3 上，为什么不能只用 UE IP 找会话，而需要 TEID？
2. QFI 为什么放在 GTP-U 扩展头中？gNB 和 UPF 分别如何使用它？
3. 切换时 End Marker 解决什么问题？如果没有它可能发生什么？

上一课：[第 11 课：PFCP 与 N4 会话](/lessons/11-pfcp) ｜ 下一课：[第 13 课：HTTP/2 服务化接口](/lessons/13-sbi-http2)
