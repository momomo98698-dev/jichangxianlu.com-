# ACCEPTANCE｜逐项验收总表（严格六态口径）

> 验收状态仅使用：`PASS`、`FAIL`、`BLOCKED`、`NOT_RUN`、`NEEDS_HUMAN_REVIEW`、`NOT_APPLICABLE`。AI 自动校验绝不替代真人最终审核。

## 一、本地工程与内容验收（可复现证据）

| 验收项 | 状态 | 实测指标与真实证据路径 |
| --- | --- | --- |
| 01. 完整网站源码、锁文件与 TypeScript 检查 | `PASS` | `package-lock.json` 完整锁定；`npm run check` 退出码 `0` |
| 02. 私有预览构建（`127.0.0.1` + `noindex`） | `PASS` | `npm run build:preview` 生成 **100 个 HTML**（**98 条**规范 Sitemap URL，0 Vite 构建警告）；预览模式 `robots.txt` 输出 `Disallow: /` 且页面输出 `noindex, nofollow` |
| 03. C1.0 视觉素材校验与真实浏览器还原 | `PASS`（自动结构）/ `NEEDS_HUMAN_REVIEW`（终审） | 19/19 素材 SHA-256 匹配；6 视口真实截图落盘 `screenshots/home-*.png`（0 溢出、0 断图、0 首屏遮挡；`visual-audit.json` 桌面/移动归一化差异 18.22% / 19.59%，需真人最终目视确认） |
| 04. 24 个核心专题与 5 大独立频道可达性 | `PASS` | 24 专题 + 5 频道（含 6 平台 + 28 客户端档案 + 光速云主档）全部 200 可达，见 `private/reports/pages-matrix.json` 与 `e2e-report.json` |
| 05. 独立万字核心支柱（`/guides/airport-lines/`） | `PASS` | `npm run content:count` 实测去重可见 HTML 纯中文正文 **23,291 汉字**（阈值 ≥ 10,000，0 重复段落，15/15 章节），见 `private/reports/content-count.json` |
| 06. 品牌数据库 V5.0 与 4 份知识库对账 | `PASS` | `npm run data:validate` 17/17 PASS（79/34/45/560/544/716/14/1/1/6836/876/23/34 + 28/48/50/45），见 `DATA-AUDIT.md` |
| 07. 原创研究一独立复算（第 13 区） | `PASS` | `npm run research:recalculate` 精确复算 `28 / 27 / 11 / 40 / 41 / 42`（0 偏差）与 5 层证据语境分布，见 `private/reports/research-recalculation.json` |
| 08. V5.0 八大方向词库、28 战略词（15 P0 + 13 P1）与双规模压测 | `PASS`（自动结构）/ `NEEDS_HUMAN_REVIEW`（抽检终审） | **128,000** 条唯一规范候选词（8/8 方向各 **16,000** 条、之和严格等于全站唯一数；**28/28** 专属战略词 `15/15 P0` + `13/13 P1` 全部衍生 `1,120–14,238` 条；P2 九大技术长尾域 `9/9` 达标；**70 意图簇** `0` 失效 URL；0 虚构指标；严格隔离在 `private/reports/` 并排除出 `dist/`、Git 与源码包）；50K 与 120K 双规模隔离基准全通过 |
| 09. 23 项强制核心逻辑与 V5.0 回归反例测试 | `PASS` | `npm test` 23/23 全部通过（涵盖 20 项原基线用例 + 4 项旧站回归用例 + C05 关键词与私有哨兵隔离校验，CI 无 `private/` 目录亦可独立通过） |
| 10. 真实 HTML 内链图谱与外部官方引用核验 | `PASS`（0 死链）/ `NEEDS_HUMAN_REVIEW`（6 WAF 站） | `npm run links:audit` 实提取 **4,600 条**真实站内链接（0 断链、0 孤页、0 失效锚点、≤ 2 跳）；`npm run links:external` 核验全部 **129 条**官方外链：**123 条 HTTP 200**、**0 条 HTTP 404**，6 个消费类官网返回反爬 WAF（202/401/403）诚实标待人工浏览器复核 |
| 11. 技术 SEO、BreadcrumbList、FAQPage、OG 图与零常数表 | `PASS` | `npm run seo:audit`：100 页唯一 `<title>` 全部 **≤ 48 字符**、`description` 全部 **≥ 40 字**、**99/99 非首页 `BreadcrumbList` 零缺失**、**91/91 `FAQPage` 与 DOM 0 错位**（331 条 `ANSWER-REGISTRY`）、**100/100 `og:image`（36 张 `sharp` 定制 `1200×630` PNG）**、**`crossPageDuplicateParagraphs = 0`**、**`constantColumnTables = 0`**、双栏目录滚动高亮不留白、0 `**`、0 重复 `<h2>` |
| 12. Pagefind 静态全文检索与哨兵隔离 | `PASS` | 索引 **99 页 / 69,339 词**（已给页头/页脚/弹窗/面包屑/目录加 `data-pagefind-ignore="all"` 清除摘要噪点）；真浏览器 14 类查询（含 `机场线路推荐`、`晚高峰为什么卡` 与私有哨兵零命中）14/14 PASS |
| 13. 双构建隐私隔离（Production + No-Promo）与检查型 CI | `PASS` | `npm run audit:dual-build` 验证 `INDEXABLE=true` 生产构建与 `PROMO_ENABLED=false` 无推广构建（`/brands/` 与全部 5 份品牌主档 0 推广链、79 家客观序 100% 一致）隐私审计均 **0 违规**；已配置只检不部署 `.github/workflows/ci.yml` 且 `.gitignore`/Git/源码包全量排除 `private/` |
| 14. 全站 100 页深度、图片 AVIF/WebP 瘦身、计算器联动与洁净源码包 | `PASS`（本地实验室）/ `NOT_RUN`（真实 CrUX） | 全站去重汉字 **267,458**（支柱 `23,291` ≥ 10,000、全部枢纽/5 份品牌主档 ≥ 2,200、专题/文章/工具/实体 ≥ 1,598 ≥ 900，薄弱页 `0`，5-gram Jaccard 最高 **`0.0412`**）；首页 4 主图 AVIF 压缩率 **`95.8%`**（7.1MB → 303KB）；报价库/品牌库一键「代入精算」至计算器 E2E 通过；6 视口 E2E + 18 次 CWV/a11y 实验室实测全 PASS（a11y 问题 `0`）；纯净源码包 `private-release/jichangxianlu-v5.0-src.zip` 已重打并排除整个 `private/` |

## 二、受授权或环境限制项（诚实标注，绝不冒充通过）

| 验收项 | 状态 | 阻塞或未执行原因 |
| --- | --- | --- |
| 15. 独立网络实测与研究三晚高峰样本 | `BLOCKED` | 未获得自有或明确授权网络环境实测许可；全站统一诚实标注「未测试」，已交付完整方法、工具与复算引擎 |
| 16. 旗舰级双引擎分市场 SERP（300–1000 词）与 GSC/Bing 导入 | `BLOCKED` | 缺少授权市场快照与站长导出；已提供离线导入与差异复算工具 |
| 17. 跨关联站点正文 5-gram / TF-IDF 查重 | `NOT_RUN` | 未提供 8 个关联站点获授权正文快照；仅在定位层完成差异化界定 |
| 18. 真实 Apache 2.4+ 服务器实机验证 | `NOT_RUN` | 当前仅本地开发机环境，无真实 Apache 主机；已交付 `deploy/apache/.htaccess` 与 `APACHE-DEPLOY.md` 14 项核对与回退手册 |
| 19. 正式生产构建、站点级推广外链授权、DNS、远程 Git 推送与索引提交 | `BLOCKED` / `NEEDS_HUMAN_REVIEW` | 未获正式上线人工签署批准；`npm run build:production` 闸门正常拦截（退出码 2），`npm run indexnow` 默认 `--dry-run` |
| 20. 视觉定稿最终人工复核与 14 条双值冲突条款核定 | `NEEDS_HUMAN_REVIEW` | 需项目方对照 `screenshots/*.png` 与参考图做最终视觉签字，并核定 14 条双值冲突套餐及 `JC-014/JC-034/JC-054` 条款 |
