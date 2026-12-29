---
title: 实战：注册与 PDU 会话抓包分析
description: 用 Wireshark 和 tcpdump 走一遍 5G 初始注册与 PDU 会话建立，把课程里的时序图对应到真实报文。
---

# 实战：注册与 PDU 会话抓包分析

> 读完 [第 4 课：注册流程](/lessons/04-registration) 和 [第 5 课：PDU 会话建立](/lessons/05-pdu-session) 后，最好的巩固方式就是抓一次包：**在 Wireshark 里亲眼看到 NGAP、NAS、PFCP、GTP-U 如何配合**。

## 学习目标

- 知道在哪些接口、哪些节点上抓包，能看到什么、看不到什么
- 用 Wireshark 过滤器快速定位注册流程和 PDU 会话流程的关键报文
- 把 5G-GUTI、SUCI、PDU Session ID、TEID 等字段与协议消息对应起来
- 根据抓包现象判断问题大致出在 N1、N2、N4 还是用户面

::: warning 抓包合规提醒
请在**你有权限的实验网、测试环境或受控网络**中抓包。生产环境报文可能包含用户身份（SUPI/SUCI）、IP、位置等敏感信息；抓包文件和 TLS 密钥要按公司保密要求保管，对外分享前先脱敏。
:::

## 一、先选对抓包点

5G 信令分散在多个接口上，先明确「我要看什么」：

| 要看的对象 | 抓包位置 | 典型过滤器 | 能看到 | 看不到 / 注意 |
| --- | --- | --- | --- | --- |
| N2 信令 | gNB ↔ AMF 的 SCTP 链路 | `sctp`、`ngap` | NGAP 消息、内嵌的 NAS-PDU | 安全模式建立后的 NAS 明文（除非配置解密） |
| N1 NAS | 通常从 N2 抓包中解析 | `nas-5gs` | 注册/鉴权/会话管理 NAS 消息 | N2 上只能看到透传的 NAS，需展开 NAS-PDU |
| N4 控制 | SMF ↔ UPF 的 UDP 链路 | `udp.port == 8805`、`pfcp` | PFCP 会话建立/修改/删除、TEID、规则 | 不承载业务报文 |
| N3 用户面 | gNB ↔ UPF 的链路 | `udp.port == 2152`、`gtp` | GTP-U 封装、TEID、QFI、业务报文 | DPDK 用户态网卡可能绕过内核，需要镜像/专用抓包方式 |
| N11 / N8 等 SBI | SMF/AMF 所在节点的业务网口 | `http2`（明文时） | HTTP/2 请求响应（如 CreateSMContext） | 若启用 TLS，需要密钥才能解密 |
| 空口 | gNB/UE 侧跟踪或空口抓包 | 取决于工具 | RRC、NAS 部分消息 | 需要专门设备，通常不在核心网开发常规范围内 |

**抓包点选择的三个原则**：

1. **尽量抓两端或关键一跳**：例如同时抓 N2 和 N4，便于对照时间线。
2. **注意抓包点看到的 NAS 是否已加密**：安全模式完成后，NAS 消息会加密。
3. **N3 和 N4 是不同接口**：不要在 N4 里找用户面报文，也不要在 N3 里找 PFCP。

## 二、抓包命令

### 2.1 按接口抓包

在 Linux 测试环境中，可以用 `tcpdump` 保存完整报文：

```bash
# N2：gNB ↔ AMF（SCTP，常见端口 38412）
sudo tcpdump -i any -s 0 -w n2_reg.pcap 'sctp port 38412'

# N4：SMF ↔ UPF（PFCP，UDP 8805）
sudo tcpdump -i any -s 0 -w n4_pdu.pcap 'udp port 8805'

# N3：gNB ↔ UPF（GTP-U，UDP 2152）
sudo tcpdump -i any -s 0 -w n3_user.pcap 'udp port 2152'

# SBI：示例端口 8080，实际以部署配置为准
sudo tcpdump -i any -s 0 -w sbi.pcap 'tcp port 8080'
```

- `-s 0`：抓完整报文，避免截断后无法解码
- `-i any`：抓所有网卡；多网卡/多网络命名空间环境建议在每个相关接口分别抓
- 如果节点在容器或虚拟机中，在对应网络命名空间/虚拟网卡上抓，或在上联交换机做端口镜像
- **DPDK 用户态网卡**：内核 `tcpdump` 看不到 DPDK 接管的流量，需要使用端口镜像到普通网卡，或使用 DPDK 抓包工具（如 `dpdk-pdump` / `dpdk-dumpcap`，取决于环境）

### 2.2 快速确认文件

```bash
capinfos n2_reg.pcap       # 查看包数、时长
tshark -r n2_reg.pcap -Y "ngap" -c 5
```

## 三、用 Wireshark 走一遍注册流程

打开 `n2_reg.pcap`，在显示过滤器里输入 `ngap`（或 `ngap || nas-5gs`）。

### 第 1 步：找到 Initial UE Message

在 NGAP 里找到 **InitialUEMessage** 过程。展开关键字段：

| 字段 | 关注点 |
| --- | --- |
| RAN UE NGAP ID | gNB 为这次 N2 关联分配的标识 |
| NAS-PDU | 里面是 Registration Request（展开为 NAS-5GS） |
| User Location Information | 当前小区/跟踪区信息 |
| RRC Establishment Cause | 建立原因（如 mo-Signalling） |

继续展开 `NAS-PDU` 中的 **Registration Request**：

- **5GS registration type**：初始注册还是移动性/周期性更新
- **5GS mobile identity**：是 SUCI 还是 5G-GUTI
- **Requested NSSAI**：UE 请求的切片
- **NAS key set identifier**：是否带已有安全上下文

### 第 2 步：身份识别（可选）

如果 AMF 无法从初始身份解析出 SUPI，会看到 **Identity Request / Identity Response**：

- Identity Request 通常请求 SUCI 或 PEI
- Identity Response 返回对应的 5G mobile identity

::: tip 为什么有时看不到这一步
如果 UE 用 5G-GUTI 注册且 AMF 能查到上下文，或者 AMF 能直接解析 SUCI，就可能不需要 Identity Request。
:::

### 第 3 步：鉴权

在 N2 上，鉴权消息装在 `DownlinkNASTransport` / `UplinkNASTransport` 中透传：

1. `Authentication Request`：常见 IE 包括 ngKSI、ABBA、RAND、AUTN 等
2. `Authentication Response`：UE 返回鉴权响应

如果 N2 上看不到 AUSF/UDM，这是正常的：它们是 AMF 背后的 SBI 交互，需要在 N11/N12/N13 所在的 SBI 网口抓 HTTP/2 请求。

### 第 4 步：NAS 安全模式

找到：

- **Security Mode Command**：选定的 NAS 加密/完整性算法、重放的 UE 安全能力
- **Security Mode Complete**：UE 的确认

从这里开始，后续 NAS 消息是加密和完整性保护的。Wireshark 若没有配置 5G NAS 解密密钥，通常只能看到消息类型和外层 NGAP，无法看到内部 IE。可以在 Wireshark 的 NAS-5GS 协议首选项里查找密钥配置入口（不同版本界面略有差异），或在核心网侧开启可读的调试日志与抓包对照。

### 第 5 步：Registration Accept / Complete

在 N2 上找到携带 **Registration Accept** 的下行消息（可能是 `DownlinkNASTransport`，也可能随初始上下文建立请求下发）。如果已解密，重点看：

- 是否分配了新的 **5G-GUTI**
- **5GS registration result**
- **Allowed NSSAI / Rejected NSSAI**
- **TAI list**
- **PDU session status**

如果分配了新 5G-GUTI，继续找 UE 回复的 **Registration Complete**。

## 四、继续走一遍 PDU 会话建立

在同一个测试场景里让 UE 发起数据会话（例如打开浏览器或由测试工具触发），同时观察 N2 和 N4。

### 第 1 步：N2 上的会话请求

在 N2 过滤 `nas-5gs`，找到 **UL NAS Transport**：

- 在 5GMM 层查看：**PDU session ID**、**Request type**、**DNN**、**S-NSSAI**
- 展开 **N1 SM container**：看到 5GSM 的 **PDU Session Establishment Request**
- 查看：PDU session type、SSC mode、5GSM capability、PCO

> 记住分层：DNN/S-NSSAI 在 5GMM 的 `UL NAS Transport` 里；5GSM 的请求在 N1 SM container 里。

### 第 2 步：N4 上的会话建立

打开 `n4_pdu.pcap`，过滤 `pfcp.msg_type == 50 || pfcp.msg_type == 51`（也可以直接过滤 `pfcp`）：

| 报文 | 关键字段 | 对应含义 |
| --- | --- | --- |
| Session Establishment Request | 头部 SEID = 0 | 新会话请求 |
| | F-SEID | SMF（CP）的 SEID 和 IP |
| | Create PDR | 源接口、本地 F-TEID（常为 CHOOSE）、UE IP、QER/URR 关联 |
| | Create FAR | Apply Action、Destination Interface |
| Session Establishment Response | Cause = Request accepted | 会话建立成功 |
| | F-SEID | UPF（UP）的 SEID 和 IP |
| | Created PDR → F-TEID | **UPF 分配的 UL TEID 和 N3 IP**（CN Tunnel Info） |

这里拿到的 TEID/IP，后面会和 N3 的 GTP-U 报文对应上。

### 第 3 步：N2 上的资源建立

回到 N2，找 NGAP 的 **PDU Session Resource Setup Request**：

- 里面包含 N2 SM 信息（QoS Flow 列表、DNN/S-NSSAI、CN Tunnel Info 等）
- 还携带给 UE 的 NAS **PDU Session Establishment Accept**（若已解密）
- 随后是 gNB 返回的 **PDU Session Resource Setup Response**
- Response 中重点找 **AN Tunnel Info**：**gNB 分配的 DL TEID 和 gNB N3 IP**

### 第 4 步：N4 上的下行 FAR 更新

继续在 `n4_pdu.pcap` 里过滤 `pfcp.msg_type == 52 || pfcp.msg_type == 53`：

- Session Modification Request 的头部 SEID 应为 **UP SEID**
- 找到 Update FAR 中的 **Outer Header Creation**：
  - TEID 应等于 N2 响应里的 gNB DL TEID
  - IP 应等于 gNB 的 N3 IP
- 之后是 Session Modification Response

### 第 5 步：在 N3 上验证用户面

在 `n3_user.pcap` 里过滤 `gtp`：

- 上行 GTP-U 报文：目的 TEID 应为 UPF 分配的 UL TEID
- 下行 GTP-U 报文：目的 TEID 应为 gNB 分配的 DL TEID
- QFI 可在 GTP-U 扩展头中查看（若存在）
- 若只看 Echo 报文（GTP-U Echo Request/Response），说明路径存活检查正常，但不代表业务流已经通了

## 五、一页速查：阶段 × 接口 × 过滤器

| 阶段 | 接口 | Wireshark 过滤器 | 核心关注字段 |
| --- | --- | --- | --- |
| 注册请求 | N2 / NAS | `ngap`、`nas-5gs` | registration type、SUCI/5G-GUTI、Requested NSSAI |
| 鉴权 | N2 / NAS | `nas-5gs` | Authentication Request/Response |
| NAS 安全 | N2 / NAS | `nas-5gs` | Security Mode Command/Complete |
| 注册接受 | N2 / NAS | `nas-5gs` | 5G-GUTI、Allowed NSSAI、TAI list |
| 会话请求 | N2 / NAS | `nas-5gs` | PDU session ID、DNN、S-NSSAI、5GSM 请求 |
| N4 建立 | N4 | `pfcp.msg_type == 50 \|\| 51` | F-SEID、Created PDR、CN TEID |
| N2 资源建立 | N2 | `ngap` | PDU Session Resource Setup Request/Response、AN TEID |
| N4 修改 | N4 | `pfcp.msg_type == 52 \|\| 53` | Update FAR、Outer Header Creation |
| 用户面 | N3 | `udp.port == 2152`、`gtp` | UL/DL TEID、QFI |

> 过滤器中的 `||` 在 Wireshark 里表示逻辑或；如果在命令行使用，注意 shell 引号转义。

## 六、用 tshark 批量筛选

```bash
# 列出所有 NGAP 报文
tshark -r n2_reg.pcap -Y "ngap" -T fields -e frame.number -e _ws.col.Protocol -e _ws.col.Info

# 只看 5G NAS
tshark -r n2_reg.pcap -Y "nas-5gs"

# 只看 PFCP 会话建立请求/响应，并展开详情
tshark -r n4_pdu.pcap -Y "pfcp.msg_type == 50 || pfcp.msg_type == 51" -V | less
```

## 七、常见异常与抓包证据

| 现象 | 抓包中看到什么 | 优先排查 |
| --- | --- | --- |
| UE 一直收不到 Registration Accept | 有 Registration Request，但后续无响应或卡在鉴权/SMC | AUSF/UDM 连通性、鉴权向量、NAS 安全算法、SBI 超时 |
| Registration Reject | Accept 变成 Reject，携带 5GMM cause | 看 cause：PLMN/TA 不允许、服务不允许、网络切片不可用等 |
| 注册成功但无法建会话 | UL NAS Transport 有请求，但无 N4 或 N2 响应 | DNN/S-NSSAI 签约、SMF 选择、N4 连通性、UPF 资源 |
| N4 Session Establishment 有请求无响应 | PFCP 请求发出后无 Response | UDP 8805 可达性、PFCP Association 是否建立、防火墙、UPF 是否存活 |
| N4 响应 Cause 拒绝 | Cause 为 Request rejected 等 | IE 编码、F-TEID CHOOSE 支持、资源不足、SEID 不匹配 |
| 上行通、下行不通 | N4 会话建立成功，但没有 Session Modification，或 FAR 未更新 | 检查 gNB AN TEID 是否传到 SMF、下行 FAR 的 TEID/IP |
| 下行报文 TEID 不对 | N3 抓包 TEID 与 gNB 返回值不一致 | N4 修改内容、UPF 流表、SMF 上下文 |
| 注册 Accept 后没有 Complete | 抓不到 Registration Complete | 5G-GUTI 编码、UE 侧处理、定时器 |

## 八、练习

1. 在一份包含 `InitialUEMessage` 的 N2 抓包里，找出 Registration Request 的 `5GS registration type` 和 mobile identity 类型（SUCI 还是 5G-GUTI）。
2. 在 N4 抓包里找到 `Created PDR` 中的 UL TEID，再到 N3 抓包里验证该 TEID 出现在上行 GTP-U 报文中。
3. 人为构造一个「下行 FAR 未更新」的场景（例如阻断 Session Modification），观察 N3 上下行流量的差异。

## 规范与延伸阅读

- 3GPP TS 23.502：注册与 PDU 会话建立流程
- 3GPP TS 38.413：NGAP 消息
- 3GPP TS 24.501：NAS-5GS
- 3GPP TS 29.244：PFCP
- 3GPP TS 29.281：GTP-U

下一步：[3GPP 规范阅读指南](/guides/3gpp-spec-reading)
