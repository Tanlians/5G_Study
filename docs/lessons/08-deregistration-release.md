---
title: 第 8 课：去注册与连接释放
description: 区分去注册、AN 释放与 PDU 会话释放，理解不同场景下哪些状态和资源需要清理。
---

# 第 8 课：去注册与连接释放

::: info 本章为知识框架
本章正文正在整理中。先梳理三个最容易混淆的概念：去注册、AN 释放、PDU 会话释放。
:::

## 学习目标

- 区分去注册（Deregistration）、AN 释放（AN Release）与 PDU 会话释放
- 理解 UE 主动去注册和网络主动去注册的主要步骤
- 知道 AN 释放后哪些资源被释放、哪些状态被保留
- 列出资源清理时容易遗漏的 N4 会话、UDM 注册和 N2 上下文

## 三个概念的区别

| 概念 | 影响范围 | RM 状态 | PDU 会话 |
| --- | --- | --- | --- |
| **去注册** | UE 与网络解除注册关系 | 变为 RM-DEREGISTERED | 全部释放 |
| **AN 释放** | 释放 UE 与 RAN/AMF 之间的连接与 N3 资源 | 保持 RM-REGISTERED | 会话保留，进入空闲态管理 |
| **PDU 会话释放** | 释放某个 PDU 会话 | 保持 RM-REGISTERED | 仅该会话被释放 |

## 去注册流程骨架

### UE 主动去注册

```text
UE 发送 Deregistration Request（NAS，5GMM）
  → gNB 通过 N2 转给 AMF
  → AMF 释放该 UE 的 SM 上下文：通知 SMF 释放会话
  → SMF 删除 N4 会话、释放 UPF 资源
  → AMF 向 UDM 注销（Nudm_UECM_Deregistration）
  → AMF 释放 N2 上下文，向 UE 返回 Deregistration Accept
```

### 网络主动去注册

网络侧（AMF/UDM，例如签约取消、运维操作）触发去注册：AMF 向 UE 发送 Deregistration Request，UE 回复 Accept，随后按同样顺序清理 SM 上下文、N4 会话、N2 上下文和 UDM 注册。

## AN 释放流程骨架

以 UE 从 CM-CONNECTED 回到 CM-IDLE 为例：

1. 触发 AN 释放（用户面不活动、gNB 决定释放、AMF 触发等）
2. gNB 向 AMF 发送 NGAP `UE Context Release Request`
3. AMF 通知 SMF（`Nsmf_PDUSession_UpdateSMContext`，携带释放原因/用户位置等）
4. SMF 通过 N4 Session Modification 更新 UPF：例如下行改为 BUFFER，并准备 Downlink Data Report
5. AMF 向 gNB 发送 `UE Context Release Command`，gNB 释放空口和 N2 资源并回复 Complete
6. AMF 将 CM 状态置为 CM-IDLE，保留 UE 注册状态和 PDU 会话

## 开发关注点

- **资源清理完整性**：N2 上下文、N4 会话、SM 上下文、UDM 注册、PCF 策略关联、计费会话，一个都不能漏
- **幂等性**：重复的去注册/释放请求要能安全处理
- **失败处理**：SMF 不可达时如何重试、记录并最终清理；避免残留僵尸会话
- **UE 可达性状态**：AN 释放后 AMF 需要保存 UE 的位置/可达性信息，供寻呼使用
- **原因码传递**：释放原因（如 UE 去注册、不活动、切换）影响后续流程

## 规范出处

- 3GPP TS 23.502：UE/Network initiated Deregistration、AN Release、PDU Session Release
- 3GPP TS 24.501：Deregistration 消息与 5GMM 状态
- 3GPP TS 38.413：UE Context Release
- 3GPP TS 29.244：Session Modification / Deletion 与 BAR

## 思考题

1. AN 释放后，UE 的 PDU 会话和 IP 地址还在吗？再次有下行数据时走什么流程？
2. 去注册时如果 SMF 没有响应，AMF 应该如何处理？
3. 为什么说「AN 释放」不等于「PDU 会话释放」？

上一课：[第 7 课：切换流程](/lessons/07-handover) ｜ 下一课：[第 9 课：NAS 协议详解](/lessons/09-nas)
