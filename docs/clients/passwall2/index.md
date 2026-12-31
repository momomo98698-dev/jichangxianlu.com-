---
title: 'PassWall2下载与使用指南：LuCI、多核心及访问控制'
seoTitle: 'PassWall2下载与使用指南：LuCI、多核心及访问控制'
h1: 'PassWall2客户端详解：LuCI、多核心及访问控制、安装条件与常见问题'
category: 客户端档案 · passwall2
grade: A
datePublished: '2026-12-27'
dateModified: '2026-12-31'
confirmedOn: '2026-12-09'
testStatus: 官方入口已核验（具体版本与实机兼容待按环境复核）
answerId: ANS-CLIENT-PASSWALL2-V50
schemaType: SoftwareApplication
description: '了解PassWall2的官方入口、LuCI、多核心及访问控制、支持平台、配置兼容性、安装前检查及故障排查，区分软件功能与机场订阅服务，依据官方资料核对版本。'
breadcrumbs:
  - { name: 首页, path: '/' }
  - { name: 客户端大全, path: '/clients/' }
  - { name: 'PassWall2、luci-app-passwall2', path: '/clients/passwall2/' }
faq:
  - q: 'PassWall2（luci-app-passwall2）和早年的 PassWall 是一代软件的直接覆盖安装包吗？'
    a: '绝不能混作同一个安装包。PassWall2 与一代 PassWall 拥有独立的仓库路径、包名标识、分流核心架构与依赖树；切忌把一代的教程参数或软件包混装进同一台 OpenWrt 路由器，动手前务必分别查阅文档并做好配置备份。'
  - q: '如何确认 PassWall2 的官方开源仓库与软件源核对入口？'
    a: '经核对的官方开源项目地址为 https://github.com/Openwrt-Passwall/openwrt-passwall2 。在 OpenWrt 路由器上安装前，需核对固件版本、包管理器形态（opkg 或 apk）、CPU 架构与所需的 Xray/sing-box 核心包匹配情况。'
  - q: '在路由器装好 PassWall2 后，是不是所有机场套餐的节点订阅都能保证完整导入？'
    a: '不能自动保证。机场套餐需开放兼容的节点订阅链接（常见为通用 URI 订阅或受支持格式），且节点采用的传输协议须落在路由器实际安装的 Xray 或 sing-box 核心版本能力之内；部分强绑定 Clash 专属脚本的配置不能直接照搬。'
  - q: '如何借助 PassWall2 的访问控制功能，在不影响全家上网的前提下先拿一台测试设备试跑？'
    a: '可以在 PassWall2 的访问控制页面里把默认全局策略设为不代理（或仅针对指定测试设备的 MAC/IP 地址启用代理分流）；这样即便节点配置有误，也只会影响那一台测试终端，其余家庭成员的正常直连完全不受波及。'
---

<strong>PassWall2（包名 <code>luci-app-passwall2</code>）</strong> 是面向 <strong>OpenWrt</strong> 路由器的 LuCI 多核心透明代理应用，底层围绕 <strong>Xray 与 sing-box 核心</strong>展开，并凭借直观的<strong>节点分流编排</strong>以及极其细致的<strong>局域网访问控制（Access Control）</strong>在软路由玩家中积累了极高口碑。相比把全家所有设备一股脑扔进同一套庞大规则里的粗放做法，PassWall2 允许路由器管理员精细到具体某台手机、电视盒或办公电脑的 MAC 与 IP 地址去分配独立代理策略；不过，在敲下安装命令前，先把它和一代 PassWall 彻底切分开来，是避免依赖冲突的第一要务。

## 一、基础实体档案与官方核验边界

| 核对字段 | 当前归档信息 | 核验边界 |
| --- | --- | --- |
| 客户端标识 / 包名 | <code>passwall2</code> / <strong>PassWall2、luci-app-passwall2</strong> | OpenWrt LuCI 多核心代理插件，不含任何机场服务 |
| 适用路由器系统 | OpenWrt | 核对固件主版本、firewall4/firewall3 世代与 CPU 架构 |
| 核心研究重点 | LuCI 节点管理、Xray/sing-box 多核心分流与按设备访问控制 | 与一代 PassWall 为独立包体，严禁混装或混用旧配置 |
| 官方开源入口 | [官方项目/产品入口](https://github.com/Openwrt-Passwall/openwrt-passwall2) | 拒用来源不明的第三方魔改固件与未知公网安装脚本 |
| 核查日期与说明 | 2026-12-09 入口已查阅；核心依赖与软件包架构以发布页复核 | 部署及升级前务必留存路由器完整备份归档与网线回退途径 |

## 二、划清 PassWall2 与一代 PassWall 的架构界限

路由器社区里关于 PassWall 的旧帖汗牛充栋，新手最常犯的错误就是把一代 <code>luci-app-passwall</code> 和二代 <code>luci-app-passwall2</code> 当成可以随便混搭的同一套工具。实际上，两者在分流设计思路上已经彻底分叉：PassWall2 全面转向直接依托现代代理核心（Xray 或 sing-box）自身强大的内置路由引擎来做域名、IP 与协议级精细分流，不再把沉重的传统列表匹配全都压在繁琐的外部脚本链上；同时两者的配置文件路径、启动服务名与依赖组件也互不兼容。

因此，在开始部署之前，务必先在路由器软件包列表中清理干净任何残留的一代 PassWall 或其他透明代理插件，按照官方仓库对应的架构包源单独安装 <code>luci-app-passwall2</code> 及其所选核心二进制，切勿在 LuCI 菜单里让两套代理插件共存，以免防火墙重定向链与 DNS 转发端口互相覆盖。

## 三、多核心分流调度与局域网访问控制实战逻辑

PassWall2 深受家庭网络管理员喜爱的杀手锏，集中在两项能力上。第一项是<strong>清晰解耦的分流节点模型</strong>：你可以从节点订阅导入多家机场或自建服务器，然后在分流规则里指定「默认走主力专线节点」「特定流媒体域名走对应地区节点」「国内常见域名与私有网段直接出站」，既不必去啃晦涩的手写 JSON，又比单一全局开关灵活得多。同时，由于底层可衔接 Xray 或 sing-box 核心，遇到新协议节点时只需核对所装核心组件的版本是否已经覆盖，不必受困于单一引擎生态。

第二项则是极具工程价值的<strong>按设备访问控制（Access Control）</strong>：借助这一机制，你可以精确指定局域网内哪些 MAC 地址或 IP 网段彻底绕过代理（例如网银常用电脑、智能门锁网关、需要保持运营商原生低延迟的本地联机主机），哪些特定设备走默认分流规则，甚至在上线初期采用「白名单放行单台测试设备」的灰度验证法——确保即便新规则写错，也绝不把全屋宽带拖下水。关于硬件资源余量、主路由与旁路由拓扑边界，建议同步对照 <a href="/clients/openwrt/">OpenWrt 平台指南</a> 核实闪存与内存容量。

## 四、与 OpenClash、HomeProxy 的路由器横向对比

在 OpenWrt 路由代理三强格局中，PassWall2 常与 <a href="/clients/openclash/">OpenClash</a> 和 <a href="/clients/homeproxy/">HomeProxy</a> 被拿来权衡：如果你的机场主力下发高度定制的 Clash YAML 订阅并依赖完整 Mihomo 策略组体系，OpenClash（或现代固件下的 <a href="/clients/nikki/">Nikki</a>）直接原生承接 YAML 会更顺手；如果你的固件本身是 ARM64/AMD64 架构的 ImmortalWrt 并追求原生轻量的 sing-box 路由插件，可考察 HomeProxy；而如果你的节点来自通用订阅或自建多源组合，格外看重在 LuCI 里直观按设备 MAC/IP 做精细访问控制，并希望在 Xray 与 sing-box 核心间灵活调度，PassWall2 的控制颗粒度便极具吸引力。

## 五、核心版本错位排障与路由器安全回退

排查 PassWall2 运行异常时，建议抓住四个精准检查点：第一，<strong>节点测速正常但局域网终端无法分流</strong>，检查「组件更新」或系统包里 Xray/sing-box 核心与地理规则数据文件是否完整安装且匹配路由器 CPU 架构，核心版本过旧常会导致新协议节点静默握手失败；第二，<strong>某台设备突然完全断网而其余设备正常</strong>，立刻核对「访问控制」列表里是否误给该 MAC/IP 绑定了已失效的节点或开启了禁止联网规则；第三，<strong>国内网站打开异常缓慢</strong>，排查远程 DNS 与直连 DNS 是否配置错位，确认未与 <code>dnsmasq</code> 或外置缓存解析器形成循环转发；第四，<strong>低闪存硬路由保存设置报错</strong>，执行 <code>df -h</code> 检查 <code>/overlay</code> 是否被大型地理数据文件塞满。

当需要迅速止损恢复全屋直连时，在 LuCI 中关闭 PassWall2 主开关并点击保存应用；若管理页面因网络紊乱无法打开，用网线直连路由器 LAN 口通过 SSH 停用 <code>passwall2</code> 初始化服务并重启 <code>firewall</code> 与 <code>dnsmasq</code>；极端异常时直接上传操作前留存的干净配置备份即可完整回退，之后再按 <a href="/topics/timeout/">节点超时排障流程</a> 排查上游节点本身状况。

在路由器 LuCI 后台精细规划多核心分流与局域网设备访问控制之余，推荐继续阅读 <a href="/guides/airport-lines/">机场线路选型完整支柱指南</a>、<a href="/topics/protocols/">线路协议术语分类</a>、<a href="/articles/choose-protocol/">线路协议选型指南</a>、<a href="/software/">软件与实用教程频道</a> 及 <a href="/clients/">客户端大全目录</a>。
