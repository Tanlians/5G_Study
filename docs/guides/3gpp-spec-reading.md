---
title: 3GPP 规范阅读指南
description: 面对几百页的 3GPP 规范，如何快速找到自己需要的那一章：规范地图、阅读顺序、IE 表读法与常见误区。
---

# 3GPP 规范阅读指南

> 5G 核心网开发绕不开 3GPP 规范，但没人需要从第一页读到最后一页。**先建立「哪类问题看哪本规范」的地图，再按任务抽取章节**，效率会高很多。

## 一、先看规范编号：同一件事分三层

3GPP 规范大致可以按阶段理解：

| 阶段 | 关注什么 | 典型系列 | 例子 |
| --- | --- | --- | --- |
| **Stage 1** | 业务需求与能力 | TS 22.xxx | 5G 业务需求 |
| **Stage 2** | 系统架构与端到端流程 | TS 23.xxx | TS 23.501、TS 23.502 |
| **Stage 3** | 协议消息、编码与接口细节 | TS 24.xxx、TS 29.xxx、TS 38.xxx 等 | TS 24.501、TS 29.244、TS 38.413 |

对应到开发中的问题：

- 「这个流程分几步、每个网元做什么？」→ 看 **Stage 2**（TS 23.502）
- 「这个 IE 在线路上怎么编码、有没有这个字段？」→ 看 **Stage 3**（如 TS 24.501 / TS 38.413 / TS 29.244）
- 「SBI 的 REST API、JSON 字段和状态码是什么？」→ 看 **TS 29.5xx** 及其 OpenAPI 定义

### 版本号怎么读

例如 `17.8.0`：

- 第一位 `17`：Release 17
- 第二位 `8`：该 Release 下的技术版本
- 第三位 `0`：编辑修订

**排查问题前先确认项目使用的 Release**，例如 Rel-15 与 Rel-17 在切片、定时器、流程分支上可能有差异。

## 二、5GC 核心规范地图

| 主题 | 规范 | 内容 | 什么时候读 |
| --- | --- | --- | --- |
| 系统架构 | **TS 23.501** | 5GS 架构、网元职责、参考点、切片、QoS、漫游 | 入门全景、理解概念 |
| 端到端流程 | **TS 23.502** | 注册、PDU 会话、切换、寻呼、互操作等流程 | 实现流程前必读 |
| 策略与计费 | TS 23.503 | PCC 框架、策略与计费控制 | 接触 PCF/CHF 时 |
| NAS 协议 | **TS 24.501** | 5GMM / 5GSM 消息、IE、状态机、定时器 | 写 AMF/SMF 的 NAS 处理时 |
| NGAP | **TS 38.413** | N2 接口流程、消息、ASN.1 IE | 写 AMF 或对接 gNB 时 |
| RRC | TS 38.331 | 空口 RRC 协议 | 需要理解空口配合时（非核心网重点） |
| PFCP | **TS 29.244** | N4 会话、规则与 IE | 写 SMF 的 N4 或 UPF 时 |
| GTP-U | **TS 29.281** | N3/N9 用户面隧道封装 | 写 UPF/NGGW 数据面时 |
| GTPv2-C | TS 29.274 | 4G/5G 互操作的控制面隧道协议 | 做 N26、4G/5G 互操作时 |
| SBA 基础 | TS 29.500 / 29.501 | SBI 技术实现、服务定义原则 | 实现/对接 SBI 时 |
| SBI 服务 | TS 29.502（Nsmf）、29.503（Nudm）、29.510（NRF）、29.518（Namf）、29.512（Npcf 会话策略） | 各 NF 的服务操作、请求/响应模型 | 调用具体服务时 |
| 安全 | TS 33.501 | 鉴权、密钥体系、安全流程 | 理解注册与安全时 |
| 4G 参考 | TS 23.401 / TS 23.402 | EPC 架构、非 3GPP 接入 | 做 4G/5G 互操作时 |

> 表中 TS 29.5xx 的标题分别是 Session Management Services、Unified Data Management Services、Network Function Repository Services、Access and Mobility Management Services、Session Management Policy Control Service。

## 三、去哪里找规范

常用入口：

1. **3GPP 规范状态页**：`https://www.3gpp.org/DynaReport/23501.htm`
   - 把规范号的点去掉即可，例如 TS 23.501 → `23501.htm`
   - 可以查看各 Release 的版本、状态和变更
2. **3GPP 规范归档**：`https://www.3gpp.org/ftp/Specs/archive/`
   - 按系列目录查找，例如 `23_series/23.501/`
   - 原始文件常见 `.zip` 包，里面可能是 `.doc` / `.docx`
3. **ETSI 发布的 PDF**：ETSI 会将 3GPP 规范转成 PDF，路径类似 `etsi_ts/123500_123599/123501/`
   - 阅读体验通常比 `.doc` 好
   - 注意核对版本号是否与 3GPP 状态页一致

**建议**：日常查流程用浏览器搜章节号（例如 “TS 23.502 4.3.2.2”），但最终以官方下载的 PDF/文档为准，避免引用过时或二次转述的内容。

## 四、按任务决定阅读顺序

### 场景 A：第一次了解 5GC

1. TS 23.501 第 4 章：架构、网元与参考点
2. TS 23.502 第 4 章：注册与 PDU 会话等主要流程
3. 边读边画出自己的「网元—接口—协议」图

### 场景 B：实现注册流程

1. **TS 23.502**：Registration procedure（端到端步骤）
2. **TS 24.501**：5GMM 注册流程、Registration Request/Accept 的 IE 与状态机
3. **TS 38.413**：Initial UE Message、NAS 传输等 NGAP 过程
4. **TS 33.501**：鉴权与 NAS 安全
5. 需要调用 SBI 时：TS 29.518（Namf）、TS 29.503（Nudm）等

### 场景 C：实现 PDU 会话建立

1. **TS 23.502**：UE Requested PDU Session Establishment
2. **TS 24.501**：5GSM 会话管理消息与 IE
3. **TS 29.244**：PFCP 规则与会话管理
4. **TS 38.413**：N2 PDU Session Resource Setup
5. **TS 29.502**：Nsmf_PDUSession 服务操作

### 场景 D：UPF / 数据面开发

1. **TS 29.244**：PDR/FAR/QER/URR、会话生命周期
2. **TS 29.281**：GTP-U 头部、扩展头、隧道处理
3. **TS 23.501**：PDU 会话、QoS 模型
4. 按需回看 TS 23.502 的会话流程，理解规则什么时候下发

### 场景 E：对接 SBI / NRF

1. **TS 29.500 / 29.501**：SBI 技术实现与服务定义原则
2. **TS 29.510**：NF Profile、服务注册与发现
3. 具体服务的 TS 29.5xx：URI、方法、请求/响应 JSON、状态码
4. 查看规范附带的 OpenAPI YAML，生成或校验客户端/服务端模型

## 五、一条流程怎么读

以 TS 23.502 里的流程为例，建议按下面顺序：

1. **读图前的说明**：确认前提条件（漫游/非漫游、3GPP/非 3GPP 接入、是否有中间 UPF）
2. **看步骤列表**：区分必选步骤与条件步骤（conditional），标出触发条件
3. **标出参与网元与接口**：每一步是谁发给谁、走 N1/N2/N4/SBI 哪条路
4. **记录服务操作或消息名**：例如 `Nsmf_PDUSession_CreateSMContext`、`N2 PDU Session Resource Setup`
5. **查 Stage 3 细节**：到 24.501/38.413/29.244 查消息结构和 IE
6. **关注异常分支**：拒绝、超时、失败回滚；这些才是代码里最容易漏的部分
7. **对照 Release 与实现说明**：确认项目支持的特性开关和厂商差异

可以把结果整理成一张表：

| 步骤 | 发送方 → 接收方 | 接口/协议 | 消息或服务操作 | 关键 IE / 参数 | 失败处理 |
| --- | --- | --- | --- | --- | --- |
| 1 | UE → AMF | N1 / NAS（经 N2） | Registration Request | SUCI/5G-GUTI、registration type、NSSAI | Reject + cause |
| 2 | AMF → SMF | N11 / SBI | CreateSMContext | SUPI、DNN、S-NSSAI、PDU session ID | 返回错误 / 超时 |

## 六、读懂 IE 表

Stage 3 规范里的 IE 表常见列：

| 列 | 含义 |
| --- | --- |
| **IE / Group Name** | 字段名；Grouped IE 下面会缩进列出子 IE |
| **Presence** | `M` 必选、`O` 可选、`C` 条件必选（条件写在说明里） |
| **IE Type and Reference** | 编码类型或引用的其他 IE |
| **Length** | 固定/可变长度 |
| **Criticality**（NGAP 等） | `reject` / `ignore` / `notify`：收到不理解或缺失的 IE 时如何处理 |
| **Semantics Description** | 字段语义与取值说明 |

读 IE 表时重点看：

- **Presence = C 的条件**：条件不满足时字段是否存在，直接决定编码/解码分支
- **Criticality**：实现 NGAP 时不能忽略，否则对端发来扩展 IE 可能被错误拒绝
- **取值范围与单位**：例如定时器单位、QoS 参数单位、位宽
- **嵌套层级**：Grouped IE 内部还有子 IE，别只看最外层

对于 SBI 的 JSON 模型，重点看：

- HTTP 方法、URI 模板与路径参数
- 请求体/响应体的必填字段与枚举值
- 成功状态码（200/201/204）与错误状态码、ProblemDetails 内容
- 规范附带的 OpenAPI 文件通常比正文表格更适合直接生成代码

## 七、常见误区

::: warning 读规范时最容易踩的坑
- **拿 Stage 2 当 wire format**：TS 23.502 告诉你流程步骤，具体字节编码在 Stage 3。
- **忽略 Release 差异**：Rel-15 和 Rel-17/18 的流程、IE、定时器可能不同。
- **把条件步骤当必选**：很多流程分支取决于漫游、切片、UPF 部署、能力协商。
- **把 4G 术语直接套到 5G**：PDN → PDU Session、MME → AMF、HSS → UDM/UDR 不是简单改名。
- **只看正常流程**：失败原因、定时器、重传和回滚往往才是实现难点。
- **忽视 OpenAPI**：SBI 的字段定义、状态码以规范和 OpenAPI 为准，不要凭经验猜。
:::

## 八、练习

1. 在 TS 23.502 中找到 PDU 会话建立流程，列出哪些步骤是条件步骤以及各自条件。
2. 在 TS 24.501 中找到 `Registration Request` 的 IE 表，确认每个 IE 的 Presence 与编码类型。
3. 在 TS 29.244 中找到 `Create PDR` 的 Grouped IE 结构，画出 PDR → FAR/QER/URR 的关联关系。
4. 打开 TS 29.510 的 OpenAPI 定义，找到 NF Discovery 的请求 URI 和查询参数。

## 常用链接

- 3GPP 官网：<https://www.3gpp.org/>
- 3GPP 规范归档：<https://www.3gpp.org/ftp/Specs/archive/>
- TS 23.501：<https://www.3gpp.org/DynaReport/23501.htm>
- TS 23.502：<https://www.3gpp.org/DynaReport/23502.htm>
- TS 24.501：<https://www.3gpp.org/DynaReport/24501.htm>
- TS 38.413：<https://www.3gpp.org/DynaReport/38413.htm>
- TS 29.244：<https://www.3gpp.org/DynaReport/29244.htm>
- TS 29.281：<https://www.3gpp.org/DynaReport/29281.htm>

上一页：[实战：注册与 PDU 会话抓包分析](/guides/signaling-pcap) ｜ 下一页：[实战：GTP-C / GTP-U 代理排障手册](/guides/gtpc-gtpu-proxy)
