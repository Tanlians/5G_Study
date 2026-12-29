---
title: 第 1 课：5GC 全景与演进
description: 理解 5G 系统的组成、从 4G EPC 到 5GC 的演进，以及 SBA、CUPS、网络切片等核心设计理念。
---

# 第 1 课：5GC 全景与演进

> **一句话概括**：5GC（5G Core Network）是 5G 系统的核心网，它把传统网元拆分为职责单一的 NF（Network Function），通过服务化接口协作，并将控制面与用户面彻底分离。

## 学习目标

- 说清 5GS（5G System）由哪些部分组成，以及 SA 与 NSA 的区别
- 掌握 4G EPC 到 5GC 的网元映射关系
- 理解 SBA、CUPS、网络切片、云原生等设计理念
- 建立「控制面 / 用户面」分工的直觉，知道开发和排障时该看哪里

## 一、5GS 由什么组成

5G 系统（5GS）通常由四部分组成：

| 组成 | 作用 | 典型形态 |
| --- | --- | --- |
| **UE** | 用户设备 | 手机、CPE、工业终端、物联网模组 |
| **NG-RAN** | 5G 无线接入网 | gNB、ng-eNB（连接 5GC 的 4G 基站） |
| **5GC** | 5G 核心网 | AMF、SMF、UPF、UDM、NRF 等网元 |
| **DN** | 数据网络 | 互联网、企业内网、行业专网 |

**SA 与 NSA** 是理解 5GC 时绕不开的概念：

- **SA（Standalone，独立组网）**：无线侧使用 5G NR，核心网使用 5GC，是 5G 的完整形态。
- **NSA（Non-Standalone，非独立组网）**：常见形式是 EN-DC，终端同时连接 4G 和 5G 基站，控制面锚定在 4G EPC 上，**并不使用 5GC**。

学习 5GC 的网元架构、信令流程和接口协议，讨论的都是 **SA 组网**。

## 二、从 EPC 到 5GC：为什么要变

4G EPC 是一套成功的架构，但面对 5G 的三大业务场景（eMBB、URLLC、mMTC）时，暴露出几个结构性限制：

- 网元职责耦合严重，MME 同时承担接入控制、移动性管理和会话管理
- 控制面与用户面未彻底分离，用户面难以独立弹性扩缩容
- 接口以点对点参考点为主，新增网元或能力时需要修改接口
- 一张物理网络难以同时满足低时延、大带宽、海量连接和行业隔离的需求

5GC 的答案可以概括为四件事：**服务化、控制转发分离、云原生、切片化**。

### 4G EPC 与 5GC 网元对照

| 4G EPC | 5GC | 关键变化 |
| --- | --- | --- |
| MME | **AMF** | AMF 只负责接入与移动性管理，会话管理拆给 SMF |
| SGW-C / PGW-C | **SMF** | 统一会话管理、UE IP 分配、策略与计费控制 |
| SGW-U / PGW-U | **UPF** | 统一用户面转发、QoS 执行、用量统计 |
| HSS | **UDM + UDR** | UDM 处理签约与鉴权逻辑，UDR 存储数据 |
| PCRF | **PCF** | 策略与计费控制，支持服务化接口 |
| HSS 内置鉴权 | **AUSF** | 鉴权能力独立成网元 |
| — | **NRF** | 新增：NF 注册与服务发现 |
| — | **NSSF** | 新增：网络切片选择 |
| — | **SCP / SEPP** | 新增：服务通信代理、安全边界代理 |

> 实际网络中常见 4G/5G 融合网元，例如 SMF+PGW-C、UPF+PGW-U、AMF+MME，用于支持 4G/5G 互操作。它们在逻辑上仍然是不同的网元角色。

## 三、5GC 的架构全景

下图只保留最核心的网元与逻辑连接，省略了 NEF、BSF、CHF、NWDAF、SCP、SEPP 等可选或扩展网元：

```mermaid
flowchart LR
  UE["UE"]
  RAN["NG-RAN<br/>gNB"]
  DN["DN<br/>数据网络"]

  subgraph CP["5GC 控制面"]
    AMF["AMF"]
    SMF["SMF"]
    AUSF["AUSF"]
    UDM["UDM / UDR"]
    PCF["PCF"]
    NRF["NRF"]
    NSSF["NSSF"]
  end

  UPF["UPF<br/>用户面"]

  UE -.->|"N1 · NAS"| AMF
  RAN -->|"N2 · NGAP"| AMF
  AMF -->|"N11 · SBI"| SMF
  AMF -->|"N8 · SBI"| UDM
  AMF -->|"N12 · SBI"| AUSF
  AMF -->|"N22 · SBI"| NSSF
  SMF -->|"N10 · SBI"| UDM
  SMF -->|"N7 · SBI"| PCF
  AUSF -->|"N13 · SBI"| UDM
  SMF -->|"N4 · PFCP"| UPF
  RAN <-->|"N3 · GTP-U"| UPF
  UPF <-->|"N6"| DN
  AMF -.->|"注册 / 发现"| NRF
  SMF -.->|"注册 / 发现"| NRF
```

读图时注意三点：

1. **N1 是逻辑接口**：NAS 消息在 UE 与 AMF 之间传递，但实际要经过 UE—RAN 的空口和 RAN—AMF 的 N2 承载。
2. **控制面走 SBI**：N8、N10、N11、N12、N13、N22 等参考点在 5GC 中通常通过服务化接口（HTTP/2 + JSON）实现，实际部署可能经过 SCP 转发。
3. **用户面只经过 UPF**：N3（RAN—UPF）用 GTP-U 隧道，N6（UPF—DN）是普通 IP 网络，业务报文不经过 AMF/SMF。

## 四、核心设计理念

### 4.1 SBA：服务化架构

SBA（Service-Based Architecture）是 5GC 最显著的特征：

- 每个 NF 将自己的能力暴露为**服务**，例如 `Namf_Communication`、`Nsmf_PDUSession`
- NF 通过 **SBI（Service-Based Interface）** 调用其他 NF 的服务，协议通常是 HTTP/2 + JSON
- NF 启动后向 **NRF** 注册自己的 Profile，消费者通过 NRF 发现可用的生产者
- 生产者与消费者之间可以采用直接通信，也可以通过 **SCP** 间接通信

可以把它类比成微服务：NRF 类似注册中心，SBI 类似 REST API，SCP 类似服务网格中的数据面代理。

### 4.2 CUPS：控制面与用户面分离

- **控制面（CP）**：AMF、SMF 等，负责鉴权、移动性、会话和策略决策
- **用户面（UP）**：UPF，负责报文转发、QoS 执行和流量统计
- **N4 接口**：SMF 通过 PFCP 协议向 UPF 下发转发规则，实现「控制与转发分离」

这让用户面可以独立扩容、下沉到边缘，也便于在 UPF 上做本地分流。

### 4.3 网络切片

网络切片是在同一张 5G 网络上划分出的逻辑网络，用来满足不同业务的 SLA。关键标识是：

- **S-NSSAI**：Single Network Slice Selection Assistance Information，由 **SST**（切片/服务类型）和可选的 **SD**（Slice Differentiator）组成
- **NSSAI**：一组 S-NSSAI 的集合；用户签约有 Subscribed NSSAI，网络准入后给出 Allowed NSSAI
- **NSSF**：根据签约、位置、业务需求等协助选择切片

### 4.4 云原生与接入无关

5GC 网元通常以容器或虚拟机形式部署，强调无状态化、弹性扩缩容和自动化运维。AMF 还统一处理 3GPP 接入和非 3GPP 接入（如 Wi-Fi），这是「接入无关」的体现。

## 五、主要网元职责速查

| 网元 | 全称 | 核心职责 |
| --- | --- | --- |
| **AMF** | Access and Mobility Management Function | 注册、鉴权触发、移动性管理、可达性管理、NAS 终结 |
| **SMF** | Session Management Function | PDU 会话管理、UE IP 分配、UPF 选择与控制、策略/计费执行 |
| **UPF** | User Plane Function | 用户面转发、QoS 执行、GTP-U 隧道终结、流量统计 |
| **UDM** | Unified Data Management | 签约数据管理、UE 上下文管理、鉴权数据提供 |
| **UDR** | Unified Data Repository | 统一数据存储，保存签约、策略、应用数据 |
| **AUSF** | Authentication Server Function | 鉴权服务与鉴权结果确认 |
| **NRF** | Network Repository Function | NF 注册、发现、状态维护 |
| **NSSF** | Network Slice Selection Function | 网络切片选择 |
| **PCF** | Policy Control Function | 接入与移动性策略、会话策略、计费规则 |
| **NEF** | Network Exposure Function | 向外部应用安全开放网络能力 |
| **BSF** | Binding Support Function | 保存 PDU 会话与 PCF 的绑定关系 |
| **CHF** | Charging Function | 计费数据采集与处理 |
| **SCP** | Service Communication Proxy | 服务通信代理、间接通信与路由 |
| **SEPP** | Security Edge Protection Proxy | 漫游场景下的信令安全边界代理 |

## 六、从开发视角看 5GC

做核心网开发时，可以把工作分成三类：

1. **控制面信令处理**：解析 NGAP/NAS/HTTP/2/PFCP，维护状态机与上下文，处理定时器、重传和异常分支。AMF、SMF 主要在这里。
2. **用户面数据转发**：收发包、流表匹配、TEID 查找、GTP-U 封装解封装、QoS 与计数。UPF/NGGW 主要在这里，常与 DPDK 结合。
3. **平台与可靠性**：SCTP 管理、配置管理、日志与信令跟踪、主备倒换、负载均衡、性能压测。

一个常见误区是「看流程只看网元，不看接口」。实际排障时，要同时回答三个问题：**哪个网元、哪个接口、哪条消息**。

## 七、5G 演进简要时间线

- **Release 15**：5G NR 与 5GC 基础架构，SA 标准成型
- **Release 16**：URLLC 增强、5G LAN、TSN、NR-U 等
- **Release 17**：切片增强、RedCap、非地面网络（NTN）、边缘计算增强等
- **Release 18**：5G-Advanced 起点，聚焦 AI/ML、XR、覆盖与容量增强等

> 日常开发要特别关注项目使用的 **Release 版本**，不同版本对消息 IE、流程分支和定时器的定义可能不同。

## 常见误区

::: warning 容易混淆的地方
- **AMF 不管理会话**：会话管理由 SMF 负责，AMF 主要负责接入与移动性，并转发 N1 上的 SM 消息。
- **NRF 不转发用户面流量**：它只负责服务注册与发现；用户面转发在 UPF。
- **5G 不等于 SA**：NSA 场景使用 EPC 作为核心网，只有 SA 才使用 5GC。
- **UPF 不生成信令**：UPF 根据 N4 下发的规则转发报文，SMF 才是规则的决策者。
:::

## 自测题

<details>
<summary>1. 5GC 中负责会话管理的网元是谁？它如何控制用户面？</summary>
<p>SMF 负责 PDU 会话管理。它通过 N4 接口上的 PFCP 协议向 UPF 下发会话与转发规则（PDR、FAR、QER、URR 等），由 UPF 执行数据转发。</p>
</details>

<details>
<summary>2. NRF 的作用是什么？它和 SCP 有什么区别？</summary>
<p>NRF 负责 NF 的注册、发现和状态维护，是服务发现中心；SCP 负责服务通信代理与间接路由，属于信令转发路径的一部分。NRF 不转发用户面流量。</p>
</details>

<details>
<summary>3. 为什么说 5GC 是服务化架构？</summary>
<p>5GC 将网元能力拆成标准服务，NF 通过 SBI（通常是 HTTP/2 + JSON）以生产者/消费者方式协作，并通过 NRF 注册和发现服务，具备类似微服务的解耦与可扩展特性。</p>
</details>

<details>
<summary>4. 5G NSA 和 SA 在核心网上最关键的区别是什么？</summary>
<p>NSA 的控制面锚定在 4G EPC 上，不使用 5GC；SA 使用 5GC 与 NG-RAN，是 5G 的完整形态。</p>
</details>

## 规范与延伸阅读

- 3GPP TS 23.501：*System architecture for the 5G System (5GS)*
- 3GPP TS 23.502：*Procedures for the 5G System (5GS)*
- 3GPP TS 33.501：*Security architecture and procedures for 5G System*

下一课：[第 2 课：5GC 网元与接口总览](/lessons/02-nf-interfaces)
