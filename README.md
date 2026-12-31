<div align="center">
  <img src="docs/public/icons/mark.svg" alt="机场线路 RouteReview Logo" width="76" height="76" />
  <h1>机场线路 · RouteReview</h1>
  <p><strong>看懂线路差异，选对适合自己的机场。</strong></p>
  <p>独立互联网代理线路研究、条款证据核验与专线价值评测平台 · <a href="https://jichangxianlu.com">jichangxianlu.com</a></p>

  <p>
    <img alt="Stack" src="https://img.shields.io/badge/VitePress%201.6%20%2B%20Vue%203%20%2B%20TS-101010?style=flat-square&logo=vite&logoColor=FFFFFF" />
    <img alt="Search" src="https://img.shields.io/badge/Pagefind-98%20Pages%20Static%20Search-950421?style=flat-square" />
    <img alt="Design" src="https://img.shields.io/badge/Visual-C1.0%20Editorial%20White-FFFFFF?style=flat-square&labelColor=101010" />
    <img alt="Indexable" src="https://img.shields.io/badge/Indexable-true%20(Production)-0E7A4B?style=flat-square" />
    <img alt="Node" src="https://img.shields.io/badge/Node-%3E%3D20%20(Node%2022)-101010?style=flat-square&logo=node.js&logoColor=FFFFFF" />
    <img alt="Cloudflare Pages" src="https://img.shields.io/badge/Deploy-Cloudflare%20Pages%20%7C%20Apache%202.4-F38020?style=flat-square&logo=cloudflarepages&logoColor=FFFFFF" />
  </p>

  <p>
    <a href="#项目定位与核心原则">项目定位</a> ·
    <a href="#核实工程规模与质量基线">核实规模</a> ·
    <a href="#核心功能与频道矩阵">频道与工具</a> ·
    <a href="#项目架构">项目架构</a> ·
    <a href="#本地开发与验收命令">本地开发</a> ·
    <a href="#一键部署指南">部署上线</a>
  </p>
</div>

---

## 项目定位与核心原则

**机场线路（RouteReview / `jichangxianlu.com`）** 是一座基于 **VitePress + Vue 3 + TypeScript + Pagefind** 构建的原创简白编辑部风格研究站点，专注研究**互联网代理网络线路**（直连、公网中转、IEPL、IPLC、BGP、节点倍率、网络延迟、抖动、丢包、晚高峰体验、套餐真实支出与条款证据边界），与民航航空机场及航线无关。

站点严格遵循四项工程与编辑底线：

1. **视觉克制与原生可读**：完全自研 `C1.0` 简白编辑部主题（`#FFFFFF` 纸白 / `#101010` 正文黑 / `#950421` 强调深红 / `#FBE7EA` 浅粉商业隔离区），核心正文、导航、表格、价格摘要与语义内链 100% 静态 HTML 直出，禁用 JavaScript 仍完整可读。
2. **商业隔离与客观独立**：主推商业位（光速云）与 34 家经 SHA-256 哈希核验的推广资格组注册入口，在视觉、数据结构与排序引擎三层与客观评测严格物理隔离；支持 `PROMO_ENABLED=false` 一键无推广构建，关闭推广前后 79 家客观排序、报价筛选与研究复算结果 100% 一致；45 家非推广中立组（`JC-035`–`JC-079`）零购买导流、零外链、零优惠码。
3. **证据分级与绝不造假**：明确区分“商家宣传声明”“项目方核实快照（确认日 `2026-12-27`）”与“本站独立实测”；未取得授权网络环境实测前，全站如实标注 **「未测试」**，不预填虚假延迟、速度、星级评分或搜索量指标。
4. **公私物理隔离**：原始品牌数据库、私有证据、128,000 条离线候选词库与审计日志全部隔离于 `.gitignore` 忽略的 `private/` 目录，公开仓库与静态构建产物零本机路径、零源映射、零私有凭证泄露。

---

## 核实工程规模与质量基线

| 核查维度 | 实测指标 | 说明与验收依据 |
| --- | ---: | --- |
| **静态构建规模** | **100 页 / 98 条规范 Sitemap URL** | 含首页、S++ 支柱、3 篇研究文章、24+10 专题、5 大常设频道、6 平台、28 客户端档案、5 份品牌主档、冲突核对表、4 款交互工具与 6 个治理页；`/search/` 与 `404.html` 保持 `noindex, nofollow` 并排除出 Sitemap |
| **全站去重纯正文汉字** | **267,000+ 有效汉字** | 剔除导航、页脚、目录、表格、代码与隐藏文字后从真实 HTML 复算；跨页重复正文段落 **`0`**，全站 4,753 页面对中文 5-gram Jaccard 最高仅 **`0.0417`**（远低于 `0.80` 警戒线） |
| **S++ 万字核心支柱** | **23,154+ 去重有效汉字** | [`/guides/airport-lines/`](docs/guides/airport-lines/index.md)，完整覆盖 15 个核心章节，同单一规范 URL 达标 |
| **品牌与报价对账（V5.0）** | **79 品牌 / 560 套餐 / 716 报价** | 34 推广资格组（34/34 原链 SHA-256 逐字节吻合 + `rel="nofollow sponsored noopener noreferrer"` + 邻近佣金披露）+ 45 非推广中立组；14 条双值冲突 + 2 条非标行严格隔离（`offerCount = 0`） |
| **研究一第 13 区复算** | **28 / 27 / 11 / 40 / 41 / 42** | 分母锁定全部 79 家品牌（IEPL / IPLC / BGP / IEPL 或 IPLC / 三者并集 / 含直连或中转），独立复算零偏差 |
| **四大知识库结构化导入** | **28 客户端 · 48 免费资源 · 50 教程 · 45 AI 工具** | 保留来源编号、许可类型、系统限制、排查步骤与回退方式 |
| **站内真内链 & 官方外链** | **5,832 实链（≤ 2 跳）/ 129 官方外链** | `0` 断链、`0` 断锚、`0` 孤页、`0` HTTP 404 官方死链（123 条 HTTP 200；6 条消费类反爬官网诚实标注待人工复核） |
| **Pagefind 静态全文检索** | **98 规范页全量索引** | 构建自动生成，严格排除 `404.html`、`/search/` 与商业横幅容器；支持中文、英文、品牌别名（如「小火箭」）、版本号与套餐编号实时检索 |
| **结构化数据与媒体优化** | **99 面包屑 · 91 FAQ（331 问答）· 36 张定制 OG 图** | 全站 `<title> ≤ 48`、`description ≥ 40`、`FAQPage` 与 DOM 0 错位、JSON-LD `@graph` 零悬空 `@id`、客户端真实平台/付费口径、首页 4 主图 AVIF/WebP 瘦身 **95.8%** |
| **预防性审计与自动化门禁** | **P0=0 · P1=0 · P2=0（本地闭环）** | 覆盖 TypeScript 校验、Vitest 单元测试、双构建隐私/推广隔离、6 视口（360–1920px）Playwright E2E、视觉像素对比与 GitHub Actions CI |

---

## 核心功能与频道矩阵

### 1. 五大独立常设频道
- **客户端大全（`/clients/`）**：Windows / macOS / Android / iOS / Linux / OpenWrt 6 大平台指南 + 28 款客户端独立深度档案（Clash Verge Rev、Mihomo/Clash Party、sing-box 全家桶、Shadowrocket、Surge、Stash、Quantumult X、OpenClash、Nikki、HomeProxy 等）。
- **机场品牌库（`/brands/`）**：79 家品牌中立检索、560 条套餐展开核对、一键「代入精算」、冲突透明核对表（`/brands/conflicts/`）及 5 份精选深度品牌主档（光速云 `JC-001`、极连云 `JC-007`、二猫云 `JC-014`、SOGO云 `JC-022`、环球梯 `JC-030`）。
- **免费资源（`/free/`）**：48 项开源工具、网络诊断与文档资料，严格区分长期免费、开源、试用与有限额度。
- **软件与教程（`/software/`）**：50 项按系统与故障任务组织的实操教程（保留原 `SW` 编号）。
- **AI 工具（`/ai/`）**：45 项资料整理、技术阅读与测试日志脱敏辅助工具指南（明确不承诺特定线路永久可用）。

### 2. 三组 24 核心专题 + 10 个高意图决策入口
- **第一组 · 线路选购（8）**：机场推荐、机场对比、专线机场、稳定机场、机场评测、直连线路、中转线路、备用机场。
- **第二组 · 场景选购（8）**：月付机场、不限时机场、大流量机场、多设备机场、远程办公、视频会议、在线观影、轻度使用。
- **第三组 · 线路技术（8）**：机场测速、晚高峰测速、节点倍率、流量重置、延迟与丢包、线路协议（附简繁术语对照）、节点超时、VPN 区别。
- **高意图选型入口（10）**：IEPL vs IPLC、直连 vs 中转、电信/联通/移动宽带选线、节点地区选择、专线值不值得买、晚高峰卡顿成因、专线 vs 普通线路、套餐性价比核算、月付 vs 年付盈亏、线路自查判断。

### 3. 四款本地零上传交互工具
- **线路证据核对表（`/tools/check/`）**：逐项核验专线宣传覆盖区段、倍率与限速证据，本地导出脱敏结果。
- **专线价值计算器 & 流量倍率模块（`/tools/cost/`）**：支持从 `/prices/` 与 `/brands/` 通过 URL 参数一键代入精算；严格区分单月购买资格与年付折算月均，内置防重乘与防除零逻辑。
- **晚高峰测试记录器（`/tools/peak-log/`）**：本地录入/脱敏导入，按 `成功 / (成功 + 失败)` 复算成功率（未执行独立统计），严禁收集订阅链接与账号密码。

---

## 项目架构

```text
jichangxianlu.com/
├── .node-version                   # 锁定 Node 22，实现 Cloudflare Pages 零配置构建
├── .github/workflows/ci.yml        # 只检不部署的自动化质量门禁工作流
├── docs/                           # VitePress 站点源码与原创 C1.0 简白主题
│   ├── .vitepress/
│   │   ├── config.mts              # 生产默认开启索引（INDEXABLE !== 'false'）与 JSON-LD @graph
│   │   └── theme/
│   │       ├── layouts/            # Layout / HomeLayout / DocLayout（含原生 ScrollSpy TOC）
│   │       ├── components/         # BrandExplorer / PriceExplorer / CostCalculator / SearchModal 等 15 个组件
│   │       └── styles/main.css     # C1.0 简白排版、CJK 避头尾、6 视口响应式与减弱动效样式
│   ├── public/
│   │   ├── _headers                # Cloudflare Pages 安全响应头与分级缓存（无 X-Robots-Tag: noindex）
│   │   ├── robots.txt              # 生产默认 Allow: / + Sitemap（不拦截 /search/ 读取 noindex）
│   │   ├── icons/                  # 原创 SVG 弧线标与 UI 图标
│   │   └── images/                 # AVIF/WebP/PNG 多格式主视觉与 36 张 1200×630 定制 OG 图
│   ├── guides/                     # S++ 万字核心支柱（/guides/airport-lines/）
│   ├── topics/                     # 24 核心专题 + 10 高意图选型页
│   ├── articles/                   # 3 篇核心研究文章
│   ├── brands/ clients/ free/ software/ ai/   # 五大常设频道与 34 份实体/主档页
│   └── prices/ methodology/ research/ tools/  # 价格、方法、研究与 4 款工具页
├── data/approved/                  # 脱敏且获准公开的结构化 JSON 快照
├── src/lib/domain.ts               # 纯函数财务核算、倍率、证据与统计复算核心库
├── scripts/                        # 构建后处理、Pagefind 索引、SEO/隐私/双构建/E2E/IndexNow 工具链
├── tests/domain.test.ts            # Vitest 核心逻辑与边界反例单元测试
└── deploy/apache/.htaccess         # Apache 2.4+ 静态托管规则（301、404、WASM/AVIF MIME、缓存）
```

---

## 本地开发与验收命令

> 环境要求：**Node.js >= 20**（推荐使用 `.node-version` 指定的 **Node 22**）。

```bash
# 1. 安装依赖
npm install

# 2. 本地热更新开发（默认 INDEXABLE=false）
npm run dev

# 3. 生产全量构建（默认 INDEXABLE=true，自动生成 robots.txt、sitemap.xml、rss.xml 与 Pagefind 索引）
npm run build

# 4. 本地私有预览构建与启动（仅监听 127.0.0.1:4173，强制 INDEXABLE=false）
npm run build:preview
npm run preview

# 5. 类型检查与核心单元测试
npm run check && npm test

# 6. 生产 + 无推广双构建隐私与 SEO 交叉验收
KEEP_PRODUCTION=true npm run audit:dual-build

# 7. 全链路发布前验收与 6 视口浏览器 E2E
npm run release:check && npm run test:e2e

# 8. IndexNow 干跑校验（仅模拟，不实际提交）
node scripts/indexnow.mjs --dry-run
```

---

## 一键部署指南

### 方案 A｜Cloudflare Pages（零配置推荐）

本仓库已预置 `.node-version`（`22`）、`package.json` `engines`、`docs/public/_headers` 与默认生产收录配置，连接 GitHub 仓库后无需额外环境变量即可自动部署：

| 配置项 | 填写值 |
| --- | --- |
| **Framework preset** | `VitePress`（或 `None`） |
| **Build command** | `npm run build` |
| **Build output directory** | `docs/.vitepress/dist` |
| **Production branch** | `main` |
| **Environment variables（可选）** | 生产默认已开启收录（`INDEXABLE` 缺省即 `true`）；仅临时预发环境传入 `INDEXABLE=false`；站长验证按需传入 `SITE_VERIFY_GOOGLE` / `SITE_VERIFY_BING` / `SITE_VERIFY_BAIDU` / `SITE_VERIFY_SHENMA` |

### 方案 B｜Apache 2.4+ 静态托管

1. 执行 `npm run build` 生成 `docs/.vitepress/dist/` 全量静态产物（含 `pagefind/`、`sitemap.xml`、`rss.xml`、`robots.txt`）。
2. 将 `docs/.vitepress/dist/` 同步至站点根目录，并按 [`APACHE-DEPLOY.md`](APACHE-DEPLOY.md) 部署 [`deploy/apache/.htaccess`](deploy/apache/.htaccess)。
3. 在配置完 HTTPS SSL 证书后，取消 `.htaccess` 中 HTTPS 与规范域名单跳 `301` 注释并逐项验证状态码与响应头。

---

## 商业透明、隐私边界与联系纠错

- **商业合作披露**：详见站点 [`/disclosure/`](docs/disclosure/index.md) 与 [`/editorial/`](docs/editorial/index.md)。商业推广位与客观评测严格分离，所有推广外链统一标示 `rel="nofollow sponsored noopener noreferrer"` 并在邻近区清晰声明可能带来佣金。
- **隐私承诺**：所有交互工具（核对表、计算器、晚高峰记录器、Pagefind 搜索）均在用户浏览器本地运行，零后端上报，不收集节点订阅链接、账号或密码。
- **联系与勘误**：站长 Telegram `@XXFF555333`（仅用于 `jichangxianlu.com` 本站内容勘误与联系）。
