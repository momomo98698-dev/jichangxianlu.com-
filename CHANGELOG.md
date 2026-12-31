# CHANGELOG｜变更记录

## V5.0.0（2026-12-31）

- **Phase 00**：初始化 `jichangxianlu.com` 仓库，解压并校验 `jichangxianlu-C1-assets.zip` 全部 19 项文件 SHA-256，登记 10 份授权源资料指纹。
- **Phase 01**：构建幂等数据导入、校验与独立复算管线，完成 79 家品牌（34 推广组 + 45 中立组）、560 条套餐行、544 条可拆价记录、716 个报价分支、14 条双值冲突隔离、23 项问题登记、34/34 推广链接哈希校验、研究一第 13 区线路术语精确复算（28/27/11/40/41/42）及四大知识库导入（28 客户端、48 免费资源、50 SW 教程、45 AI 工具）。
- **Phase 02**：搭建 VitePress + Vue 3 + TypeScript 原创 C1.0 简白编辑部主题，严格还原桌面端与移动端参考图结构，实现 4 款纯本地原创工具、SVG 编辑图表、5 大频道筛选组件与原生 `<dialog>` Pagefind 检索弹窗。
- **Phase 03**：完成首页、万字 S++ 核心支柱指南、3 篇深度研究文章、24 个核心专题、5 大独立频道、6 大客户端平台入口、28 份独立客户端详情页、光速云主档、套餐价格、评测方法、原创研究及站点治理与 HTML 网站地图页面。
- **Phase 04–05**：实现 8,795 词候选词库与 64 组意图聚类、50,000 行隔离容量基准测试、SERP 离线导入/差异对比与每周手动增长分析模板。
- **Phase 06–07**：完成 20 项强制核心测试、构建与 Pagefind 检索验收、全站内容/内链/SEO/隐私审计、6 视口真实浏览器 E2E 与截图视觉对照、Apache 部署文档、完整维护台账及轻量纯净源码 ZIP 交付。
- **V5.0.1 增量完善（2026-12-31）**：
  - 经站长明确授权开启 34 家推广资格品牌（`JC-001`–`JC-034`）经 SHA-256 校验的注册入口（`rel="nofollow sponsored noopener noreferrer"`），45 家非推广品牌（`JC-035`–`JC-079`）严格 0 导流，并新增 `npm run promo:verify` 验证 `PROMO_ENABLED=false` 时 0 外链且客观排序完全一致；
  - 为 `/brands/` 新增 79 家品牌逐行展开全部 560 条原始套餐、折算月均与 23 项问题标注抽屉；
  - 为 `/prices/` 新增全库 716 个报价分支实时检索器（含严格单月购买资格开关与 16 条双值冲突/非标隔离专属页签）；
  - 深化五大频道说明正文并微调首页桌面纵向韵律（1280×1926 实测与 C1 参考图高宽比吻合度达 99.7%）。
- **V5.0.2 模式 C 全站多级页面 SEO/GEO/AEO 深度升级（2026-12-31）**：
  - 按《全站多级页面 SEO/GEO/AEO 深度升级指令 V5.0》完成 48 个页面原址深度升级与去重（5 个核心决策枢纽/主档/研究页、5 大频道首页、4 款工具页、6 个客户端平台页、28 个独立客户端实体页），全站去重可见 HTML 有效汉字从 `131,968` 增至 **`200,129`**（净增 `+68,161` 字），薄弱未达标页数由 `47` 归零为 **`0`**；
  - 彻底清除 28 款客户端详情页跨页模板重复，全站双口径中文正文 5-gram Jaccard 最高值从 `0.8015` 降至 **`0.0484`**（`≥ 0.80` 为 `0` 对）；
  - 交付全部 10 份核心 V5.0 强制报告（`PAGE-AUDIT.csv`、`PAGE-DEPTH-MANIFEST.json`、`PAGE-DECISIONS.csv`、`CONTENT-FINGERPRINTS.json`、`CONTENT-QUALITY-REPORT.csv`、`CONTENT-GAP-REPORT.csv`、`INTERNAL-LINK-GRAPH.json`、`PILLAR-LINK-REPORT.csv`、`SEO-AUDIT.md`、`ANSWER-REGISTRY.json`）及 `pages:queries`、`pages:ownership`、`PROTECTION-LEVELS.json`、`CHANGE-IMPACT.json`、`ROLLBACK.md`；
  - 新增 4 项 V5.0 模式 C 旧站回归拦截测试（保护级防误判、5-gram 查重、BFS 最短跳数、丢失 URL/误注 noindex/错域 Canonical/失锚拦截），并通过 `manualChunks` 拆分数据域实现 VitePress `0` 构建警告，Pagefind 索引扩容至 **57,127 词**。
- **V5.0.3 全站关键词与高价值自然搜索入口扩容（2026-12-31）**：
  - 按《SEO/GEO/AEO 全站关键词与搜索入口扩容指令 V5.0》上线 `scripts/keywords-expand-v50.mjs`（`npm run keywords:expand`），产出 **122,400** 条唯一规范候选词（8 大方向各 **15,300** 条且求和与全站唯一数精确一致，**22/22** 核心战略词衍生去重 `1,468–23,719` 条，去重并集 `103,679`、重叠 `91,702`，**62** 个意图簇 0 失效 URL，**0** 条虚构搜索量/CPC/KD 指标，完成固定随机种子 **400/400** 分层机审抽检）；
  - 上线 `scripts/keywords-benchmark-dual.mjs`（`npm run keywords:benchmark`），独立完成 **50,000 行**与 **120,000 行**双规模隔离容量基准测试（均含全唯一与 10% 精确重复混合集、冷启 1 次 + 热启 3 次、100 固定查询 p50/p95、幂等重导、中断恢复及 `C vs C++` / `1.1 vs 1.10` / 跨站隔离边界校验）；
  - 零门页化新建 **5 个高价值自然搜索入口页**（`/topics/iepl-vs-iplc/`、`/topics/direct-vs-relay/`、`/topics/isp-guide/`、`/topics/node-regions/`、`/brands/conflicts/`，实测去重正文 3,393–4,258 汉字），自然打通 7 个父级专题/网站地图双向内链，保持首页 C1.0 零变动；全站扩容至 **90 页（88 Sitemap URL）**、**219,997 去重汉字**、**3,810 条实链（≤ 2 跳）**、**81 页 / 291 条 `ANSWER-REGISTRY`**、Pagefind **89 页 / 61,044 词**；
  - 新增回归用例 `C05` 与私有草稿哨兵文件（`private/drafts/sentinel-marker.md`），经 `release:check` 14/14 PASS、`promo:verify` PASS、真浏览器 6 视口 E2E（含 12/12 Pagefind 与哨兵零命中）及视觉对比复核全部通过。
- **V5.0.4 上线前深度体检与 SEO/GEO/AEO 零缺口终验升级（2026-12-31）**：
  - **严格隔离 `private/`**：离线词库全量输出至 `private/reports/`，`.gitignore`、Git 索引与源码打包脚本全面排除整个 `private/` 目录，新增检查型 `.github/workflows/ci.yml`（只检不部署）并加固全部 11 个脚本支持无 `private/` 环境独立运行；
  - **内容、去重、表格与双栏目录清零缺陷**：深化 `/tools/`（1,773 → 2,520+ 字）与 `/software/`（2,165 → 2,480+ 字）令全部枢纽严格 `≥ 2,200`；差异化 6 个客户端平台描述与筛选提示，令 `crossPageDuplicateParagraphs` 清零为 **`0`**、5-gram Jaccard 最高降至 **`0.0412`**；改造 `ClientExplorer`/`AiToolExplorer`/`FreeResourceExplorer`/`PriceExplorer`/`HomeLayout` 与 `stability` 观察表令全站 `constantColumnTables` 从 `19` 清零为 **`0`**；为宽版数据页引入顶部横向目录栏并拉齐双栏阅读区栅格，彻底消除双栏目录留白；
  - **结构化、OG 图与官方外链终验**：精简超长标题令全部 90 页 `<title> ≤ 48` 字符、`description ≥ 40` 字；补齐 `/404.html` 面包屑实现 **89/89 非首页 `BreadcrumbList` 零缺失**；使用 `sharp` 为重点页生成 **26 张定制 `1200×630` C1.0 风格 PNG OG 图** 并全站覆盖 `90/90`；为 3 篇核心研究文章与 `/software/` 补齐 IETF RFC（9293/5681/3393/8290/7011/9000/8446/4271）、NIST、Chrome DevTools、sing-box 与 MetaCubeX 一手官方来源，全站 127 条官方外链实测 `121` 条 HTTP 200、`0` 条 HTTP 404（6 个消费类 WAF 站如实标 `NEEDS_HUMAN_REVIEW`）；
  - **双构建隐私审计与 CWV/a11y 实验室审计**：通过 `audit:dual-build`（`production` + `no-promo` 双态均 0 隐私泄漏、0 推广串扰）与 `audit:cwv-a11y`（18 次桌面/移动实测：最大 LCP `268ms`、CLS `0`、TBT `0ms`、a11y 问题 `0`）。
- **V5.0.5 P0/P1/P2 全战略词库扩容与 6 个高价值自然搜索入口升级（2026-12-31）**：
  - **128,000 唯一规范词与 28 战略词全达标**：升级 `scripts/keywords-expand-v50.mjs`，8 大方向（`核心行业词`、`商业选购词`、`品牌实体词`、`套餐数据词`、`价格比较词`、`技术知识词`、`自然语言问答词`、`动态增长词`）各扩容至 **16,000** 条（全站 **128,000**，精确求和一致、0 虚构指标、全量隔离在 `private/reports/`）；全部 **28 个 P0（15）+ P1（13）专属战略词**各自衍生 `1,120–14,238` 条（28/28 `PASS`），P2 九大技术长尾域 `9/9 PASS`；
  - **新增 6 个 P0/P1 高价值自然搜索入口页与 6 张 `1200×630` 定制 OG 图**：上线 `/topics/is-dedicated-worth-it/`、`/topics/peak-congestion-causes/`、`/topics/dedicated-vs-regular/`、`/topics/plan-value-guide/`、`/topics/monthly-vs-annual/`、`/topics/route-verification/`（纯正文 3,477–4,398 字，全站扩容至 **96 页 / 94 Sitemap URL / 249,831 去重汉字 / 4,336 实链 ≤ 2 跳 / 95 面包屑 / 87 FAQ / 32 张定制 OG 图**）；
  - **净化 Pagefind 搜索摘要与弹窗体验**：为页头、页脚、弹窗、面包屑、侧栏与横向目录添加 `data-pagefind-ignore="all"`，彻底消除摘要中 `完整搜索页 > 站点导航` 噪点，并在搜索弹窗新增 P0/P1 快捷检索词与 20 条展示；通过全套双构建隐私/SEO、14/14 `release:check`、127 外链（0 个 404）、6 视口 E2E（14/14 Pagefind）、视觉对比、CWV/a11y 与 50K/120K 隔离压测。
- **V5.0.6 性能极速瘦身、计算器一键联动、阅读体验与 100 页里程碑品牌档案升级（2026-12-31）**：
  - **首页主图 AVIF/WebP 瘦身与 Apache MIME 补齐**：新增 `scripts/optimize-images.mjs` 生成 768w/1536w AVIF + WebP + 压缩 PNG 回退（4 主图从 `7,254.1 KB` 降至 AVIF **`303.4 KB`**，降幅 **`95.8%`**），`HomeLayout.vue` 启用 `<picture>` 响应式加载并压缩全部 36 张 OG PNG，首页总传输从 `8,536.5 KB` 降至 `1,451.2 KB`（本地未启用 Brotli 口径），LCP 降至 `156ms`；
  - **报价库/品牌库 → 专线价值计算器一键「代入精算」联动**：`CostCalculatorTool.vue` 支持完整 URL 参数自动代入与本地参数链接复制，`PriceExplorer.vue` 与 `BrandExplorer.vue` 每条可拆报价均接入一键精算链接并通过真浏览器 E2E 校验；
  - **阅读体验与港台术语增强**：`DocLayout.vue` 新增原生 `IntersectionObserver` 右侧目录滚动高亮（ScrollSpy）与无障碍悬浮「返回顶部」按钮，`/topics/protocols/` 新增两岸三地（简繁）核心线路术语对照表；
  - **新增 4 份高关注度品牌深度档案（全站达成 100 页 / 98 Sitemap URL）**：择优上线 `/brands/jilianyun/`（`JC-007` 极连云）、`/brands/huanqiuti/`（`JC-030` 环球梯）、`/brands/sogoyun/`（`JC-022` SOGO云）与 `/brands/ermaoyun/`（`JC-014` 二猫云），全站达 **267,458 去重汉字 / 4,600 实链 / 99 面包屑 / 91 FAQ / 36 张定制 OG 图 / Pagefind 99 页 69,339 词 / 70 意图簇**，双构建隐私审计（含 5 份品牌主档 `no-promo` 零外链）、6 视口 E2E、视觉对照与 CWV/a11y 全量 `PASS`。
