---
title: 第 7 课：切换流程
description: 梳理 Xn 切换、N2 切换与跨 AMF 切换的核心步骤，重点理解用户面隧道如何从源 gNB 切换到目标 gNB。
---

# 第 7 课：切换流程

::: info 本章为知识框架
本章正文正在整理中。下面先给出切换类型、Xn 切换骨架以及用户面路径切换的关注点。
:::

## 学习目标

- 区分基于 Xn 的切换与基于 N2 的切换，知道何时需要走 N2
- 梳理 Xn 切换中 Path Switch 如何触发 SMF 更新 N4 下行 FAR
- 理解跨 AMF 切换时 N14 接口和 UE 上下文转移的作用
- 知道切换过程中源 gNB、目标 gNB、AMF、SMF、UPF 各自的职责

## 切换类型

| 类型 | 触发/特点 | 核心接口 |
| --- | --- | --- |
| 同 gNB 内切换 | 同一基站内小区变更，核心网通常无感知 | 空口 |
| **Xn 切换** | 源 gNB 与目标 gNB 之间有 Xn 连接，直接协商资源 | Xn、N2、N11、N4 |
| **N2 切换** | 无 Xn 或 Xn 不可用，需要 AMF 参与资源准备 | N2、N11、N4 |
| **跨 AMF 切换** | 源/目标 gNB 连接不同 AMF | N14、N11、N4 等 |

## Xn 切换主路径

```text
源 gNB 决定切换 → 通过 Xn 向目标 gNB 发 Handover Request
目标 gNB 分配资源并返回 Handover Request Acknowledge
源 gNB 向 UE 下发 Handover Command
UE 接入目标 gNB 并完成随机接入
目标 gNB 向 AMF 发送 NGAP Path Switch Request
AMF 调用 Nsmf_PDUSession_UpdateSMContext 把新的 AN Tunnel Info 交给 SMF
SMF 通过 N4 Session Modification 更新 UPF 的下行 FAR（指向目标 gNB 的 TEID/IP）
SMF 返回响应 → AMF 回复 Path Switch Request Acknowledge
目标 gNB 通知源 gNB 释放 UE 上下文
```

### 核心点：切换不只是空口切换

对核心网开发来说，切换最关键的动作是**把下行用户面路径从源 gNB 切换到目标 gNB**：

- 目标 gNB 分配新的下行 TEID（AN Tunnel Info）
- AMF 通过 N11 把这个信息传给 SMF
- SMF 通过 N4 修改 UPF 的下行 FAR
- 源 gNB 侧旧路径上的缓存/在途报文通过 End Marker 等机制处理，减少丢包和乱序

## N2 切换与跨 AMF 切换

- **N2 切换**：源 gNB 发 `Handover Required` 给 AMF；AMF 向目标 gNB 发 `Handover Request`；目标 gNB 响应后，AMF 通过源 gNB 下发 `Handover Command`；UE 接入目标后，目标 gNB 发 `Handover Notify`，随后执行路径切换。
- **跨 AMF 切换**：源 AMF 通过 N14（`Namf_Communication_CreateUEContext` 等）把 UE 上下文转给目标 AMF；目标 AMF 联系 SMF（可能需要 SMF 重选），后续同样通过 N4 更新用户面。

## 开发关注点

- **切换失败与回退**：目标资源准备失败、UE 接入失败、路径切换超时
- **N3 隧道与 TEID 更新**：目标 gNB 的 AN Tunnel Info 是否正确写入 UPF 下行 FAR
- **QoS Flow 映射**：哪些 QoS Flow 被接受、哪些被拒绝，失败后如何回退
- **AMF SMF 重选**：跨 AMF/SMF 场景下的上下文一致性与清理
- **End Marker 与乱序**：切换期间数据包按序交付的处理
- **Xn 不可用**：需要正确回退到 N2 切换

## 规范出处

- 3GPP TS 23.502：Handover procedures
- 3GPP TS 23.501：移动性管理与 QoS 连续性
- 3GPP TS 38.413：NGAP Handover、Path Switch、UE Context Release
- 3GPP TS 29.244：N4 Session Modification
- 3GPP TS 29.281：GTP-U End Marker

## 思考题

1. 为什么 Xn 切换中目标 gNB 不直接修改 UPF 的规则，而要经过 AMF → SMF → N4？
2. 切换完成后，如果 SMF 没有更新下行 FAR，会出现什么现象？
3. 跨 AMF 切换可能遇到哪些状态不一致问题？

上一课：[第 6 课：服务请求与寻呼](/lessons/06-service-request-paging) ｜ 下一课：[第 8 课：去注册与连接释放](/lessons/08-deregistration-release)
