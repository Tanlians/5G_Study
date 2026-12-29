---
title: 第 9 课：NAS 协议详解
description: 理解 5G NAS 的分层（5GMM / 5GSM）、消息封装结构、安全头与常见 IE，掌握 AMF/SMF 的 NAS 编解码要点。
---

# 第 9 课：NAS 协议详解

::: info 本章为知识框架
本章正文正在整理中。下面先给出 NAS 的分层、消息结构和编码要点，完整 IE 逐个解析会在后续补充。
:::

## 学习目标

- 区分 NAS 的两个子协议：5GMM 与 5GSM，知道它们分别由谁终结
- 看懂 NAS 消息的头部结构：协议鉴别符、安全头、消息类型与 IE
- 理解 NAS 安全保护对抓包和排障的影响
- 掌握 PTI、PDU Session ID、5G mobile identity 等关键 IE 的作用

## NAS 的两层结构

| 子协议 | 全称 | 终结位置 | 负责什么 | 典型消息 |
| --- | --- | --- | --- | --- |
| **5GMM** | 5G Mobility Management | AMF | 注册、鉴权、安全、移动性、连接与可达性 | Registration Request/Accept、Service Request、Authentication、Security Mode Command |
| **5GSM** | 5G Session Management | SMF | PDU 会话建立、修改、释放与 QoS 规则 | PDU Session Establishment Request/Accept、PDU Session Release |

NAS 逻辑上终结在 UE 与核心网之间（N1），但物理上要经过 RRC 和 N2 承载：

```text
UE 侧：NAS  ←→  RRC  ←→  gNB  ←→  NGAP/SCTP  ←→  AMF
                                  └─ NGAP 的 NAS-PDU IE 中透传 NAS
5GSM 消息：装在 5GMM 的 UL/DL NAS Transport 的 N1 SM container 中，由 AMF 转给 SMF
```

## NAS 消息头部速览

### 5GMM 消息

| 字段 | 长度 | 说明 |
| --- | --- | --- |
| Extended protocol discriminator | 1 字节 | 5GMM 为 `0x7E` |
| Security header type | 高 4 位 | 明文、完整性保护、加密等 |
| Spare half octet | 低 4 位 | 保留 |
| Message type | 1 字节 | 具体消息类型 |
| IEs | 变长 | 消息参数 |

### 5GSM 消息

| 字段 | 长度 | 说明 |
| --- | --- | --- |
| Extended protocol discriminator | 1 字节 | 5GSM 为 `0x2E` |
| PDU session identity | 1 字节 | 关联 PDU 会话 |
| Procedure transaction identity (PTI) | 1 字节 | 标识一次事务，用于请求/响应匹配 |
| Message type | 1 字节 | 如 PDU Session Establishment Request |
| IEs | 变长 | 消息参数 |

### 安全头类型

- 明文 NAS 消息（不保护）
- 完整性保护
- 完整性保护 + 加密
- 使用新 5G NAS 安全上下文做完整性保护
- 使用新 5G NAS 安全上下文做完整性保护 + 加密

> 安全模式完成后，5GMM 消息一般受完整性保护，可同时加密；5GSM 消息通过 N1 SM container 传输，也受 NAS 安全机制保护。未配置密钥时，抓包工具只能看到明文外层。

## 常见 IE 类型与编码

NAS 的 IE 编码形式包括：

- **TV**：Type + Value（固定长度）
- **TLV**：Type + Length + Value
- **TLV-E**：Type + Length（2 字节）+ Value
- **半字节 IE**：一个字节内携带两个小字段

常见 IE：5GS mobile identity（SUCI / 5G-GUTI / IMEI / IMEISV）、5GS registration type、NSSAI、PDU session status、5GSM capability、QoS rules、Session-AMBR、PDU address、5GSM cause、PTI、UL NAS Transport 的 DNN/S-NSSAI 等。

## 开发关注点

- **编解码器与字节序**：NAS 是二进制协议，忽略 spare 位或 IE 长度会直接导致解析错位
- **安全上下文与 KAMF**：加密/完整性校验依赖正确的算法和密钥；失败时返回特定原因并释放流程
- **消息重传与幂等**：PTI、PDU Session ID、sequence 等要支持重传去重
- **容器嵌套**：5GSM 消息在 N1 SM container 中，外层是 NGAP 的 NAS-PDU；不要混淆层级
- **未知 IE 处理**：按 Type/Length 跳过，避免因新版本 IE 导致解析失败
- **定时器**：注册类定时器（如 T3512）、退避定时器（如 T3502）以及 5GSM 事务定时器

## 规范出处

- 3GPP TS 24.501：5G NAS 协议、消息与 IE
- 3GPP TS 23.502：NAS 消息在端到端流程中的位置
- 3GPP TS 33.501：NAS 安全与密钥体系
- 3GPP TS 38.413：NGAP 对 NAS-PDU 的透明传输

## 思考题

1. 为什么 5GSM 消息不直接由 AMF 处理，而要转给 SMF？
2. PTI 和 PDU Session ID 分别解决什么问题？
3. 如果 NAS 安全模式完成后抓包看不到 Registration Accept 的内部 IE，可能是什么原因？如何在实验环境解决？

上一课：[第 8 课：去注册与连接释放](/lessons/08-deregistration-release) ｜ 下一课：[第 10 课：NGAP 协议详解](/lessons/10-ngap)
