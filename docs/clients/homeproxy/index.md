---
title: 'HomeProxy下载与使用指南：sing-box路由代理、固件与架构'
seoTitle: 'HomeProxy下载与使用指南：sing-box路由代理、固件与架构'
h1: 'HomeProxy客户端详解：sing-box路由代理、固件与架构、安装条件与常见问题'
category: 客户端档案 · homeproxy
grade: A
datePublished: '2026-12-27'
dateModified: '2026-12-31'
confirmedOn: '2026-12-09'
testStatus: 官方入口已核验（具体版本与实机兼容待按环境复核）
answerId: ANS-CLIENT-HOMEPROXY-V50
schemaType: SoftwareApplication
description: '了解HomeProxy的官方入口、sing-box路由代理、固件与架构、支持平台、配置兼容性、安装前检查及故障排查，区分软件功能与机场订阅服务，依据官方资料核对版本。'
breadcrumbs:
  - { name: 首页, path: '/' }
  - { name: 客户端大全, path: '/clients/' }
  - { name: 'HomeProxy', path: '/clients/homeproxy/' }
faq:
  - q: '任意一台刷了 OpenWrt 的路由器都能直接安装并运行 HomeProxy 吗？'
    a: '绝不能这样承诺。本次核验显示 HomeProxy 官方项目明确面向 ImmortalWrt 环境，且主要定位 ARM64 与 AMD64（x86_64）现代架构设备；将其笼统宣传为适配全部 OpenWrt 或老旧 MIPS 路由器是不严谨的，动手前须逐项核查固件分支、CPU 架构与依赖包支持范围。'
  - q: 'HomeProxy 的官方开源项目地址在哪里核对？'
    a: '核验确认的官方代码仓库位于 https://github.com/immortalwrt/homeproxy 。部署前请结合 ImmortalWrt 软件源、内核防火墙状态（firewall4）以及对应架构的 sing-box 核心包进行核查，切忌混装来源不明的拼凑依赖包。'
  - q: '装好 HomeProxy 后，是否所有机场套餐的订阅链接都能原样导入直接分流？'
    a: '不能一概保证。HomeProxy 底层基于 sing-box 引擎运行，须同时核对机场套餐是否提供兼容格式、订阅节点协议是否在当前路由器所装 sing-box 版本支持列表之内，以及本地规则集规模是否适配路由器可用内存。'
  - q: '在内存较小的 ARM64 硬路由上运行 HomeProxy 时，为什么更新规则集或并发下载容易重启？'
    a: 'sing-box 加载大型二进制规则集与同时维护高并发透明连接需要消耗可观的常驻内存；在 256 MB 或更低内存的硬路由上叠加过多远程规则集极易触发系统 OOM 进程回收或整机重启，应精简规则源并监控 free 内存余量。'
---

<strong>HomeProxy</strong> 是由 <strong>ImmortalWrt</strong> 社区生态打造的现代 <strong>sing-box 路由器代理方案</strong>，将 LuCI 网页管理界面、现代 <code>firewall4（nftables）</code> 透明转发与原生 sing-box 路由引擎深度融合。在路由器代理插件从老式脚本堆砌向现代统一核心演进的趋势下，HomeProxy 凭借清爽的界面逻辑与紧跟 sing-box 上游协议的能力，赢得了不少软路由与中高端 ARM64 硬路由用户的青睐。然而，它有一条最容易被二次搬运文章忽略的硬前提——<strong>固件分支归属与处理器架构边界</strong>，动工之前必须先把这道关卡彻底核实。

## 一、基础实体档案与固件架构边界

| 核对字段 | 当前归档信息 | 核验边界 |
| --- | --- | --- |
| 客户端标识 / 名称 | <code>homeproxy</code> / <strong>HomeProxy</strong> | 面向 ImmortalWrt 的 sing-box 路由代理插件，不含机场节点 |
| 适用固件与硬件 | OpenWrt/ImmortalWrt 环境（明确 ARM64/AMD64，具体固件需核实） | 不能泛称为适配全部原版 OpenWrt 或老旧 32 位 MIPS 设备 |
| 核心研究重点 | sing-box 路由代理架构、ImmortalWrt 固件依赖与 ARM64/AMD64 门槛 | 协议与规则集能力受限于固件源内实际安装的 sing-box 版本 |
| 官方开源入口 | [官方项目/产品入口](https://github.com/immortalwrt/homeproxy) | 拒绝跨固件乱装冲突包，变更前务必完整备份当前路由配置 |
| 核查日期与说明 | 2026-12-09 仓库说明已核验；软件源兼容与运行要求按固件版本复核 | 严禁在未留回退手段的家庭主路由上盲目覆盖防火墙环境 |

## 二、固件分支（ImmortalWrt）与 ARM64/AMD64 硬件门槛辨析

很多刚接触软路由的读者，看到别人晒出的 HomeProxy 流畅截图，便迫不及待地打开自己手里刷着原版 OpenWrt、甚至是五六年前 32 位 MIPS 芯片的老路由器照猫画虎，结果刚敲安装命令就被满屏「找不到依赖包」或「架构不匹配」拦在门外。核对官方项目说明即可明白原因：HomeProxy 诞生并原生维护于 <strong>ImmortalWrt</strong> 分支体系之内，其软件源中与之联动的 <code>sing-box</code> 核心包、<code>firewall4</code> 防火墙模块以及配套规则集依赖，都与 ImmortalWrt 的构建规范深度咬合；同时，项目明确指向 <strong>ARM64 与 AMD64（x86_64）</strong> 硬件平台。

这背后的工程考量非常务实：现代 sing-box 核心采用 Go 语言构建，在 64 位 ARM（如主流中高端 Wi-Fi 6/7 硬路由与开发板）以及 x86_64 软路由上具备充沛的算力、内存与加密吞吐余量；而在存储捉襟见肘、内存常年告急的老旧低端 MIPS 路由器上，即便勉强交叉编译塞进去，也极易在拉取规则集或晚高峰多终端并发时内存溢出死机。因此，评估 HomeProxy 前，先在系统概览确认固件系谱与 <code>uname -m</code> 架构输出，并对照 <a href="/clients/openwrt/">OpenWrt / 软路由指南</a> 检查 <code>/overlay</code> 闪存与可用内存余量，绝不硬跨固件强装。

## 三、sing-box 规则集分流与现代 nftables 透明代理协同

在架构气质上，HomeProxy 彻底摒弃了早年路由器插件里层层套壳的 iptables 脚本，直接围绕 <strong>firewall4（nftables）</strong> 和 <strong>sing-box 规则集（Rule Set）</strong> 组织全屋流量调度。用户在 LuCI 面板中可以直观区分「节点订阅与手动服务器」「路由模式（如绕过大陆、全局或自定义规则分流）」「DNS 策略」以及「局域网客户端控制」，底层则由 HomeProxy 自动生成符合对应 sing-box 版本语法的运行配置并交由核心守护进程托管执行。

得益于原生 sing-box 引擎，HomeProxy 能够顺畅承接多种现代传输协议，也免去了在路由端额外堆叠复杂格式转换中间件的烦恼。但依然需要盯紧两条运行红线：其一，<strong>单一透明代理原则</strong>——部署 HomeProxy 前务必彻底卸载路由器上原有其他透明代理插件，确保 nftables 表项与 <code>dnsmasq</code> 上游端口干净无残留；其二，<strong>单向清晰 DNS 路径</strong>——核查局域网终端发出的域名请求经由 <code>dnsmasq</code> 与 HomeProxy 内置 DNS 的流向是否单向闭环，切忌再叠套第三方缓存解析器形成循环查询。

## 四、与 PassWall2、Nikki 的路由器端横向定位

把 HomeProxy 放进现代 OpenWrt/ImmortalWrt 路由代理格局中审视，各自边界清晰分明：如果你的固件本身就是 ARM64 或 AMD64 架构的 ImmortalWrt，并且你青睐纯净统一的 sing-box 引擎与现代 Rule Set 规则体系，HomeProxy 在原厂契合度与界面清爽度上格外贴合；如果你希望在更广泛的 OpenWrt 固件上同时调度 Xray 与 sing-box 双核心并需要极度细致的按设备访问控制，可重点比较 <a href="/clients/passwall2/">PassWall2</a>；而如果你的机场订阅深度依赖标准 Clash/Mihomo YAML 策略组且固件已升级至 OpenWrt 24.10+，则原生 Mihomo 路线的 <a href="/clients/nikki/">Nikki</a>（或功能全栈的 <a href="/clients/openclash/">OpenClash</a>）更能无缝复用桌面配置习惯。

## 五、架构依赖排障与路由器确定性回退步骤

实际运行 HomeProxy 遇到障碍时，重点排查三类专属分支：第一，<strong>原版 OpenWrt 或不匹配架构安装失败</strong>，核实固件软件源是否缺少对应版本的 <code>sing-box</code> 依赖或防火墙仍停留在旧版 <code>firewall3</code>，切忌用强制参数硬塞跨固件包；第二，<strong>规则集更新失败或内存占用飙升导致核心反复重启</strong>，检查路由剩余内存与临时目录空间，精简不必要的超大外部规则源；第三，<strong>启用后个别局域网设备或特定应用超时</strong>，查看 HomeProxy 运行日志里 sing-box 输出的出站与 DNS 报错，核对节点协议是否受当前固件所配 sing-box 版本支持，并在访问控制中先把单一设备排除做对照排查。

倘若变更引发全屋断网需要立即止损，先用网线将排查电脑直连路由器 LAN 口，通过 LuCI 或 SSH 停止 <code>homeproxy</code> 服务并重启 <code>firewall</code> 与 <code>dnsmasq</code>；若防火墙与 DNS 状态已紊乱，直接在 LuCI 恢复操作前导出的完整备份归档即可迅速回到干净基线。局域网直连恢复后再参照 <a href="/topics/timeout/">节点超时排障流程</a> 进一步查明远端节点问题。

针对 ImmortalWrt 架构门槛与原生 sing-box 路由分流决策，建议一并对照 <a href="/guides/airport-lines/">机场线路选型完整支柱指南</a>、<a href="/topics/protocols/">线路协议术语分类</a>、<a href="/articles/choose-protocol/">线路协议选型指南</a>、<a href="/software/">软件与实用教程频道</a> 及 <a href="/clients/">28 款客户端大全索引</a>。
