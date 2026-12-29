---
title: 第 4 课：注册流程（Registration）
description: 从 UE 发起注册到 AMF 下发 Registration Accept，逐个阶段拆解 5G 初始注册流程中的消息、网元协作与关键字段。
---

# 第 4 课：注册流程（Registration）

> **一句话概括**：注册流程解决四件事——**让网络认识 UE、验证 UE 的身份、建立安全通道、告诉 UE「你可以用哪些网络能力」**。

## 学习目标

- 说出注册流程中 UE、RAN、AMF、AUSF、UDM、PCF 的协作顺序
- 区分四种注册类型，理解 5G-GUTI 在其中的作用
- 看懂 Registration Request / Accept 等核心 NAS 消息的关键 IE
- 知道 AMF 开发中最容易出错的点：身份解析、安全模式、NSSAI、Registration Complete

## 前置知识

- [第 1 课：5GC 全景与演进](/lessons/01-5gc-overview)
- [第 2 课：5GC 网元与接口总览](/lessons/02-nf-interfaces)

## 一、注册类型

UE 通过 Registration Request 中的 **5GS registration type** 字段表明本次注册的目的：

| 类型 | 触发场景 | 关键特征 |
| --- | --- | --- |
| **Initial Registration** | UE 开机、首次入网 | 携带 SUCI（或已有 5G-GUTI），需要鉴权和安全建立 |
| **Mobility Registration Update** | 移动导致 TAI 不在已注册列表内、能力变化等 | 通常携带 5G-GUTI，减少空口身份暴露 |
| **Periodic Registration Update** | 周期性注册定时器（如 T3512）超时 | 维持网络侧可达性，类似「保活」 |
| **Emergency Registration** | 紧急业务 | 可先建立有限服务；是否鉴权取决于网络策略与场景 |

> 图中展示的是最典型的 **Initial Registration** 主路径，并省略了 AMF 重选、切片二次鉴权、拥塞控制等条件分支。

## 二、端到端时序

```mermaid
sequenceDiagram
    autonumber
    participant UE
    participant RAN as NG-RAN
    participant AMF
    participant AUSF
    participant UDM

    UE->>RAN: RRC 建立完成 +<br/>Registration Request
    RAN->>AMF: N2 Initial UE Message<br/>(NAS + RAN UE NGAP ID)
    opt 无法解析出 SUPI
        AMF->>UE: Identity Request (SUCI)
        UE->>AMF: Identity Response (SUCI)
    end

    AMF->>AUSF: Nausf_UEAuthentication_<br/>Authenticate Request
    AUSF->>UDM: Nudm_UEAuthentication_Get<br/>Request
    UDM-->>AUSF: 鉴权向量 / 鉴权数据
    AUSF-->>AMF: 鉴权挑战
    AMF->>UE: Authentication Request
    UE->>AMF: Authentication Response
    AMF->>AUSF: 确认鉴权结果
    AUSF->>UDM: 登记鉴权结果

    AMF->>UE: NAS Security Mode Command
    UE->>AMF: NAS Security Mode Complete

    AMF->>UDM: Nudm_UECM_Registration 与 Nudm_SDM_Get
    UDM-->>AMF: 签约数据
    Note over AMF: 按需与 PCF 建立接入与移动性策略关联

    AMF->>RAN: N2 下行消息<br/>(Registration Accept)
    RAN->>UE: Registration Accept
    opt 网络分配了新的 5G-GUTI
        UE->>AMF: Registration Complete
    end
```

> 实际实现中，Registration Accept 可能通过 `DownlinkNASTransport` 下发，也可能随 `InitialContextSetupRequest` 一起携带，取决于当时是否需要建立 UE 上下文/用户面资源。图中省略了 AMF 与 PCF 建立接入与移动性策略关联的可选步骤（`Npcf_AMPolicyControl_Create`）。

## 三、逐阶段拆解

### 3.1 阶段 1：UE 发起注册请求

UE 与 RAN 建立 RRC 连接后，在 RRC 消息中携带 NAS 的 **Registration Request**。核心 IE：

| IE | 作用 | 开发关注点 |
| --- | --- | --- |
| **5GS registration type** | 初始 / 移动性更新 / 周期性更新 / 紧急注册 | 决定 AMF 后续分支；还有 Follow-on Request 等标志位 |
| **5GS mobile identity** | SUCI 或 5G-GUTI | 初始注册常用 SUCI；重注册常用 5G-GUTI |
| **NAS key set identifier** | 指示已有安全上下文 | 与当前 KAMF 对应；无上下文时设为无有效密钥 |
| **5GMM capability** | 终端的 5GMM 能力（如 S1 mode、LPP、5G-SRVCC 支持等） | 与网络能力/签约配合，影响互操作与功能开关 |
| **Requested NSSAI** | UE 希望使用的切片 | 与签约 NSSAI 对比，决定 Allowed / Rejected NSSAI |
| **Last visited TAI** | 上次注册的跟踪区 | 辅助移动性管理与位置更新判断 |

RAN 收到后，根据 **Requested NSSAI、GUAMI（来自 5G-GUTI）、负载** 等信息选择 AMF，然后通过 NGAP 的 **Initial UE Message** 把 NAS 消息和 **RAN UE NGAP ID** 发给 AMF。

### 3.2 阶段 2：身份识别

- 如果 AMF 能从 5G-GUTI 找到 UE 上下文，就能直接得到 SUPI。
- 如果 UE 提供的是 SUCI，或者 5G-GUTI 指向的 AMF 无法解析 SUPI，AMF 可能需要发起 **Identity Request** 请求 UE 上报 SUCI。
- SUCI 是 SUPI 的隐藏形式，用于避免永久身份在空口明文传输。AMF 可以解密（取决于部署与归属网络策略），也可能需要归属网络 UDM 解析。

> **开发提醒**：不要假设 Registration Request 里一定直接有 SUPI。AMF 侧通常需要维护「临时身份 → 永久身份」的映射，并处理无法解析、跨 AMF 等情况。

### 3.3 阶段 3：鉴权

AMF 根据 SUPI 的归属网络选择 AUSF，触发鉴权流程：

1. AMF → AUSF：`Nausf_UEAuthentication_Authenticate Request`
2. AUSF → UDM：`Nudm_UEAuthentication_Get Request`，获取鉴权向量或鉴权数据
3. AMF ↔ UE：通过 NAS 的 `Authentication Request` / `Authentication Response` 完成挑战-响应
4. AMF → AUSF：提交 UE 的响应，AUSF 验证并确认
5. AUSF → UDM：登记鉴权结果

5G 支持 **5G-AKA** 和 **EAP-AKA'** 两种主鉴权方法。鉴权成功后，AUSF 产生锚点密钥并交给 AMF，AMF 派生出 **KAMF**，用于后续 NAS 安全。

### 3.4 阶段 4：NAS 安全模式

鉴权成功后，AMF 与 UE 建立 NAS 安全上下文：

- **Security Mode Command**：AMF 下发选定的 NAS 完整性/加密算法、重放的 UE 安全能力等
- **Security Mode Complete**：UE 确认算法并返回安全能力

完成后，后续 NAS 消息使用协商好的算法做完整性保护和加密。**Registration Accept 中的敏感字段（如新分配的 5G-GUTI）依赖这层加密保护。**

### 3.5 阶段 5：登记与签约数据

AMF 与 UDM 交互，完成两件事：

- **注册 AMF**：`Nudm_UECM_Registration`，让 UDM 记录当前为 UE 服务的 AMF，并保存 5G-GUTI 等信息
- **获取签约数据**：`Nudm_SDM_Get` / `Nudm_SDM_Subscribe`，拿到切片、签约 AMBR、区域限制等信息；需要时还可以通过 Identity Request 获取 PEI

之后 AMF 与 PCF 建立接入与移动性策略关联（`Npcf_AMPolicyControl_Create`），获取策略信息。紧急注册或受限服务场景下，这些步骤可能被裁剪。

### 3.6 阶段 6：Registration Accept 与 Complete

AMF 向 UE 下发 **Registration Accept**，常见 IE：

| IE | 说明 |
| --- | --- |
| **5G-GUTI** | AMF 分配的新临时身份；UE 收到后应保存 |
| **5GS registration result** | 注册结果（3GPP 接入 / 非 3GPP 接入是否已注册） |
| **TAI list** | 允许的跟踪区列表，用于判断后续是否需要移动性注册更新 |
| **Allowed NSSAI / Rejected NSSAI** | 本次允许/拒绝的切片及拒绝原因 |
| **Configured NSSAI** | 网络为 UE 配置的切片信息 |
| **Network slicing indication** | 切片相关指示（如 NSSAA 是否需要进行） |
| **PDU session status** | 现存的 PDU 会话状态，帮助 UE 与网络同步 |
| **MICO indication / Service area list / LADN info** | 省电模式、服务区域限制、LADN 等可选能力 |

如果 Registration Accept 中分配了新的 5G-GUTI，UE 需要回复 **Registration Complete** 进行确认；如果没有分配新 GUTI，UE 可以不发送 Registration Complete。

## 四、AMF 侧上下文里有什么

开发 AMF 时，UE 上下文通常至少需要保存：

| 数据 | 用途 |
| --- | --- |
| SUPI / SUCI 映射 | 身份识别与后续查询 |
| 5G-GUTI | 临时身份分配与重注册 |
| AMF UE NGAP ID / RAN UE NGAP ID | N2 接口定位 UE 上下文 |
| RM 状态（RM-DEREGISTERED / RM-REGISTERED） | 注册状态机 |
| CM 状态（CM-IDLE / CM-CONNECTED） | 连接管理状态机 |
| NAS 安全上下文 | 加密/完整性保护、ngKSI |
| Allowed NSSAI、TAI list | 切片与移动性管理 |
| 当前 AMF / 服务 PLMN 信息 | 漫游、AMF 重选与上下文转移 |
| 可达性 / 寻呼信息 | 后续服务请求与寻呼 |

## 五、常见失败原因与排障提示

| 现象 | 可能原因 |
| --- | --- |
| 没有 Registration Accept | 鉴权失败、NAS 安全模式失败、UDM 签约查询失败、PCF 策略建立失败 |
| UE 收到 Registration Accept 但不发 Complete | 新 5G-GUTI 未正确编码/保存、UE 侧校验失败 |
| Registration Reject 携带 5GMM cause | 如 `#3 Illegal UE`、`#6 Illegal ME`、`#7 5GS services not allowed`、`#11 PLMN not allowed`、`#12 Tracking area not allowed` |
| 注册成功但业务不可用 | 切片被拒、会话未建立、DNN 未签约、Allowed NSSAI 与 UE 期望不一致 |
| AMF 重选后注册失败 | N14 上下文转移异常、临时身份解析失败、NSSAI 不匹配 |

## 六、开发视角：一次注册在代码里怎么走

可以按下面的状态流转理解 AMF 的处理逻辑：

```text
收到 Initial UE Message
  → 解析 NGAP / 取出 NAS-PDU
  → 解析 Registration Request
  → 查找或创建 UE 上下文
  → 必要时请求 SUCI
  → 选择 AUSF / 发起鉴权
  → 派生 KAMF / 执行 NAS SMC
  → UDM 注册 + 获取签约
  → 建立 AM 策略关联
  → 构造 Registration Accept
  → 下发 N2 消息并等待 Registration Complete
```

实现时重点处理：**消息重传与幂等、定时器管理、失败回滚（鉴权失败不能留下「已注册」状态）、安全上下文与 UE 上下文的一致性**。

## 常见误区

::: warning 不要想当然
- **5G-GUTI 不是永久身份**：它由 AMF 分配，可能随注册更新；永久身份是 SUPI。
- **鉴权完成不等于 NAS 安全建立**：还需要 Security Mode Command/Complete 协商算法。
- **Registration Accept 不等于结束**：分配了新 5G-GUTI 时，要等 UE 的 Registration Complete。
- **切片被拒不一定导致整个注册被拒**：被拒的切片会放在 Rejected NSSAI 中，UE 仍可能以其余 Allowed NSSAI 完成注册。
:::

## 自测题

<details>
<summary>1. 初始注册时 UE 通常用什么身份发起请求？为什么？</summary>
<p>通常携带 SUCI（或此前分配的 5G-GUTI）。SUCI 是 SUPI 的隐藏形式，避免永久身份在空口明文暴露；使用 5G-GUTI 也能减少身份暴露。</p>
</details>

<details>
<summary>2. 注册流程中 AUSF 和 UDM 分别做什么？</summary>
<p>UDM 提供鉴权数据/向量和签约数据；AUSF 负责鉴权服务，验证 UE 的响应、与 UDM 交互并生成锚点密钥交给 AMF。</p>
</details>

<details>
<summary>3. 什么时候 UE 需要发送 Registration Complete？</summary>
<p>当 Registration Accept 中分配了新的 5G-GUTI 时，UE 需要发送 Registration Complete 确认。没有分配新 5G-GUTI 时可以不发送。</p>
</details>

<details>
<summary>4. AMF 重选（reallocation）可能发生在注册的哪个阶段？</summary>
<p>通常发生在初始阶段：gNB 先把请求发给一个 AMF，但该 AMF 无法服务 UE 的切片或位置等，于是通过 N14 将 UE 上下文转给目标 AMF，由目标 AMF 继续注册流程。</p>
</details>

## 规范与延伸阅读

- 3GPP TS 23.502 §4.2.2.2：Registration procedures
- 3GPP TS 24.501 §5.5：5GMM registration procedure
- 3GPP TS 33.501：Authentication and key management
- 3GPP TS 38.413：NGAP 的 Initial UE Message、NAS 传输等过程

上一课：[第 3 课：SBA 与 5G 协议栈](/lessons/03-sba-protocol-stack) ｜ 下一课：[第 5 课：PDU 会话建立](/lessons/05-pdu-session)
