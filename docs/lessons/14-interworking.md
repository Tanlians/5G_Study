---
title: 第 14 课：4G/5G 互操作
description: 理解 N26 接口、EPS Fallback、单注册/双注册与融合网元，掌握 4G/5G 互操作中的上下文与 QoS 映射。
---

# 第 14 课：4G/5G 互操作

::: info 本章为知识框架
本章正文正在整理中。先梳理 4G/5G 互操作的几种主要方式，以及开发时最关注的 N26 与融合网元。
:::

## 学习目标

- 区分 4G/5G 互操作的几种形态：N26 切换、EPS Fallback、RAT Fallback、双注册/单注册
- 理解 N26 接口的作用和涉及的网元（AMF、MME、SMF+PGW-C、UPF+PGW-U）
- 知道 PDU 会话与 PDN 连接、QoS Flow 与 EPS Bearer 的映射关系
- 列出互操作开发中最容易出问题的点：上下文映射、IP 连续性、QoS 映射

## 主要互操作方式

| 方式 | 典型场景 | 核心机制 |
| --- | --- | --- |
| **基于 N26 的切换** | UE 在 5G 覆盖边缘移动到 4G，需要保持业务连续 | AMF ↔ MME 通过 N26 传递上下文；SMF+PGW-C/UPF+PGW-U 保持锚点 |
| **EPS Fallback** | 5G 暂不支持语音（VoNR），语音呼叫回落到 4G | 在 5G 发起语音时，网络把 UE 迁移到 4G/EPS 建立语音承载 |
| **RAT Fallback** | 覆盖或能力原因回落到 4G | 类似回退流程，具体触发原因不同 |
| **单注册 / 双注册** | 4G/5G 互操作模式 | 单注册：UE 同一时刻只注册在一个核心网；双注册：分别在 EPC 和 5GC 注册 |

## N26 接口

- 位于 **AMF 与 4G MME** 之间，使用 **GTPv2-C**（UDP 2123）
- 作用：在 4G/5G 之间传递 UE 上下文、移动性管理信息和会话信息，支持切换和空闲态移动性
- 使用 N26 时，通常需要融合网元：SMF+PGW-C、UPF+PGW-U，使会话锚点保持同一物理/逻辑实体

## 映射关系

| 5GS 概念 | EPS 概念 | 说明 |
| --- | --- | --- |
| PDU Session | PDN Connection | 会话级映射，注意 IP 地址保持 |
| QoS Flow（QFI） | EPS Bearer（EBI） | QoS 映射，5QI 与 QCI 映射需按规范/配置 |
| AMF | MME | 移动性管理上下文映射 |
| SMF+PGW-C | PGW-C | 会话管理融合 |
| UPF+PGW-U | PGW-U | 用户面融合 |
| 5G-GUTI | 4G GUTI | 临时标识映射，减少空口身份暴露 |

## 开发关注点

- **上下文映射**：5G UE 上下文与 4G 上下文之间的字段转换（GUTI、TAI/ECGI、安全上下文、会话列表）
- **会话连续性**：IP 地址是否保持、会话锚点是否变化、QoS 参数如何映射
- **N26 信令**：GTPv2-C 消息与 IE 的编解码、隧道标识与序列号
- **回退流程**：EPS Fallback 的触发条件、失败处理和用户感知时延
- **融合网元状态**：SMF+PGW-C、UPF+PGW-U 两套协议栈共享会话上下文时的一致性
- **边界条件**：漫游、切片、紧急业务、VoNR 不可用场景

## 规范出处

- 3GPP TS 23.501：Interworking with EPS
- 3GPP TS 23.502：4G/5G 互操作流程
- 3GPP TS 23.401：EPS 架构与流程
- 3GPP TS 29.274：GTPv2-C
- 3GPP TS 24.501：与 EPC 互操作相关的 NAS 流程

## 思考题

1. 没有 N26 接口时，4G 和 5G 之间切换会发生什么？
2. 为什么 N26 场景通常需要 SMF+PGW-C、UPF+PGW-U 融合网元？
3. EPS Fallback 和基于 N26 的切换在目标上有什么不同？

上一课：[第 13 课：HTTP/2 服务化接口](/lessons/13-sbi-http2) ｜ 下一课：[第 15 课：网元工程架构](/lessons/15-ne-architecture)
