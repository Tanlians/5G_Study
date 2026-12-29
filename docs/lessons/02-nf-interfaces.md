---
title: 第 2 课：5GC 网元与接口总览
description: 梳理 5GC 主要接口、协议栈、端口与关键标识，建立排查信令问题所需的接口地图。
---

# 第 2 课：5GC 网元与接口总览

> **一句话概括**：5GC 的协作可以拆成「谁和谁说话、用什么协议说、靠什么标识找到对方」三个问题。这一课把这三件事一次讲清楚。

## 学习目标

- 记住主要参考点（N1/N2/N3/N4/N6/N11 等）的两端网元、协议与用途
- 区分控制面路径与用户面路径
- 掌握 SUPI、5G-GUTI、TEID、QFI、PDU Session ID 等关键标识的作用域
- 知道每条接口在开发中对应哪类编解码和常见坑

## 一、两条路径：控制面与用户面

先建立最重要的直觉：**控制面负责「决定怎么转发」，用户面负责「真的转发」**。

**控制面信令路径**：

```mermaid
flowchart TB
  UE1["UE"] -.->|"空口 RRC"| RAN1["gNB"]
  RAN1 -->|"N2 · NGAP / SCTP"| AMF1["AMF"]
  AMF1 -->|"N11 · HTTP/2"| SMF1["SMF"]
  SMF1 -->|"N4 · PFCP / UDP"| UPF1["UPF"]
```

**用户面数据路径**：

```mermaid
flowchart TB
  UE2["UE"] -->|"空口"| RAN2["gNB"]
  RAN2 <-->|"N3 · GTP-U / UDP"| UPF2["UPF"]
  UPF2 <-->|"N6"| DN2["DN"]
```

- 用户上网时，业务报文走下面这条路径：**UE → gNB → N3 → UPF → N6 → DN**。
- AMF/SMF 不在业务报文路径上。SMF 通过 N4 告诉 UPF「怎么转发」，UPF 按规则执行。
- 排查「上不了网」时，先确认控制面会话是否建立成功，再确认用户面隧道和转发规则是否正确。

## 二、接口与协议总表

| 接口 | 两端 | 应用层协议 | 传输层 | 主要用途 |
| --- | --- | --- | --- | --- |
| **N1** | UE ↔ AMF | NAS（5GMM / 5GSM） | 逻辑接口，承载在 RRC 与 N2 上 | 注册、鉴权、安全、会话管理信令 |
| **N2** | NG-RAN ↔ AMF | NGAP | SCTP（典型端口 38412） | UE 上下文、NAS 传输、PDU 会话资源、寻呼、切换 |
| **N3** | NG-RAN ↔ UPF | GTP-U | UDP（端口 2152） | 用户面 PDU 会话隧道 |
| **N4** | SMF ↔ UPF | PFCP | UDP（端口 8805） | 会话建立/修改/删除，下发转发与 QoS 规则 |
| **N6** | UPF ↔ DN | IP / Ethernet 等 | 取决于 DN | 连接数据网络 |
| **N9** | UPF ↔ UPF | GTP-U | UDP（端口 2152） | UPF 之间的用户面转发（漫游、ULCL 等） |
| **N11** | AMF ↔ SMF | SBI（HTTP/2 + JSON） | TCP / TLS | SM 上下文创建、更新、释放，SMF 选择 |
| **N8** | AMF ↔ UDM | SBI | TCP / TLS | 签约数据获取、AMF 注册与 UE 上下文管理 |
| **N10** | SMF ↔ UDM | SBI | TCP / TLS | SM 签约数据、SMF 注册 |
| **N12** | AMF ↔ AUSF | SBI | TCP / TLS | 鉴权服务 |
| **N13** | UDM ↔ AUSF | SBI | TCP / TLS | 鉴权数据获取 |
| **N7** | SMF ↔ PCF | SBI | TCP / TLS | 会话管理策略关联 |
| **N15** | AMF ↔ PCF | SBI | TCP / TLS | 接入与移动性策略关联 |
| **N22** | AMF ↔ NSSF | SBI | TCP / TLS | 切片选择 |
| **N14** | AMF ↔ AMF | SBI | TCP / TLS | AMF 间移动性 |
| **N26** | AMF ↔ 4G MME | GTPv2-C | UDP（端口 2123） | 4G/5G 互操作，上下文传递 |

> **端口提醒**：38412/2152/8805/2123 是常见默认值；SBI 的监听端口由部署决定（可能是 80、443、8080 或其他），抓包应以实际配置为准。SCTP 上承载 NGAP 的 Payload Protocol Identifier 通常为 60。

### 参考点与 SBI 的关系

- **参考点（Reference Point）** 描述两个网元之间的逻辑交互，例如 N11 是 AMF 与 SMF 之间的参考点。
- **SBI** 是 5GC 内部的服务化接口形式，例如 AMF 调用 SMF 的 `Nsmf_PDUSession` 服务。
- 一个参考点通常由一组 SBI 服务实现；实际消息可能经过 SCP 转发，而不一定是两个网元之间的直连 TCP 连接。

## 三、各接口的协议栈

| 接口 | 协议栈（自上而下） | 编码/格式要点 |
| --- | --- | --- |
| N1 NAS | 5GMM/5GSM → 安全封装 →（经 RRC / NGAP 承载） | 二进制 TLV，按 24.501 定义；作为 NGAP 的 `NAS-PDU` 透传 |
| N2 NGAP | NGAP → SCTP → IP → L2 | ASN.1 PER 编码，消息与 IE 定义在 TS 38.413 |
| N3 GTP-U | GTP-U → UDP → IP → L2 | 固定 8 字节基本头 + 可选扩展头；TEID 标识隧道 |
| N4 PFCP | PFCP → UDP → IP → L2 | 二进制头 + TLV IE，IE 按 4 字节对齐 |
| SBI | HTTP/2 → TLS（可选部署）→ TCP → IP | RESTful 风格，JSON 负载，OpenAPI 定义在 TS 29.5xx |

在 Wireshark 里，这几个协议的显示过滤器可以记成：`nas-5gs`、`ngap`、`gtp`、`pfcp`、`http2`。

## 四、关键标识速查

| 标识 | 全称 | 谁分配 / 作用域 | 开发中用来做什么 |
| --- | --- | --- | --- |
| **SUPI** | Subscription Permanent Identifier | 归属网络；用户永久身份（如 IMSI） | 核心网内部标识用户的主键 |
| **SUCI** | Subscription Concealed Identifier | UE 根据公钥生成 | 空口/初始注册时保护 SUPI，AMF 解密或交由 UDM 解析 |
| **5G-GUTI** | 5G Globally Unique Temporary Identifier | AMF 分配 | 临时身份，减少 SUCI 暴露；由 GUAMI + 5G-TMSI 组成 |
| **PEI** | Permanent Equipment Identifier | 终端设备标识（如 IMEI/IMEISV） | 设备识别，部分场景需要上报 |
| **AMF UE NGAP ID** | AMF 侧 N2 上下文标识 | AMF 分配，N2 接口内唯一 | AMF 侧定位 UE 的 N2 上下文 |
| **RAN UE NGAP ID** | RAN 侧 N2 上下文标识 | gNB 分配，N2 接口内唯一 | gNB 侧定位 UE 的 N2 上下文；与 AMF UE NGAP ID 配对 |
| **PDU Session ID** | PDU 会话标识 | UE 分配，每 UE 内唯一 | N1/N2/N11 中关联同一个 PDU 会话 |
| **QFI** | QoS Flow Identifier | SMF/网络侧分配 | 标识 PDU 会话内的一条 QoS 流；不是 5QI |
| **5QI** | 5G QoS Identifier | 规范/网络配置 | 指向一组 QoS 特征（时延、丢包、GBR 等） |
| **TEID** | Tunnel Endpoint Identifier | 隧道接收端分配 | GTP-U 隧道端点标识；UL/DL 方向分别由 UPF/gNB 分配 |
| **F-TEID** | Fully Qualified TEID | PFCP 中携带 | 把 TEID 与对端 IP 地址绑定在一起下发 |
| **S-NSSAI** | Single Network Slice Selection Assistance Information | 签约与网络配置 | 切片标识（SST + 可选 SD） |
| **DNN** | Data Network Name | 签约与网络配置 | 数据网络名称，类似 4G 的 APN |

### 最容易混淆的三组标识

1. **AMF UE NGAP ID 与 RAN UE NGAP ID**：各自由 AMF 和 gNB 分配，作用域都在 N2 接口；一对 ID 才能唯一标识一次 N2 关联。
2. **PDU Session ID 与 TEID**：PDU Session ID 是 NAS/会话层标识，由 UE 分配；TEID 是 GTP-U 隧道端点标识，由接收端分配。
3. **QFI 与 5QI**：QFI 标识会话内的具体 QoS 流；5QI 是 QoS 特征的模板编号。多个 QFI 可以映射到同一个 5QI。

## 五、TEID 分配方向

这是 PDU 会话建立和排障时的高频考点：

| 方向 | 隧道 | 谁分配 TEID | 谁使用该 TEID 作为目的 TEID |
| --- | --- | --- | --- |
| 上行 UL | gNB → UPF（N3） | **UPF**（CN Tunnel Info） | gNB 发往 UPF 时填写 |
| 下行 DL | UPF → gNB（N3） | **gNB**（AN Tunnel Info） | UPF 发往 gNB 时填写 |

记忆方法：**谁接收，谁分配**。接收端分配本地 TEID，并通过控制面告诉发送端。

## 六、开发视角：每条接口关注什么

| 接口 | 编解码 | 典型开发工作 | 常见坑 |
| --- | --- | --- | --- |
| N1 NAS | 24.501 二进制 TLV | 消息解析/构造、安全封装、5GMM/5GSM 状态机 | 把 NAS 当成独立链路；忽略安全头与半字节 IE |
| N2 NGAP | ASN.1 PER | UE 上下文管理、资源建立、NAS 透传、寻呼 | PER 编解码对齐、忽略 Criticality、ID 配对错误 |
| N3 GTP-U | 固定头 + 扩展头 | 隧道封装解封装、TEID 查表、QoS 标记 | 扩展头解析错误、MTU/分片、TEID 未更新 |
| N4 PFCP | 二进制 TLV | 会话管理、规则下发、报告处理 | 漏设 S 标志、IE 对齐错误、SEID 与 TEID 混淆 |
| SBI | HTTP/2 + JSON | 服务发现、REST 调用、异步通知 | HTTP/2 流控、URI 版本、超时与重试、TLS 抓包 |

## 常见误区

::: warning 排查前先确认
- **N1 不是一条独立的物理链路**：NAS 消息通过 RRC 和 N2 承载，抓包通常要在 N2 的 NGAP 里解 NAS。
- **N2 使用 SCTP**：不是 TCP；多宿主、偶联管理和心跳都可能影响信令。
- **N4 使用 PFCP，不是 GTP**：PFCP 是二进制 TLV，和 GTP-U 的隧道概念不要混用。
- **TEID 只在本端有意义**：不要拿一个 TEID 去别的接口或别的节点上匹配。
:::

## 自测题

<details>
<summary>1. N2 和 N4 分别使用什么协议？端口通常是多少？</summary>
<p>N2 使用 NGAP，承载在 SCTP 上，常见端口 38412；N4 使用 PFCP，承载在 UDP 上，常见端口 8805。</p>
</details>

<details>
<summary>2. 上行 N3 隧道的 TEID 由谁分配？下行呢？</summary>
<p>上行由 UPF 分配（CN Tunnel Info），下行由 gNB 分配（AN Tunnel Info）。原则是接收端分配。</p>
</details>

<details>
<summary>3. 一个 UE 的 PDU Session ID 在 SMF、UPF 上是否全局唯一？</summary>
<p>不是。PDU Session ID 只在同一 UE 内唯一，用于 NAS 和 N2/N11 关联；在 SMF/UPF 侧还需要结合 SUPI（或 SEID、F-TEID）等上下文来唯一定位会话。</p>
</details>

<details>
<summary>4. QFI 和 5QI 有什么区别？</summary>
<p>QFI 标识一个 PDU 会话内的具体 QoS 流；5QI 是 QoS 特征的模板编号。QFI 用于报文标记和转发规则匹配，5QI 描述时延、丢包率、GBR 等 QoS 属性。</p>
</details>

## 规范与延伸阅读

- 3GPP TS 23.501：架构与参考点
- 3GPP TS 23.502：流程与接口交互
- 3GPP TS 38.413（NGAP）、TS 24.501（NAS）、TS 29.244（PFCP）

上一课：[第 1 课：5GC 全景与演进](/lessons/01-5gc-overview) ｜ 下一课：[第 3 课：SBA 与 5G 协议栈](/lessons/03-sba-protocol-stack)
