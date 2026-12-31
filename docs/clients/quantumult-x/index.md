---
title: 'Quantumult X下载与使用指南：规则、请求重写、脚本与DNS'
seoTitle: 'Quantumult X下载与使用指南：规则、请求重写、脚本与DNS'
h1: 'Quantumult X客户端详解：规则、请求重写、脚本与DNS、安装条件与常见问题'
category: 客户端档案 · quantumult-x
grade: A
datePublished: '2026-12-27'
dateModified: '2026-12-31'
confirmedOn: '2026-12-09'
testStatus: 官方入口已核验（具体版本与实机兼容待按环境复核）
answerId: ANS-CLIENT-QUANTUMULT-X-V50
schemaType: SoftwareApplication
description: '了解Quantumult X的官方入口、规则、请求重写、脚本与DNS、支持平台、配置兼容性、安装前检查及故障排查，区分软件功能与机场订阅服务，依据官方资料核对版本。'
breadcrumbs:
  - { name: 首页, path: '/' }
  - { name: 客户端大全, path: '/clients/' }
  - { name: 'Quantumult X、圈X、圈 X', path: '/clients/quantumult-x/' }
faq:
  - q: 'Quantumult X 可以直接把机场提供的 Clash YAML 订阅拿来用吗？'
    a: '并不保证直接通用。Quantumult X 拥有独立分段的专用配置体系，将节点订阅、分流规则资源、重写规则与解密配置拆分管理；若机场未直接提供 Quantumult X 专用节点订阅格式，不应盲目强塞 Clash YAML，且对第三方脚本与证书须保持审慎审核。'
  - q: '正版 Quantumult X（圈X）的官方 App Store 地址如何核实？'
    a: '已核对的官方产品页地址位于 https://apps.apple.com/us/app/quantumult-x/id1443988620 。请对照产品编号 id1443988620、商店地区与开发者信息进行核验，软件付费仅涵括应用授权本身，不包含任何代理节点，且切忌使用共享 Apple ID。'
  - q: '买了 Quantumult X 后，所有机场套餐和新型协议都能保证兼容吗？'
    a: '不能一概承诺。需要分别确认机场套餐是否开放兼容 Quantumult X 的远程节点资源、所采用的加密传输协议是否落在当前应用版本的能力范围内，以及是否需要额外的独立分流配置。'
  - q: '导入社区分享的重写规则或开启 MITM 根证书后，部分 App 报安全错误怎么办？'
    a: '许多金融、社交与企业软件启用了证书固定校验，遇到中间人解密会主动阻断连接；应立刻把对应域名移出解密主机清单或直接关闭 MITM 总开关，并清除来历不明的远程重写与脚本订阅。'
---

在苹果移动设备的进阶网络工具圈里，<strong>Quantumult X（中文社区常称「圈X」）</strong> 以高度可编程的分段配置架构著称，面向 <strong>iOS 与 iPadOS</strong> 平台（其他苹果硬件兼容情况以 App Store 实时产品页为准）提供了细粒度规则分流、HTTP 请求与响应重写、JavaScript 自动化脚本以及灵活的自定义 DNS 解析能力。与强调「拿来即用」的极简客户端不同，Quantumult X 更像是一把交给熟悉网络协议机制用户的精密瑞士军刀——用得好可以精细掌控每条请求的去向，但若不加审视地乱套网上所谓全能懒人包，反而容易引发隐私风险与后台内存崩塌。

## 一、基础实体档案与商店核验边界

| 核对字段 | 当前归档信息 | 核验边界 |
| --- | --- | --- |
| 客户端标识 / 别名 | <code>quantumult-x</code> / <strong>Quantumult X、圈X、圈 X</strong> | Apple 商业高阶网络工具，不含机场节点或流量套餐 |
| 适用操作系统 | iOS/iPadOS（原资料）；其余 Apple 设备按商店页核实 | 商店地区、付费授权与最低系统门槛以当前商店页面为准 |
| 核心研究方向 | 分段配置架构、HTTP 请求重写、JavaScript 脚本与自定义 DNS | 协议及解析细节按实装版本核对，勿与 Clash YAML 混同 |
| 官方商店入口 | [官方项目/产品入口](https://apps.apple.com/us/app/quantumult-x/id1443988620) | 核对产品 ID <code>id1443988620</code>，拒绝共享账号与未知企业包 |
| 核查日期与说明 | 2026-12-09 商店页已核验；第三方脚本与证书安全须用户独立把关 | 隐私营养标签不等于对第三方远程脚本的安全性背书 |

## 二、模块化分段配置哲学与订阅拆解方式

初次打开 Quantumult X 的纯文本主配置文件，习惯了 Clash YAML 的用户通常会觉得眼前一亮却也略感陌生。它采用类似 INI 的清晰分段结构，把网络栈的不同职责彻底切开：<code>[server_remote]</code> 专门承载机场的节点订阅源，<code>[filter_remote]</code> 负责加载外部维护的域名与 IP 分流规则集，<code>[rewrite_remote]</code> 承载请求重定向与报文修改规则，<code>[dns]</code> 管控国内外分层域名解析，而 <code>[mitm]</code> 单独划定允许解密的主机名列表。

这种解耦架构最大的好处在于<strong>资产独立、互不绑架</strong>——更换机场时，你只需替换节点资源段里的链接，自己苦心打磨数月的分流规则、策略组图标与 DNS 策略可以纹丝不动地保留下来。但这也意味着，如果某家机场只提供了高度绑定的 Clash YAML 链接而未开放规范的 Quantumult X 节点订阅接口，强行粘贴进节点资源栏往往无法识别，必须在购买套餐前先确认机场是否原生输出适配格式，切忌随意将含个人密钥的订阅交给不可信的在线转码站中转。

## 三、请求重写、脚本执行与 MITM 根证书的安全红线

请求重写（Rewrite）与 JavaScript 脚本是 Quantumult X 最富魅力也最具争议的能力：开发者可以借此调试移动端接口、修正返回头或完成合规的轻量本地任务。然而，一旦涉及 HTTPS 加密流量的内容级重写，就绕不开 <strong>MITM（中间人解密）</strong>——必须在手机本地生成并手动信任一张自定义根证书。

这里必须拉响最高级别的安全警报：网络上流传的各类「全功能一键整合配置」常常夹带几十条来源不明、托管在陌生个人仓库甚至动态短链上的远程脚本与解密主机规则。把陌生人编写的远程脚本放到握有系统根证书信任权限的通道里运行，无异于将明文 Cookie、会话令牌甚至敏感表单敞开给不可控的外部代码。如果日常诉求仅仅是稳定的分流联网，<strong>完全可以彻底关闭 MITM 与远程脚本段</strong>，只保留纯粹的节点与分流规则；即便出于技术开发确实需要调试，也只应使用自己审读过源码的本地脚本，并将解密主机严格收敛到单一测试域名，绝不触碰银行、支付、社交与企业认证域名。

## 四、与 Stash、Surge 5 的苹果进阶工具定位比较

在 iOS 进阶规则软件梯队里，Quantumult X 常被拿来与 <a href="/clients/stash/">Stash</a> 和 <a href="/clients/surge-ios/">Surge 5</a> 相互参照：如果你的核心诉求是原汁原味复用桌面 Clash YAML 订阅与覆写思路，不打算另学一套分段语法，Stash 会顺手得多；如果你侧重网络工程师级别的深度抓包诊断、复杂协议调试、多层级策略组以及苹果多端体系协同，可对照 <a href="/clients/surge-ios/">Surge 5</a>；而如果你钟情轻快简洁的分段式纯文本配置、丰富的自定义重写与 DNS 分流精细调控，Quantumult X 便拥有鲜明且稳固的生态位置。

## 五、iOS 扩展内存管控、特有排障与洁净回退

受限于 <a href="/clients/ios/">iOS / iPadOS</a> 后台 Network Extension 严苛的内存天花板，Quantumult X 最常见的隐性故障并非节点不通，而是<strong>贪多求全堆砌过多远程规则集与定时脚本导致的扩展进程 OOM 闪断</strong>。排查时建议依次检查三点：第一，先停用全部 <code>[rewrite_remote]</code>、<code>[task_local]</code> 与 <code>[mitm]</code> 项，保留最精简的节点与核心分流验证基础通道是否稳定；第二，查看主界面的分流模式图标（规则分流、全部代理、全部直连）是否被误触切换；第三，在网络活动日志里观察异常域名的 DNS 解析结果与最终命中策略，确认 <code>[dns]</code> 段未配置冲突的上游解析器。

如需彻底退出代理并清理调试痕迹，先关闭主界面连接开关与按需连接策略，再去系统「设置 > 通用 > VPN 与设备管理 > VPN」确认状态为未连接或移除描述文件；如果此前为调试手动安装并信任过 MITM 根证书，别忘了在「VPN 与设备管理」和「关于本机 > 证书信任设置」中同步撤销信任并删除证书。若后续仅遇到单节点连接缓慢，可对照 <a href="/topics/timeout/">节点超时排障流程</a> 定位链路本身问题。

继续参考站内关联专题：<a href="/guides/airport-lines/">机场线路选型完整支柱指南</a>｜<a href="/clients/">返回客户端大全（28 款）</a>｜<a href="/articles/choose-protocol/">线路协议选型指南</a>｜<a href="/topics/protocols/">线路协议术语分类</a>｜<a href="/software/">软件与实用教程频道</a>。
