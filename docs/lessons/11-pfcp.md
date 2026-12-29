---
title: 第 11 课：PFCP 与 N4 会话
description: 深入 PFCP 协议：报文头、IE 结构、SEID 规则，以及 PDR/FAR/QER/URR 如何驱动 UPF 转发。
---

# 第 11 课：PFCP 与 N4 会话

> **一句话概括**：PFCP 是 SMF 控制 UPF 的「遥控器」——SMF 用二进制 TLV 把**匹配规则、转发动作、QoS 和统计**下发到 UPF，UPF 按规则执行用户面转发。

## 学习目标

- 理解 PFCP 的节点级与会话级两类消息，以及 N4 的完整生命周期
- 看懂 PFCP 报文头中 S、FO、MP 标志和 SEID 的作用
- 掌握 PDR、FAR、QER、URR、BAR 五类规则的职责与关联方式
- 能解释 Session Establishment Request 中 SEID 为什么是 0，以及后续消息该填谁的 SEID
- 会用 Wireshark 过滤和分析 N4 报文

## 前置知识

- [第 5 课：PDU 会话建立](/lessons/05-pdu-session)
- [第 2 课：5GC 网元与接口总览](/lessons/02-nf-interfaces)

## 一、PFCP 在 5GC 中的位置

**PFCP（Packet Forwarding Control Protocol）** 定义在 3GPP TS 29.244，运行在 **N4 接口**的 SMF（CP function）与 UPF（UP function）之间，传输层通常是 **UDP 8805**。

| 角色 | 5G 对应网元 | 职责 |
| --- | --- | --- |
| **CP function** | SMF | 决策者：创建/修改/删除会话，下发规则 |
| **UP function** | UPF | 执行者：匹配报文、转发/丢弃/缓存、QoS 执行、统计 |

PFCP 既用于 5G 的 N4，也沿用于 4G CUPS 的 Sxa/Sxb/Sxc 接口，思想一致：**控制面通过会话规则而不是逐包指令来控制用户面**。

PFCP 的交互分两个层次：

1. **节点级（Node related）**：Association Setup/Update/Release、Heartbeat、Node Report 等，不涉及具体会话，**S 标志为 0，报文头没有 SEID**。
2. **会话级（Session related）**：Session Establishment/Modification/Deletion/Report，**S 标志为 1，报文头带 SEID**。

## 二、常见消息类型

| 类别 | 消息 | Type 值 | 作用 |
| --- | --- | --- | --- |
| 节点级 | Heartbeat Request / Response | 1 / 2 | 检测 N4 路径存活 |
| 节点级 | Association Setup Request / Response | 5 / 6 | 建立 PFCP 关联，交换 Node ID 等能力 |
| 节点级 | Association Update Request / Response | 7 / 8 | 更新关联参数 |
| 节点级 | Association Release Request / Response | 9 / 10 | 释放关联 |
| 节点级 | Node Report Request / Response | 12 / 13 | 上报节点信息 |
| 节点级 | Session Set Deletion Request / Response | 14 / 15 | 批量删除会话集合，常用于故障恢复 |
| 会话级 | **Session Establishment Request / Response** | **50 / 51** | 创建会话并下发初始规则 |
| 会话级 | **Session Modification Request / Response** | **52 / 53** | 修改规则（如下行 FAR、QER） |
| 会话级 | Session Deletion Request / Response | 54 / 55 | 删除会话 |
| 会话级 | **Session Report Request / Response** | **56 / 57** | UPF 主动上报（下行数据通知、用量报告等） |

> 消息类型值来自 TS 29.244 的 Message Type 定义；新版本可能扩展更多类型，解析时应按规范表格处理未知类型。

## 三、PFCP 报文头

PFCP 报文由 **Header + 零个或多个 IE** 组成。Header 有两种长度：

| 字段 | S=0（节点级消息） | S=1（会话级消息） |
| --- | --- | --- |
| Octet 1 | Version(3) + Spare(2) + FO + MP + S | 同左 |
| Octet 2 | Message Type | Message Type |
| Octets 3–4 | Message Length | Message Length |
| SEID | 不存在 | Octets 5–12，8 字节 |
| Sequence Number | Octets 5–7，3 字节 | Octets 13–15，3 字节 |
| Spare / Message Priority | Octet 8 | Octet 16 |
| 头部总长 | **8 字节** | **16 字节** |

- **Version**：PFCP 版本，当前为 1；首字节通常以 `0x20` 或 `0x21` 开头
- **FO（Follow On）**：表示发送方还有后续消息
- **MP（Message Priority）**：表示使用了消息优先级字段
- **S（SEID Present）**：为 1 时头部包含 8 字节 SEID
- **Length**：Length 字段之后所有内容的长度；报文总长 = `4 + Length`

### 最容易出错的：SEID 到底填谁

PFCP 会话由两个 SEID 共同标识：SMF 分配的 **CP SEID** 和 UPF 分配的 **UP SEID**。规则是：**报文头里的 SEID 是接收方为这个会话分配的 SEID**。

| 消息方向 | 报文头 SEID | 说明 |
| --- | --- | --- |
| SMF → UPF：**Session Establishment Request** | **0** | 此时 UPF 还没分配 SEID；SMF 在 `F-SEID` IE 中带上自己的 CP SEID |
| UPF → SMF：**Session Establishment Response** | **CP SEID** | UPF 在 `F-SEID` IE 中返回自己的 UP SEID |
| SMF → UPF：Modification / Deletion Request | **UP SEID** | 后续请求都使用 UPF 分配的 SEID |
| UPF → SMF：Session Report Request | **CP SEID** | UPF 主动上报时使用 SMF 分配的 SEID |

> 注意：建立请求中的 SEID 字段填 0，但 S 标志仍按会话级消息处理（常见实现为 S=1）；如果 S=0，头部布局会变成 8 字节，解析会直接错位。

## 四、IE 结构与常用 IE

PFCP 的 IE 采用 **TLV** 编码：

```text
| IE Type (2 字节) | IE Length (2 字节) | IE Value (变长，4 字节对齐) |
```

- 所有多字节字段使用网络字节序（大端）
- 部分 IE 是 **Grouped IE**，其 Value 里嵌套若干子 IE（如 PDI、Create PDR、Outer Header Creation）
- 解析未知 IE 时应按 Length 跳过，而不是假设 IE 顺序固定

| IE | 类别 | 作用 |
| --- | --- | --- |
| Node ID | 基础 | 标识节点（IPv4 / IPv6 / FQDN） |
| Recovery Time Stamp | 基础 | 节点启动/恢复时间，用于检测对端重启 |
| F-SEID | 基础 | SEID + 节点 IP 地址 |
| F-TEID | 隧道 | TEID + IP 地址，可带 `CHOOSE` 标志请求对端分配 |
| Cause | 结果 | 请求接受/拒绝及原因（如 Request accepted、Request rejected、Session context not found） |
| Source Interface / Destination Interface | 转发 | Access（N3 侧）、Core（N6 侧）等 |
| Network Instance | 转发 | 通常对应 DNN 或网络实例 |
| PDR ID / FAR ID / QER ID / URR ID | 规则 | 各规则的唯一标识 |
| **PDI** | 匹配（Grouped） | Source Interface、F-TEID、UE IP Address、Network Instance、SDF Filter 等 |
| Precedence | 匹配 | 多条 PDR 的优先级 |
| **FAR** | 转发 | Apply Action、Destination Interface、Outer Header Creation 等 |
| **QER** | QoS | QFI、Gate Status、MBR、GBR 等 |
| **URR** | 统计 | 测量方法（流量/时长）、上报触发条件、门限等 |
| **BAR** | 缓存 | 缓存动作、建议缓存包数等，用于 UE 空闲时下行数据缓存 |
| UE IP Address | 匹配 | 终端 IP（IPv4/IPv6），常用于下行 PDR |
| SDF Filter | 匹配 | 业务流模板（例如按五元组过滤） |
| Session Report / Downlink Data Report / Usage Report | 上报 | UPF 向 SMF 汇报事件或用量 |

## 五、五类规则怎么配合

一条会话规则可以理解为「**谁匹配 PDR → 由 FAR 决定怎么转发 → 由 QER/URR 负责 QoS 和统计**」。

```mermaid
flowchart LR
  PDR["PDR<br/>Packet Detection Rule"] --> FAR["FAR<br/>Forwarding Action Rule"]
  PDR --> QER["QER<br/>QoS Enforcement Rule"]
  PDR --> URR["URR<br/>Usage Reporting Rule"]
  FAR --> OUT["Outer Header Creation<br/>GTP-U / TEID / IP"]
  FAR -. "缓存" .-> BAR["BAR<br/>Buffering Action Rule"]
```

### 5.1 PDR：匹配

PDR 通过 **PDI** 决定「哪些报文归我管」：

- **Source Interface**：Access（来自 N3）或 Core（来自 N6）
- **本地 F-TEID**：匹配 GTP-U 报文头里的 TEID
- **UE IP Address**：匹配下行报文的目的 IP
- **Network Instance**：匹配 DNN/网络实例
- **SDF Filter**：按业务流模板匹配

一个 PDR 关联一个 FAR ID、多个 QER ID 和 URR ID，并通过 **Precedence** 决定匹配优先级。

### 5.2 FAR：动作

FAR 的 **Apply Action** 常见取值：

- `FORWARD`：按 `Destination Interface` 转发；需要 GTP-U 封装时，在 `Outer Header Creation` 中填写目的 TEID 和 IP
- `DROP`：丢弃
- `BUFFER`：缓存报文（通常配合 BAR，并通过 Session Report 通知 SMF）

### 5.3 QER：QoS 执行

QER 携带 QFI、Gate Status（OPEN/CLOSED）、MBR、GBR 等参数，用于限速、门控和 QoS 标记检查。QFI 在 GTP-U 扩展头中传递，是空口 DRB 与核心网 QoS Flow 之间的重要衔接字段。

### 5.4 URR：统计与上报

URR 定义测量方法（流量、时长或事件）、上报触发条件（周期、门限、会话结束等）以及用量阈值。UPF 通过 **Session Report Request** 中的 Usage Report IE 上报给 SMF。

### 5.5 BAR：缓存

UE 处于 CM-IDLE 时，下行数据到达 UPF 后可以先 `BUFFER`，由 UPF 发送 `Downlink Data Report`（Session Report 的一种），SMF 再通过 `Namf_Communication_N1N2MessageTransfer` 触发寻呼和用户面激活。

## 六、N4 会话生命周期

```mermaid
sequenceDiagram
    autonumber
    participant SMF as SMF (CP)
    participant UPF as UPF (UP)

    Note over SMF,UPF: 节点级：建立 PFCP 关联
    SMF->>UPF: Association Setup Request (Node ID, Recovery Time Stamp)
    UPF-->>SMF: Association Setup Response (Cause)

    Note over SMF,UPF: 会话级：建立
    SMF->>UPF: Session Establishment Request (SEID=0, CP F-SEID, PDR/FAR/QER/URR)
    UPF-->>SMF: Session Establishment Response (Header SEID=CP SEID, UP F-SEID, Created PDR)

    Note over SMF,UPF: 会话级：修改
    SMF->>UPF: Session Modification Request (Header SEID=UP SEID, Update FAR)
    UPF-->>SMF: Session Modification Response

    Note over SMF,UPF: 会话级：删除
    SMF->>UPF: Session Deletion Request (Header SEID=UP SEID)
    UPF-->>SMF: Session Deletion Response

    Note over SMF,UPF: 运行期：心跳与主动上报
    SMF->>UPF: Heartbeat Request
    UPF-->>SMF: Heartbeat Response
    UPF->>SMF: Session Report Request (Header SEID=CP SEID, DLDR / Usage Report)
    SMF-->>UPF: Session Report Response
```

### 故障恢复要点

- **Association** 是会话的前提：没有关联，UPF 通常返回 `No established PFCP Association`
- **Heartbeat** 用于检测 N4 路径故障；超时后 SMF 应清理或标记对应会话
- **Recovery Time Stamp** 变化说明对端重启过，此时旧会话已失效，需要清理或重建
- **Session Set Deletion** 可按会话集合批量删除，典型用于 UPF 重启后的状态同步

## 七、报文示例：从建立起会话到打通下行

### 7.1 Session Establishment Request（SMF → UPF）

```text
PFCP Header
  Type   = 50 (Session Establishment Request)
  S      = 1, SEID = 0
IEs
  Node ID        = SMF 的 IPv4 / FQDN
  F-SEID         = CP SEID + SMF IP
  Create PDR #1
    PDR ID       = 1
    Precedence   = 100
    PDI
      Source Interface = Access
      F-TEID           = CHOOSE（请求 UPF 分配 TEID）
      UE IP Address    = UE 的 IP
      Network Instance = DNN 对应的网络实例
    FAR ID       = 1
    QER ID       = 1
    URR ID       = 1
  Create FAR #1
    Apply Action         = FORWARD
    Destination Interface = Core
  Create QER #1
    QFI          = 1
    Gate Status  = OPEN
  Create URR #1
    Measurement Method = VOLUME
```

### 7.2 响应中的关键信息（UPF → SMF）

```text
PFCP Header
  Type   = 51 (Session Establishment Response)
  S      = 1, SEID = CP SEID
IEs
  Node ID   = UPF 的标识
  Cause     = Request accepted
  F-SEID    = UP SEID + UPF N3 IP
  Created PDR
    PDR ID  = 1
    F-TEID  = UPF 分配的 UL TEID + UPF N3 IP
```

UPF 通过 `Created PDR` 告诉 SMF：上行隧道端点已就绪。SMF 把 `F-TEID` 中的 TEID 和 IP 作为 **CN Tunnel Info** 交给 gNB。

### 7.3 下行 FAR 更新（SMF → UPF）

gNB 在 N2 响应中返回自己的 **AN Tunnel Info**（gNB IP + DL TEID）后，SMF 发送 Session Modification Request：

```text
PFCP Header
  Type = 52 (Session Modification Request)
  S    = 1, SEID = UP SEID
IEs
  F-SEID      = CP SEID + SMF IP
  Update FAR
    FAR ID = 2
    Apply Action          = FORWARD
    Destination Interface = Access
    Outer Header Creation
      GTP-U/UDP/IPv4
      TEID = gNB 分配的 DL TEID
      IPv4 = gNB 的 N3 IP
```

这一步是把「下行隧道」从「只有 UPF 侧」补全到「UPF → gNB」的最后一环。

## 八、Wireshark 抓包与分析

- 过滤器：`pfcp` 或 `udp.port == 8805`
- 按消息类型过滤：`pfcp.msg_type == 50`、`pfcp.msg_type == 52`
- 按 SEID 过滤：`pfcp.seid == 0x...`
- 常见关注点：
  - Request 与 Response 的 **Sequence Number** 是否配对
  - 响应中的 **Cause** 是接受还是拒绝
  - `F-SEID` 与头部 SEID 是否符合上面的方向规则
  - `Created PDR` 中的 TEID 是否与后续 N3 报文的 GTP-U TEID 一致

## 九、开发视角：实现 PFCP 的常见坑

| 坑 | 说明 |
| --- | --- |
| S 标志与头部长度 | S=0 是 8 字节头，S=1 是 16 字节头；混淆会导致整个报文解析错位 |
| SEID 用错方向 | 建立请求 SEID=0；后续请求用 UP SEID；主动上报用 CP SEID |
| SEID 与 TEID 混淆 | SEID 标识 PFCP 会话；TEID 标识 GTP-U 隧道，两者完全不同 |
| IE 对齐与长度 | IE 按 4 字节对齐，Grouped IE 内部还有子 IE；必须按 Length 遍历 |
| 字节序 | 所有多字节数值使用大端；TEID/IP 按网络字节序 |
| 未知 IE | 按 Length 跳过，不能直接报错，以兼容新版本 |
| 请求重传 | 匹配 Sequence Number，处理重复请求并返回同一结果 |
| FO/MP 标志 | 支持 Follow On 和消息优先级，避免在拥塞场景下死锁或饿死 |
| 会话删除的幂等 | 对端返回 `Session context not found` 时，删除流程通常应视为可接受 |
| 心跳与恢复 | 正确处理 Recovery Time Stamp 变化和路径故障，避免残留「僵尸会话」 |

## 常见误区

::: warning 别把控制规则当成数据路径
- **PFCP 不承载用户面数据**：用户面走 N3 GTP-U，PFCP 只下发规则和上报事件。
- **SEID 不是全局唯一**：SEID 由各节点分配，需要结合对端地址来唯一确定会话。
- **下发了 FAR 不等于流量立刻通**：还要确认 PDR 匹配、路由、ARP/邻居、QER 门限和 gNB 侧隧道都正确。
- **UPF 不会自己决定会话策略**：会话和规则由 SMF 决策，UPF 负责执行。
:::

## 自测题

<details>
<summary>1. Session Establishment Request 的报文头 SEID 为什么是 0？</summary>
<p>建立会话时 UPF 还没分配 UP SEID。SMF 在报文的 F-SEID IE 中携带自己分配的 CP SEID；UPF 在响应头中使用 CP SEID，并在响应的 F-SEID IE 中返回 UP SEID。</p>
</details>

<details>
<summary>2. 上行和下行 PDR 的 Source Interface 分别是什么？</summary>
<p>上行 PDR 匹配来自 N3 的报文，Source Interface 是 Access；下行 PDR 匹配来自 N6 的报文，Source Interface 是 Core。Destination Interface 在 FAR 中指定：上行转发到 Core，下行转发到 Access。</p>
</details>

<details>
<summary>3. PDR、FAR、QER、URR 之间是什么关系？</summary>
<p>PDR 负责匹配并携带 FAR ID、QER ID、URR ID；FAR 决定转发/丢弃/缓存动作和外层封装；QER 执行 QoS（QFI、GBR/MBR、门控）；URR 负责用量统计和上报。规则之间通过 ID 关联。</p>
</details>

<details>
<summary>4. 为什么下行流量需要 N4 Session Modification？</summary>
<p>N4 建立时 UPF 还不知道 gNB 侧的下行 TEID。gNB 在 N2 响应中返回 AN Tunnel Info 后，SMF 才能通过 Session Modification 更新下行 FAR 的 Outer Header Creation，把目的 TEID/IP 指向 gNB。</p>
</details>

## 规范与延伸阅读

- 3GPP TS 29.244：*Interface between the Control Plane and the User Plane nodes*（PFCP）
- 3GPP TS 23.501：CUPS 与 N4 架构
- 3GPP TS 23.502：PDU 会话建立流程
- Wireshark PFCP 解析器：过滤器 `pfcp`、`pfcp.msg_type`、`pfcp.seid`

上一课：[第 10 课：NGAP 协议详解](/lessons/10-ngap) ｜ 下一课：[第 12 课：GTP-C / GTP-U 与隧道转发](/lessons/12-gtp)
