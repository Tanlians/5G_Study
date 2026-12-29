---
title: 第 5 课：PDU 会话建立
description: 拆解 UE 请求的 PDU 会话建立流程，理解 NAS、NGAP、PFCP 如何协作完成用户面隧道与 QoS 资源的建立。
---

# 第 5 课：PDU 会话建立

> **一句话概括**：PDU 会话建立是 5GC 里最能体现「控制面驱动用户面」的流程——**AMF 转发 NAS，SMF 决策并下发 N4 规则，UPF 执行转发，gNB 建立空口承载**。

## 学习目标

- 理清 PDU 会话建立中 N1 / N2 / N4 接口各自负责什么
- 画出从 `PDU Session Establishment Request` 到上下行隧道打通的完整时序
- 理解 PDU Session ID、QFI、UL/DL TEID 的关系与分配方
- 能根据失败现象定位问题出在 NAS、N2 还是 N4 阶段

## 前置知识

- [第 2 课：5GC 网元与接口总览](/lessons/02-nf-interfaces)
- [第 4 课：注册流程](/lessons/04-registration)

## 一、PDU 会话是什么

PDU 会话是 UE 与数据网络（DN）之间的逻辑连接，可以理解为 4G 的 PDN 连接在 5G 中的对应物。它提供：

- **UE IP 地址**（或 Ethernet/Unstructured 类型的连接）
- **用户面隧道**：UE ↔ gNB（空口 DRB）↔ UPF（N3 GTP-U）↔ DN（N6）
- **QoS 能力**：一个 PDU 会话里可以包含多条 QoS Flow，每条 Flow 用 QFI 标识

几个常见属性：

| 属性 | 取值 | 含义 |
| --- | --- | --- |
| **PDU session type** | IPv4 / IPv6 / IPv4v6 / Ethernet / Unstructured | 会话承载的业务类型；实际支持情况取决于 DNN 与 SMF 配置 |
| **SSC mode** | 1 / 2 / 3 | 会话和服务连续性模式，决定 anchor UPF 改变时如何处理会话 |
| **DNN** | 如 `internet`、`ims` | 数据网络名称，类似 APN |
| **S-NSSAI** | SST + 可选 SD | 所属网络切片 |

### SSC mode 速记

- **SSC Mode 1**：锚点 UPF 不变，IP 地址保持不变（连续性最好）
- **SSC Mode 2**：网络可以先释放旧会话，再通知 UE 重新建立（break-before-make）
- **SSC Mode 3**：网络可以先让 UE 建立新会话，再释放旧会话（make-before-break）

## 二、端到端时序

下面展示非漫游、单 UPF、UE 主动发起的典型主路径：

```mermaid
sequenceDiagram
    autonumber
    participant UE
    participant RAN as NG-RAN
    participant AMF
    participant SMF
    participant UPF

    UE->>RAN: RRC 消息 +<br/>UL NAS Transport
    Note over UE,RAN: N1 SM 容器内是 PDU Session Establishment Request
    RAN->>AMF: NGAP Uplink NAS Transport
    AMF->>SMF: CreateSMContext Request
    Note over SMF: 按需获取 UDM 签约数据、建立 PCF 策略关联

    SMF->>UPF: N4 Session Establishment Request<br/>(PDR / FAR / QER / URR)
    UPF-->>SMF: N4 Session Establishment Response<br/>(CN N3 F-TEID)
    SMF-->>AMF: CreateSMContext Response<br/>(N1 SM Accept + N2 SM Info)

    AMF->>RAN: N2 PDU Session<br/>Resource Setup Request
    Note over AMF,RAN: 携带 NAS Accept 与 CN Tunnel Info
    RAN->>UE: RRC Reconfiguration<br/>(建立 DRB / QoS Flow)
    UE-->>RAN: RRC Reconfiguration Complete
    RAN-->>AMF: N2 PDU Session<br/>Resource Setup Response<br/>(AN Tunnel Info)

    AMF->>SMF: UpdateSMContext Request
    SMF->>UPF: N4 Session Modification Request<br/>(更新 DL FAR)
    UPF-->>SMF: N4 Session Modification Response
    SMF-->>AMF: UpdateSMContext Response
```

> 图中省略了签约与策略交互：SMF 可以通过 UDM 获取 SM 签约数据并登记 SMF（`Nudm_SDM_Get` / `Nudm_UECM_Registration`），通过 PCF 建立策略关联（`Npcf_SMPolicyControl_Create`）。实际流程还可能包含：SMF 选择中间 UPF（I-UPF）、DN-AAA 二次鉴权、PCF 策略更新、UPF 插入/重选、QoS Flow 建立失败处理等。具体分支以 TS 23.502 4.3.2.2.2 为准。

## 三、逐阶段拆解

### 3.1 阶段 1：UE 发起请求

UE 先发送 5GMM 的 **UL NAS Transport**，其中包含：

- **PDU Session ID**：UE 分配的会话标识（每 UE 内唯一）
- **Request type**：初始请求 / 现有会话请求等
- **DNN**、**S-NSSAI**：目标数据网络与切片
- **N1 SM container**：里面装着 5GSM 的 **PDU Session Establishment Request**

`PDU Session Establishment Request` 本身的常见字段：

| 字段 | 作用 |
| --- | --- |
| PDU session ID | 标识本次要建立的会话 |
| PDU session type | 请求 IPv4 / IPv6 / IPv4v6 / Ethernet / Unstructured |
| SSC mode | 请求的会话连续性模式 |
| 5GSM capability | UE 在会话管理方面支持的能力（按 24.501 定义） |
| PCO / ePCO | 协议配置选项，常用于 DNS、地址配置等参数协商 |
| SM PDU DN Request Container | 二次鉴权时携带 DN-AAA 相关信息 |

> **容易踩的坑**：DNN 和 S-NSSAI 位于 5GMM 的 `UL NAS Transport` 中，而不是 5GSM 的 `PDU Session Establishment Request` 里。解析 N1 信令时要分层看。

AMF 收到后，根据 DNN、S-NSSAI、UE 位置、签约和负载选择 SMF（本地配置或 NRF 发现），并调用 `Nsmf_PDUSession_CreateSMContext` 创建 SM 上下文。

### 3.2 阶段 2：SMF 决策

SMF 是会话的「大脑」，需要完成：

1. **获取签约数据**：通过 `Nudm_SDM_Get` 获取 SM 签约数据（允许的 DNN、切片、QoS、AMBR 等）
2. **登记 SMF**：通过 `Nudm_UECM_Registration` 让 UDM 记录该会话由哪个 SMF 服务
3. **分配 UE IP**：根据 DNN 配置为 UE 分配 IPv4/IPv6 地址（或获取地址）
4. **策略关联**：通过 `Npcf_SMPolicyControl_Create` 获取 PCC 规则（动态策略场景）
5. **选择 UPF**：按 DNN、S-NSSAI、位置、拓扑、负载等选择 UPF，必要时可插入中间 UPF（I-UPF）
6. **生成规则**：把 QoS、路由、计费策略转换成 PFCP 规则

### 3.3 阶段 3：N4 会话建立

SMF 向 UPF 发送 **N4 Session Establishment Request**，主要下发四类规则：

| 规则 | 作用 |
| --- | --- |
| **PDR**（Packet Detection Rule） | 匹配哪些报文（源接口、本地 F-TEID、UE IP、SDF 等） |
| **FAR**（Forwarding Action Rule） | 匹配后怎么处理：FORWARD / DROP / BUFFER，以及外层封装 |
| **QER**（QoS Enforcement Rule） | QoS 执行：QFI、MBR/GBR、门限状态等 |
| **URR**（Usage Reporting Rule） | 流量/时长统计与上报 |
| **BAR**（Buffering Action Rule） | 下行报文缓存与通知策略（按需） |

UPF 返回 **N4 Session Establishment Response**，其中包含分配好的 **CN Tunnel Info**（UPF 的 N3 IP + UL TEID）。接收端分配原则在这里体现：**UPF 分配上行 TEID**。

如果在 PDR/FAR 中使用 `F-TEID` 的 `CHOOSE` 标志，就是让 UPF 自己选一个 TEID 并返回；SMF 也可以预先分配后下发。

### 3.4 阶段 4：N2 资源建立

SMF 通过 `Nsmf_PDUSession_CreateSMContext` 的响应把两类信息交给 AMF：

- **N1 SM 信息**：`PDU Session Establishment Accept`，要透传给 UE
- **N2 SM 信息**：gNB 建立资源所需的参数

N2 信息中通常包含：

| 参数 | 说明 |
| --- | --- |
| PDU Session ID | 关联会话 |
| S-NSSAI / DNN | 切片与数据网络 |
| PDU Session AMBR | 会话级上下行最大比特率 |
| QoS Flow 列表 | 每个 Flow 的 QFI、5QI、QoS 参数 |
| CN Tunnel Info | UPF 侧 N3 地址与 UL TEID |
| UE IP 地址 | 下行匹配和空口配置需要 |

AMF 向 gNB 发送 NGAP 的 **PDU Session Resource Setup Request**，携带 NAS Accept 和 N2 信息。gNB 与 UE 通过 RRC Reconfiguration 建立 DRB/QoS Flow，然后向 AMF 返回 **PDU Session Resource Setup Response**，里面带着 **AN Tunnel Info**（gNB 的 N3 IP + DL TEID）。

### 3.5 阶段 5：下行隧道闭环

AMF 把 AN Tunnel Info 通过 `Nsmf_PDUSession_UpdateSMContext` 交给 SMF。SMF 再发 **N4 Session Modification Request**，更新下行 FAR 的「外层头创建」参数：目的 IP 指向 gNB，目的 TEID 是 gNB 分配的 DL TEID。

只有这一步完成后，**下行 GTP-U 流量才能真正到达 gNB**。很多「上行通、下行不通」的问题，根因就在这里。

## 四、规则与隧道关系

```mermaid
flowchart LR
  PDR["PDR<br/>匹配报文"] --> FAR["FAR<br/>FORWARD / DROP / BUFFER"]
  PDR --> QER["QER<br/>QFI / MBR / GBR"]
  PDR --> URR["URR<br/>流量与时长统计"]
  FAR --> OUT["外层封装<br/>GTP-U + 目的 TEID + 目的 IP"]
```

### 方向与标识

| 方向 | PDR 源接口 | 本地 F-TEID | FAR 动作 | 外层封装 |
| --- | --- | --- | --- | --- |
| 上行 UL | Access（N3） | UPF 的 UL TEID | 转发到 Core（N6） | 解封装后按普通 IP 转发 |
| 下行 DL | Core（N6） | 无（按 UE IP/SDF 匹配） | 转发到 Access（N3） | GTP-U，目的为 gNB 的 DL TEID/IP |

**记忆口诀**：

- **UL TEID 由 UPF 分配**，gNB 发送时填写
- **DL TEID 由 gNB 分配**，UPF 发送时填写
- **PDU Session ID 由 UE 分配**，只在同一 UE 内唯一
- **QFI 标识 QoS Flow**，不是 5QI，也不是 DRB ID

## 五、常见失败与排障

| 阶段 | 典型现象 | 排查方向 |
| --- | --- | --- |
| N1 | UE 收到 PDU Session Establishment Reject | DNN 未签约、切片不允许、资源不足、二次鉴权失败；看 5GSM cause |
| N11 | AMF 等待 SMF 响应超时 | SMF 不可达、NRF 发现失败、SMF 会话创建内部错误 |
| N4 | UPF 无 N4 会话 / 返回失败 | PFCP 请求 IE 错误、TEID/UE IP 冲突、UPF 资源不足、SEID 不匹配 |
| N2 | gNB 返回 Resource Setup Response 但含失败列表 | 空口资源不足、QoS 不支持、gNB 配置问题 |
| N4 修改 | 上行通、下行不通 | 下行 FAR 未更新、外层头参数错误、gNB 未收到下行包 |
| 用户面 | 隧道存在但丢包 | TEID 不匹配、路由不可达、MTU 问题、QER 丢包 |

常见 5GSM 拒绝原因包括：`Missing or unknown DNN`、`Insufficient resources`、`User authentication or authorization failed`、`Request rejected, unspecified` 等。排查时先看 **cause**，再沿着 `PDU Session ID` 串起 N1/N2/N4/N11 的记录。

## 六、开发视角：状态与幂等

在 SMF 中，一个 PDU 会话通常维护「SM 上下文状态机」：

```text
ACTIVE（初始） → PDU_SESSION_ESTABLISHMENT_PENDING → PDU_SESSION_ACTIVE
                                   ↘ 失败回滚 → 释放 N4 / 清理上下文
```

需要重点处理：

- **重传与幂等**：同一 `SUPI + PDU Session ID` 的重复请求要返回一致结果，不能重复创建会话
- **失败回滚**：N4 已建立但 N2 失败时，要删除 N4 会话并释放资源
- **超时**：N4 请求、N11 服务调用、等待 AN Tunnel Info 都要有超时和重试策略
- **状态一致性**：SMF 重启后通过 N4 Association/Heartbeat 和 UDM 数据恢复或清理状态

## 常见误区

::: warning 易错点
- **N1 SM 容器不是独立接口消息**：它被装在 `UL NAS Transport` / N2 消息里传递。
- **PDU Session ID 不是全局唯一**：跨网元定位会话要结合 SUPI、SEID、F-TEID。
- **N4 会话建立成功 ≠ 用户面打通**：还要等 N2 资源建立和下行 FAR 更新。
- **SMF 不转发报文**：它只下发规则；真正的 GTP-U 封装和转发在 UPF。
:::

## 自测题

<details>
<summary>1. DNN 和 S-NSSAI 在 PDU 会话建立请求的哪一层？</summary>
<p>它们在 5GMM 的 UL NAS Transport 中，与 N1 SM container 并列携带；5GSM 的 PDU Session Establishment Request 主要携带 PDU session ID、PDU session type、SSC mode、5GSM capability、PCO 等。</p>
</details>

<details>
<summary>2. 为什么 N4 会话需要一次「修改」才能通下行？</summary>
<p>N4 Session Establishment 时还不知道 gNB 的下行 TEID；等 gNB 在 N2 PDU Session Resource Setup Response 中返回 AN Tunnel Info 后，SMF 必须通过 N4 Session Modification 把下行 FAR 的外层封装目的更新为 gNB 的 TEID 和 IP。</p>
</details>

<details>
<summary>3. 上行和下行 GTP-U 隧道分别由谁分配 TEID？</summary>
<p>上行由 UPF 分配（CN Tunnel Info），下行由 gNB 分配（AN Tunnel Info）；接收端分配 TEID。</p>
</details>

<details>
<summary>4. N4 中 PDR 和 FAR 是什么关系？</summary>
<p>PDR 负责「匹配」，通过 FAR ID 关联到 FAR；FAR 负责「动作」。同一个 PDR 还可以关联 QER 做 QoS 执行、关联 URR 做统计。</p>
</details>

## 规范与延伸阅读

- 3GPP TS 23.502 §4.3.2.2.2：UE Requested PDU Session Establishment
- 3GPP TS 23.501：PDU Session、QoS 模型与 SSC mode
- 3GPP TS 24.501：5GSM 会话管理消息
- 3GPP TS 29.244：PFCP 与 N4 规则
- 3GPP TS 38.413：N2 PDU Session Resource Setup

上一课：[第 4 课：注册流程](/lessons/04-registration) ｜ 下一课：[第 6 课：服务请求与寻呼](/lessons/06-service-request-paging)
