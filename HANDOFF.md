# HANDOFF｜项目维护、迭代与回退交接手册

## 一、快速本地启动与私有预览

需要 **Node.js >= 20**（推荐 Node 22，已写入 `.node-version`）。

```bash
# 1. 安装依赖（锁定版本）
npm install

# 2. 构建私有预览静态包（INDEXABLE=false + Pagefind 检索索引）
npm run build:preview

# 3. 仅在 127.0.0.1 启动本地私有预览
npm run preview
# 访问 http://127.0.0.1:4173/
```

## 二、完整工程命令索引

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 本地热更新开发服务（`127.0.0.1:5173`，`INDEXABLE=false`） |
| `npm run check` | TypeScript 全量静态类型检查 |
| `npm test` | 执行 23 项强制核心规则与 V5.0 边界反例单元测试（Vitest） |
| `SOURCE_DIR=<资料目录> npm run data:import` | 幂等重导十份资料与品牌库 V5.0（隔离私有参数） |
| `npm run data:validate` / `data:audit` | 核对 79/560/716/14/23 基线并刷新 `DATA-AUDIT.md` |
| `npm run research:recalculate` | 独立复算研究一 79 家线路术语分布与研究二报价分组 |
| `npm run keywords:expand` / `audit` / `benchmark` | V5.0 八方向 122,400 候选词扩容、审计与 50K/120K 双规模隔离容量基准 |
| `npm run pages:queries` / `ownership` / `v50:audit` | 生成 V5.0 十大核心报告、前后对照与 5-gram 查重矩阵 |
| `npm run promo:verify` | 双态构建验证 `PROMO_ENABLED=false` 时零推广链接且客观排序一致 |
| `npm run serp:import [file]` / `serp:diff` / `growth:weekly` | 离线导入授权 SERP/GSC/Bing 数据、差异对比与手动周报 |
| `npm run pages:matrix` / `pages:upgrade-plan` | 生成全站页面矩阵与迭代规划 |
| `npm run content:count` / `content:audit` | 实测 HTML 去重有效汉字数（校验万字支柱）与排版质量审计 |
| `npm run links:graph` / `links:audit` / `links:recommend` | 提取构建产物真实内链图谱并校验 0 断链 0 孤页 |
| `npm run seo:audit` / `privacy:audit` | 校验 SEO/FAQPage 0 错位与公开产物隐私安全隔离 |
| `npm run build:preview` / `search:index` | 构建私有预览（`noindex`）并生成 Pagefind 静态索引 |
| `npm run test:e2e` / `visual:audit` | 真浏览器 6 视口（360–1920px）端到端验收与参考图对比 |
| `INDEXABLE=false npm run release:check` | 一键执行全部 14 项静态构建验收 |
| `npm run indexnow` | 默认 `--dry-run` 安全模式查看待提交规范 URL |
| `npm run build:production` | 受 `private/reports/RELEASE-APPROVAL.json` 保护的正式构建闸门 |
| `npm run pack:private` | 清理旧归档并生成轻量纯净源码包 `private-release/jichangxianlu-v5.0-src.zip` |

## 三、正式上线审批与回退流程

1. **前置人工审核清单**：
   - 目视复核 `screenshots/home-desktop-1280.png` 与 `screenshots/home-mobile-390.png` 对照设计定稿；
   - 审核 14 条双值冲突套餐及光速云商业展示授权状态；
   - 如需在生产环境开启收录，确认 `INDEXABLE=true`（仓库 `npm run build` 默认行为）并在真实 Apache 或 Cloudflare Pages 环境验证 `robots.txt` 与 `sitemap.xml`。
2. **解锁正式构建闸门**：仅在获得人工明确书面批准后，更新 `private/reports/RELEASE-APPROVAL.json` 中的 `status: "APPROVED"`、`approvedBy`、`expiresOn` 与 `approvedPaths`。
3. **版本回退**：
   - 代码与内容层：`git log --oneline` 定位稳定提交后通过 `git revert <sha>` 安全回退；
   - 静态部署层：详见 [`APACHE-DEPLOY.md`](APACHE-DEPLOY.md) 中的 `.htaccess` 隔离与软链接原子回退步骤；
   - 源码包恢复：解压 `jichangxianlu-v5.0-src.zip` 后运行 `npm install && npm run build:preview` 即可完整还原。
