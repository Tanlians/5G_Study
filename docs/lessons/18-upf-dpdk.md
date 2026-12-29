---
title: 第 18 课：UPF/NGGW 数据面与 DPDK
description: 从控制规则到高速转发：理解 UPF/NGGW 的数据面流水线、流表设计、DPDK 基础组件与常见性能问题。
---

# 第 18 课：UPF/NGGW 数据面与 DPDK

::: info 本章为知识框架
本章正文正在整理中。下面先给出 UPF/NGGW 数据面的功能范围、DPDK 数据面流水线和工程要点。
:::

## 学习目标

- 列出 UPF/NGGW 在用户面中的主要功能
- 理解 DPDK 的 EAL、lcore、mbuf、mempool、PMD、ring 等基础组件
- 画出报文从收包、TEID 查表、规则匹配到转发的流水线
- 理解控制面与数据面的同步方式，以及常见的性能瓶颈

## UPF/NGGW 的职责

| 功能 | 说明 |
| --- | --- |
| N3 GTP-U 终结 | 解析/封装 GTP-U，按 TEID 找会话与 QoS 信息 |
| 转发 | 上行转发到 N6，下行封装后转发到 gNB；支持 N9（UPF 间） |
| 规则执行 | 按 SMF 下发的 PDR/FAR/QER/URR 匹配与处理报文 |
| QoS | QFI 识别、限速、门控、QoS 统计 |
| 缓存与上报 | UE 空闲时缓存下行数据并上报 Downlink Data Report |
| N4 接入 | 处理 PFCP 会话建立/修改/删除/报告 |
| 异常处理 | 未知 TEID、Echo、ARP/ND、ICMP、分片等 |

> NGGW（下一代网关）在不同产品中含义可能不同，但数据面核心都是「会话/隧道管理 + 高速报文转发」，与 UPF 的工程问题高度相通。

## DPDK 数据面流水线

```text
NIC RX（PMD）
  → mbuf
  → 解析 Ethernet / IP / UDP / GTP-U
  → TEID 查表（UL）或 UE IP / SDF 匹配（DL）
  → PDR 规则匹配
  → FAR：转发 / 丢弃 / 缓存
       ├─ 解封装（UL）
       └─ 封装（DL，填写外层 IP / UDP / TEID）
  → QER（限速/门控/标记）+ URR（计数）
  → NIC TX（PMD）
  → 异常路径：未知 TEID、ARP/ND、ICMP、分片、Echo
```

## DPDK 基础组件

| 组件 | 作用 |
| --- | --- |
| EAL | 初始化环境、CPU 核绑定、内存与设备管理 |
| lcore | 逻辑核，通常一个核绑定一个 worker |
| Hugepages | 大页内存，降低 TLB miss |
| mempool | 固定大小对象池，常用 `rte_mempool` 管理 mbuf |
| mbuf | 报文缓冲区，承载包数据与元数据 |
| ring | 无锁环形队列，用于核间/控制面与数据面通信 |
| PMD | 轮询模式网卡驱动，替代中断收发 |
| RSS / RETA | 网卡按流哈希分发到队列，提升多核扩展性 |
| rte_flow | 流规则卸载（如精确匹配下发到网卡） |
| hash | 流表/会话表查找 |

## 控制面与数据面的协作

- 控制面（SMF 的 N4 消息）把会话规则转换为数据面的流表/会话表
- 数据面 worker 需要**无锁或低开销地读取最新规则**：常见方式包括 RCU、双缓冲、版本号、批量更新消息
- 会话删除/更新时，要避免 worker 使用半更新状态；必要时使用引用计数或延迟释放
- 多 worker 之间避免共享可变状态；按流/会话分片或每核独立表 + 同步

## 开发关注点

| 问题 | 说明 |
| --- | --- |
| 内存池大小 | mbuf 不足会直接丢包；需按 burst、在途报文、队列深度估算 |
| 批量收发 | 一次处理多个包减少函数调用与缓存失效 |
| RSS 不均衡 | 少量大象流或哈希不均导致单核打满 |
| 流表规模与冲突 | TEID/五元组查表的哈希冲突、内存占用与更新频率 |
| 规则一致性 | 控制面修改 FAR/QER 时与数据面转发并发 |
| 卸载与校验 | checksum offload、TSO、VLAN、隧道内层校验和 |
| MTU 与分片 | 隧道封装增加头部，注意路径 MTU 和分片处理 |
| 慢路径 | ARP/ND、分片、异常包不要阻塞快路径 |
| 可观测性 | 每核统计、丢包原因、队列水位、流表命中率 |

## 抓包与调优工具

- 端口镜像到普通网卡后用 Wireshark/tcpdump 分析
- DPDK：`testpmd`、`dpdk-proc-info`、pmd 统计、`dpdk-pdump` 等（取决于环境）
- 系统侧：`perf`、`ethtool -S`、CPU 频率/核隔离、NUMA 绑定

## 规范与参考

- 3GPP TS 29.281：GTP-U
- 3GPP TS 29.244：PFCP 规则
- 3GPP TS 23.501：PDU 会话与 QoS
- DPDK 官方文档：Programmer's Guide、Sample Applications

## 思考题

1. 下行报文同时可能按 TEID 和 UE IP 匹配，为什么不能只看其中一种？
2. 控制面删除会话时，如果数据面 worker 还在处理该会话的报文，会发生什么？如何避免？
3. 一次只能批量收 32 个包的实现，为什么可能比逐包处理吞吐更高？何时又需要调整 burst 大小？

上一课：[第 17 课：SMF 开发要点](/lessons/17-smf-dev) ｜ 下一课：[第 19 课：负载均衡与高可用](/lessons/19-load-balance-ha)
