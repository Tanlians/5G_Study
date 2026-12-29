---
title: 第 17 课：SMF 开发要点
description: 聚焦 SMF 研发：SM 上下文、UPF 选择、N4 会话控制、策略与计费，以及会话生命周期中的一致性处理。
---

# 第 17 课：SMF 开发要点

::: info 本章为知识框架
本章正文正在整理中。下面先梳理 SMF 的职责、核心流程、上下文模型和常见问题。
:::

## 学习目标

- 列出 SMF 的核心职责和主要接口（N11、N4、N7、N10、N40 等）
- 理解 SM 上下文的生命周期和关键字段
- 掌握 SMF 选择 UPF、生成 PFCP 规则、处理 N4 事件的逻辑
- 知道会话建立/修改/释放中的一致性、重试与回滚要点

## SMF 的核心职责

| 职责 | 涉及接口/协议 |
| --- | --- |
| PDU 会话建立、修改、释放 | N11 SBI、N1 NAS（5GSM）、N4 PFCP |
| UE IP 地址分配与管理 | 地址池、N4 规则、N1 Accept |
| UPF 选择与控制 | NRF/本地配置、N4 PFCP |
| QoS 规则与转发规则生成 | N7 策略、N4 PDR/FAR/QER/URR |
| 策略控制 | N7（Npcf_SMPolicyControl） |
| 签约数据获取与 SMF 注册 | N10（Nudm_SDM / Nudm_UECM） |
| 计费 | CHF（Nchf） |
| 会话报告处理 | N4 Session Report（DLDR、Usage Report） |
| 漫游场景 | V-SMF / H-SMF 协作（可选） |

## SM 上下文

一个 PDU 会话在 SMF 上对应一个 SM 上下文，关键字段包括：

| 分类 | 字段 |
| --- | --- |
| 标识 | SUPI、PDU Session ID、SMF 分配的 SEID、SMF 实例 ID |
| 网络信息 | DNN、S-NSSAI、PDU session type、SSC mode |
| 状态 | 会话状态、请求类型、待处理事务 |
| 地址 | UE IP 地址、IPv6 前缀（如适用） |
| UPF 信息 | 选中的 UPF、UPF 的 SEID、N4 会话 ID、CN Tunnel Info |
| 接入信息 | 当前 gNB 的 AN Tunnel Info、用户位置 |
| 策略/QoS | PCC 规则、QoS Flow 列表、Session-AMBR、QFI 与 5QI |
| 计费 | 计费会话、配额/用量信息 |

常见索引：`SUPI + PDU Session ID`、`SMF SEID`（PFCP 会话）、`UPF SEID`。

## 核心流程

### 会话建立

1. 接收 AMF 的 `CreateSMContext` 请求，解析 DNN、S-NSSAI、N1 SM 容器
2. 查询 UDM 签约数据并登记 SMF；按需建立 PCF 策略关联
3. 选择 UPF，分配 UE IP
4. 生成 PDR/FAR/QER/URR，发起 N4 Session Establishment
5. 返回 N1 SM Accept 与 N2 SM 信息给 AMF
6. 收到 AN Tunnel Info 后，通过 N4 Session Modification 更新下行 FAR

### 会话修改

- 策略变化（PCF 更新）、QoS 变更、路径切换（切换/服务请求）、UE 位置变化等
- 更新 N4 规则，必要时向 UE 下发会话修改命令（NAS）

### 会话释放

- UE 请求释放、网络触发释放（签约变化、资源不足等）
- 删除 N4 会话、通知 AMF 释放 N2 资源、清理 UDM/PCF/计费关联

## 开发关注点

| 问题 | 说明 |
| --- | --- |
| 幂等 | 重复的 Create/Update/Release 请求不能重复创建或误删会话 |
| 失败回滚 | N4 建立后 N2 失败、策略失败、IP 分配失败时的资源清理 |
| SEID 管理 | SMF 与 UPF 各自 SEID 的映射、重连与重启后的恢复 |
| N4 超时/重传 | 请求超时后的重试、重复响应处理、Sequence Number 匹配 |
| UPF 选择 | 拓扑、位置、负载、切片、DNN、容灾；UPF 故障时的重选策略 |
| IP 地址池 | 分配、回收、冲突检测、租期与异常释放 |
| 会话报告 | DLDR 触发寻呼、Usage Report 计费、异常报告处理 |
| 并发 | 同一会话的策略更新、N4 响应、N2 响应可能交错到达 |

## 规范出处

- 3GPP TS 23.501：PDU 会话、QoS、SSC、ULCL/BP
- 3GPP TS 23.502：会话管理流程
- 3GPP TS 24.501：5GSM 消息
- 3GPP TS 29.244：PFCP
- 3GPP TS 29.502：Nsmf_PDUSession 服务
- 3GPP TS 29.512：会话策略控制
- 3GPP TS 29.503 / TS 29.510：UDM 与 NRF

## 思考题

1. SMF 返回 CreateSMContext 响应后，为什么还需要等待 AMF 的 UpdateSMContext？
2. 会话释放时，如果 UPF 返回 Session context not found，SMF 应如何处理？
3. 同一会话同时收到 PCF 策略更新和 gNB 的 AN Tunnel Info 更新，如何保证规则一致？

上一课：[第 16 课：AMF 开发要点](/lessons/16-amf-dev) ｜ 下一课：[第 18 课：UPF/NGGW 数据面与 DPDK](/lessons/18-upf-dpdk)
