---
title: 实战：GTP-C / GTP-U 代理排障手册
description: 面向 GTP-C/GTP-U 代理与转发场景的通用排障框架：TEID 改写、Echo 心跳、会话映射、路径与哈希一致性问题。
---

# 实战：GTP-C / GTP-U 代理排障手册

::: info 本章为知识框架
本章正文正在整理中。这里先给出通用的代理模型、排障检查表和常见故障模式；具体实现细节以项目文档和 3GPP 规范为准。
:::

## 适用场景

- 4G/5G 网络中 GTP-C 信令中转/代理（如 S11、S5/S8、N26 方向）
- GTP-U 用户面转发，需要按 TEID/会话将流量分发到不同 UPF/PGW-U/SGW-U 实例
- 需要做 TEID 改写、地址/端口转换、Echo 心跳代理、主备切换或负载均衡的场景

## 代理需要处理什么

| 层面 | 关键处理 |
| --- | --- |
| GTP-C 报文 | GTPv2-C 头、Sequence Number、TEID（初始消息常为 0）、F-TEID IE、Cause IE |
| TEID 映射 | 记录「对端 TEID ↔ 本端 TEID ↔ 真实节点」的会话映射，改写控制面中的 F-TEID |
| GTP-U 报文 | 按 TEID 查表转发、改写外层目的 IP/UDP 与 TEID、保留 QFI/扩展头 |
| Echo / 心跳 | 代理 Echo Request/Response，避免两边心跳超时或误判路径故障 |
| 会话生命周期 | 创建时建表、更新时同步、删除时清理；处理对端重启与残留会话 |
| 路径选择 | 相同会话的上下行必须走同一真实节点（或状态共享实例），避免 TEID 失效 |

> **核心原则**：控制面改写的内容必须和用户面的转发行为完全一致。只改 GTP-C 的 F-TEID 而没同步 GTP-U 的 TEID/路由，是最常见的故障根因。

## 排障检查表

### 1. 控制面

- [ ] GTP-C 报文是否到达代理？源/目的 IP、UDP 2123 端口、NAT/防火墙是否正确
- [ ] 初始消息（如 Create Session Request）头部 TEID 是否为 0？代理是否按会话键（IMSI/SUPI、APN/DNN、对端地址等）正确建表
- [ ] F-TEID IE 中的 TEID 与 IP 是否被正确改写？IPv4/IPv6 两种格式是否都支持
- [ ] 响应中的 Cause 是什么？是网络侧拒绝还是代理表项缺失
- [ ] Sequence Number 与重传是否匹配？是否出现重复请求/响应错配
- [ ] Echo Request/Response 是否正常终结或转发？路径是否被误判为故障

### 2. 用户面

- [ ] GTP-U 报文是否到达？UDP 2152、目的 IP、路由是否正确
- [ ] G-PDU 的 TEID 是否能查到映射？是否和 N4/控制面记录的 TEID 一致
- [ ] 上行和下行是否落到同一个真实 UPF/网关实例
- [ ] 改写 TEID 后校验和/长度字段是否正确？扩展头（如 PDU Session Container）是否保留
- [ ] End Marker、Error Indication、Echo 等非 G-PDU 消息是否被正确处理

### 3. 状态与路径

- [ ] 会话表是否有超时、回收和清理机制？对端删除会话后是否同步删除
- [ ] 对端重启/主备倒换后，旧会话是否清理？新会话是否正常建立
- [ ] 是否存在非对称路由导致请求/响应走不同路径
- [ ] 哈希/分流规则扩容后，会话是否仍落在同一实例；是否需要会话迁移或重连

## 常见故障模式

| 现象 | 可能原因 |
| --- | --- |
| 控制面建链成功，但用户面不通 | F-TEID 改写正确但 GTP-U 转发/路由未同步；TEID 映射方向错 |
| 上行通、下行不通 | 下行 TEID 映射错误、外层目的 IP 不可达、对端未更新 F-TEID |
| 间歇性丢包/乱序 | 同一会话被哈希到不同实例、主备状态不一致、路径切换未同步 |
| 对端频繁报路径故障 | 代理没有正确响应 Echo、心跳超时设置过短、NAT 保活缺失 |
| 会话建立随机失败 | 会话表冲突、TEID 池耗尽、IPv6 F-TEID 未支持、并发建表竞态 |
| 删除会话后仍转发 | 代理未处理 Delete Session Request/Response 或超时清理过慢 |
| 倒换后大量失败 | 备机未同步会话表、对端仍指向旧路径、残留会话占用 TEID |

## 开发与验证建议

- 建立**双向会话映射表**：至少包含会话键、对端 TEID、本端 TEID、真实节点、上下行路径和状态
- 对控制面与用户面做**一致性校验**：创建/更新/删除后，用抓包或统计验证两边的 TEID 与转发路径
- 针对 **TEID=0** 的初始消息、**Echo**、**Error Indication**、**End Marker** 写专项用例
- 构造**对端重启、链路闪断、主备倒换、IPv4/IPv6 混合**场景测试
- 压测时关注会话表规模、哈希冲突、TEID 池耗尽和清理速率

## 规范参考

- 3GPP TS 29.274：GTPv2-C（消息、TEID、F-TEID、Echo、Cause）
- 3GPP TS 29.281：GTP-U（G-PDU、TEID、扩展头、Echo、End Marker）
- 3GPP TS 23.401：EPS 架构与 S11/S5/S8 流程
- 3GPP TS 23.502：4G/5G 互操作与 N26

上一页：[3GPP 规范阅读指南](/guides/3gpp-spec-reading) ｜ 下一页：[UPF DPDK 性能调优指南](/guides/upf-dpdk-tuning)
