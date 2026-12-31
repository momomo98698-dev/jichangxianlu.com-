<script setup lang="ts">
import { ref } from 'vue';

const promoEnabled = typeof __RR_PROMO_ENABLED__ !== 'undefined' ? __RR_PROMO_ENABLED__ : true;
const openGroup = ref<string | null>(null);

function toggleGroup(id: string) {
  openGroup.value = openGroup.value === id ? null : id;
}

function closeGroup() {
  openGroup.value = null;
}

const routeRows = [
  { name: '直连', href: '/topics/direct/', focus: '路由跳数、延迟与丢包', status: '未测试' },
  { name: '中转', href: '/topics/relay/', focus: '中转节点与路径稳定性', status: '未测试' },
  { name: '专线', href: '/topics/dedicated/', focus: '覆盖区段、带宽与可用性', status: '未测试' },
];

const group1Topics = [
  { label: '机场推荐', href: '/topics/choose/' },
  { label: '机场对比', href: '/topics/compare/' },
  { label: '专线机场', href: '/topics/dedicated/' },
  { label: '稳定机场', href: '/topics/stability/' },
  { label: '机场评测', href: '/topics/reviews/' },
  { label: '直连线路', href: '/topics/direct/' },
  { label: '中转线路', href: '/topics/relay/' },
  { label: '备用机场', href: '/topics/backup/' },
];

const group2TopicsRow1 = [
  { label: '月付机场', href: '/topics/monthly/' },
  { label: '不限时机场', href: '/topics/volume/' },
  { label: '大流量机场', href: '/topics/bulk/' },
  { label: '多设备机场', href: '/topics/devices/' },
];
const group2TopicsRow2 = [
  { label: '远程办公', href: '/topics/office/' },
  { label: '视频会议', href: '/topics/meeting/' },
  { label: '在线观影', href: '/topics/video/' },
  { label: '轻度使用', href: '/topics/light/' },
];

const group3TopicsRow1 = [
  { label: '机场测速', href: '/topics/speed/' },
  { label: '晚高峰测速', href: '/topics/peak/' },
  { label: '节点倍率', href: '/topics/multiplier/' },
  { label: '流量重置', href: '/topics/reset/' },
];
const group3TopicsRow2 = [
  { label: '延迟与丢包', href: '/topics/latency/' },
  { label: '线路协议', href: '/topics/protocols/' },
  { label: '节点超时', href: '/topics/timeout/' },
  { label: 'VPN区别', href: '/topics/vpn/' },
];

const article3Anchors = [
  { label: '协议对比', href: '/articles/choose-protocol/#protocol-compare' },
  { label: '兼容性', href: '/articles/choose-protocol/#compatibility' },
  { label: '加密方式', href: '/articles/choose-protocol/#encryption' },
  { label: '传输效率', href: '/articles/choose-protocol/#transport-efficiency' },
];

const mobileAccordionGroups = [
  {
    id: 'group-choose',
    title: '线路选购',
    icon: 'layers',
    items: group1Topics,
  },
  {
    id: 'group-scenarios',
    title: '场景选购',
    icon: 'pin',
    items: [...group2TopicsRow1, ...group2TopicsRow2],
  },
  {
    id: 'group-tech',
    title: '线路技术',
    icon: 'route',
    items: [...group3TopicsRow1, ...group3TopicsRow2],
  },
];

const resourceChannels = [
  { title: '客户端大全', sub: '选系统', href: '/clients/' },
  { title: '机场品牌库', sub: '查档案', href: '/brands/' },
  { title: '免费资源', sub: '开源资料', href: '/free/' },
  { title: '软件与教程', sub: '测试教程', href: '/software/' },
  { title: 'AI 工具', sub: '整理笔记', href: '/ai/' },
];
</script>

<template>
  <main id="main-content" class="rr-container">
    <!-- 02 主编专题首屏 -->
    <section class="rr-hero" aria-labelledby="home-hero-heading">
      <div class="rr-hero-head">
        <div class="rr-eyebrow">
          <span class="rr-eyebrow-badge">主编专题</span>
          <span class="rr-eyebrow-line" aria-hidden="true"></span>
        </div>
        <h1 id="home-hero-heading" class="rr-hero-title">
          专线，<br />值得多花钱吗？
        </h1>
      </div>

      <div class="rr-hero-visual">
        <picture>
          <source
            type="image/avif"
            srcset="/images/fiber-768.avif 768w, /images/fiber.avif 1536w"
            sizes="(max-width: 860px) 100vw, 560px"
          />
          <source
            type="image/webp"
            srcset="/images/fiber-768.webp 768w, /images/fiber.webp 1536w"
            sizes="(max-width: 860px) 100vw, 560px"
          />
          <img
            src="/images/fiber.png"
            alt="深红色光纤束示意主视觉"
            width="1536"
            height="1024"
            fetchpriority="high"
            decoding="async"
            class="rr-hero-fiber"
          />
        </picture>
      </div>

      <div class="rr-hero-foot">
        <div class="rr-hero-links">
          <a href="/guides/airport-lines/" class="rr-hero-link rr-hero-link--primary">
            <span>选购指南</span>
            <svg class="rr-chevron" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M9 5L16 12L9 19" />
            </svg>
          </a>
          <a href="/prices/" class="rr-hero-link">
            <span>套餐价格</span>
            <svg class="rr-chevron" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M9 5L16 12L9 19" />
            </svg>
          </a>
          <a href="/methodology/" class="rr-hero-link">
            <span>评测方法</span>
            <svg class="rr-chevron" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M9 5L16 12L9 19" />
            </svg>
          </a>
        </div>
        <p class="rr-hero-disambig">
          看懂线路差异，选对适合自己的机场。本站研究互联网代理线路（直连、中转、IEPL、IPLC、BGP），与航空机场及航线信息无关。
        </p>
      </div>
    </section>

    <!-- 03 线路评测 -->
    <section class="rr-editorial-band" aria-labelledby="home-routes-heading">
      <div class="rr-band-heading">
        <h2 id="home-routes-heading" class="rr-band-title">线路评测</h2>
        <span class="rr-band-rule" aria-hidden="true"></span>
      </div>

      <div>
        <div class="rr-table-scroll" tabindex="0" role="region" aria-labelledby="home-routes-heading">
          <table class="rr-route-table" data-c1-untested-spec="true">
            <thead>
              <tr>
                <th scope="col">线路类型</th>
                <th scope="col">核对重点</th>
                <th scope="col">实测状态</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in routeRows" :key="row.href">
                <th scope="row">
                  <a :href="row.href">{{ row.name }}</a>
                </th>
                <td>{{ row.focus }}</td>
                <td class="rr-status-untested">{{ row.status }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 移动端双入口：证据核对表 | 费用试算 -->
        <div class="rr-mobile-quicktools" aria-label="快捷核对工具">
          <a href="/tools/check/" class="rr-quicktool-btn">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M4 2H20V22H4Z M7 8L9 10L14 5 M7 16H17" />
            </svg>
            <span>证据核对表</span>
            <svg class="rr-chevron" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M9 5L16 12L9 19" />
            </svg>
          </a>
          <a href="/tools/cost/" class="rr-quicktool-btn">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M4 2H20V22H4Z M8 6H16V9H8Z M8 13H9 M15 13H16 M8 17H9 M15 17H16" />
            </svg>
            <span>费用试算</span>
            <svg class="rr-chevron" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M9 5L16 12L9 19" />
            </svg>
          </a>
        </div>
      </div>
    </section>

    <!-- 04 主题索引（桌面端：第一组 8 个线路选购专题横向文本索引） -->
    <section class="rr-editorial-band rr-section-topics-desktop" aria-labelledby="home-topics-heading">
      <div class="rr-band-heading">
        <h2 id="home-topics-heading" class="rr-band-title">主题索引</h2>
        <span class="rr-band-rule" aria-hidden="true"></span>
      </div>
      <nav aria-label="线路选购专题索引">
        <ul class="rr-topic-inline">
          <li v-for="topic in group1Topics" :key="topic.href">
            <a :href="topic.href">{{ topic.label }}</a>
          </li>
        </ul>
      </nav>
    </section>

    <!-- 移动端三组专题折叠入口（线路选购 / 场景选购 / 线路技术，支持键盘与 Esc 关闭） -->
    <section class="rr-mobile-accordions" aria-label="专题分类折叠索引" @keydown.escape="closeGroup">
      <div v-for="grp in mobileAccordionGroups" :key="grp.id" class="rr-acc-item">
        <button
          type="button"
          class="rr-acc-trigger"
          :aria-expanded="openGroup === grp.id ? 'true' : 'false'"
          :aria-controls="'acc-panel-' + grp.id"
          @click="toggleGroup(grp.id)"
        >
          <span class="rr-acc-left">
            <svg v-if="grp.icon === 'layers'" class="rr-acc-icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M2 7L12 2L22 7L12 12Z M2 12L12 17L22 12 M2 17L12 22L22 17" />
            </svg>
            <svg v-else-if="grp.icon === 'pin'" class="rr-acc-icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 22Q-3 6 12 2Q27 6 12 22 M15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10" />
            </svg>
            <svg v-else class="rr-acc-icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M2 6H14M19 6H22M2 12H5M10 12H22M2 18H14M19 18H22 M14 4H19V8H14Z M5 10H10V14H5Z M14 16H19V20H14Z" />
            </svg>
            <span>{{ grp.title }}</span>
          </span>
          <svg class="rr-acc-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M5 9L12 16L19 9" />
          </svg>
        </button>

        <div
          :id="'acc-panel-' + grp.id"
          class="rr-acc-panel"
          :hidden="openGroup !== grp.id"
        >
          <ul class="rr-acc-grid">
            <li v-for="t in grp.items" :key="t.href">
              <a :href="t.href">{{ t.label }}</a>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <!-- 05 资料索引（五大独立常设频道） -->
    <section class="rr-editorial-band" aria-labelledby="home-resources-heading">
      <div class="rr-band-heading">
        <h2 id="home-resources-heading" class="rr-band-title">资料索引</h2>
        <span class="rr-band-rule" aria-hidden="true"></span>
      </div>

      <div class="rr-channels-grid">
        <a v-for="ch in resourceChannels" :key="ch.href" :href="ch.href" class="rr-channel-col">
          <span class="rr-channel-title">{{ ch.title }}</span>
          <span class="rr-channel-sub">
            <span>{{ ch.sub }}</span>
            <svg class="rr-chevron" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M9 5L16 12L9 19" />
            </svg>
          </span>
          <span class="rr-channel-mobile-arrow" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 5L16 12L9 19" />
            </svg>
          </span>
        </a>
      </div>
    </section>

    <!-- 06 研究与文章 -->
    <section class="rr-editorial-band rr-editorial-band--articles" aria-labelledby="home-articles-heading">
      <div class="rr-band-heading">
        <h2 id="home-articles-heading" class="rr-band-title">研究与文章</h2>
        <span class="rr-band-rule" aria-hidden="true"></span>
      </div>

      <div class="rr-article-list">
        <!-- 01 -->
        <article class="rr-article-row">
          <div class="rr-article-num" aria-hidden="true">01</div>
          <a href="/articles/latency-vs-speed/" class="rr-article-thumb" aria-label="阅读文章：低延迟就一定更快吗？">
            <picture>
              <source type="image/avif" srcset="/images/router-768.avif 768w, /images/router.avif 1536w" sizes="(max-width: 860px) 136px, 240px" />
              <source type="image/webp" srcset="/images/router-768.webp 768w, /images/router.webp 1536w" sizes="(max-width: 860px) 136px, 240px" />
              <img src="/images/router.png" alt="白色无线路由器产品配图（示意非实测照片）" width="1536" height="1024" loading="lazy" decoding="async" />
            </picture>
          </a>
          <div class="rr-article-body">
            <h3 class="rr-article-title">
              <a href="/articles/latency-vs-speed/">低延迟就一定更快吗？</a>
            </h3>
            <p class="rr-article-excerpt">
              延迟只是网络体验的一部分，实际速度还受带宽、路由路径、拥塞时段等因素影响。本文结合常见场景，分析低延迟的真正意义。
            </p>
            <div class="rr-article-sublinks" aria-label="线路技术专题">
              <ul class="rr-sublink-row">
                <li v-for="t in group3TopicsRow1" :key="t.href"><a :href="t.href">{{ t.label }}</a></li>
              </ul>
              <ul class="rr-sublink-row">
                <li v-for="t in group3TopicsRow2" :key="t.href"><a :href="t.href">{{ t.label }}</a></li>
              </ul>
            </div>
          </div>
        </article>

        <!-- 02 -->
        <article class="rr-article-row">
          <div class="rr-article-num" aria-hidden="true">02</div>
          <a href="/articles/annual-vs-volume/" class="rr-article-thumb" aria-label="阅读文章：年付与总量包，怎么算？">
            <picture>
              <source type="image/avif" srcset="/images/cable-768.avif 768w, /images/cable.avif 1536w" sizes="(max-width: 860px) 136px, 240px" />
              <source type="image/webp" srcset="/images/cable-768.webp 768w, /images/cable.webp 1536w" sizes="(max-width: 860px) 136px, 240px" />
              <img src="/images/cable.png" alt="深红色网线水晶头近景配图（示意非实测照片）" width="1536" height="1024" loading="lazy" decoding="async" />
            </picture>
          </a>
          <div class="rr-article-body">
            <h3 class="rr-article-title">
              <a href="/articles/annual-vs-volume/">年付与总量包，怎么算？</a>
            </h3>
            <p class="rr-article-excerpt">
              按预计使用月数，比较首次支出、有效期、流量重置与未使用额度。本文从实际成本、流量规划与周期限制出发，比较两种方案的适用边界。
            </p>
            <div class="rr-article-sublinks" aria-label="场景选购专题">
              <ul class="rr-sublink-row">
                <li v-for="t in group2TopicsRow1" :key="t.href"><a :href="t.href">{{ t.label }}</a></li>
              </ul>
              <ul class="rr-sublink-row">
                <li v-for="t in group2TopicsRow2" :key="t.href"><a :href="t.href">{{ t.label }}</a></li>
              </ul>
            </div>
          </div>
        </article>

        <!-- 03 -->
        <article class="rr-article-row">
          <div class="rr-article-num" aria-hidden="true">03</div>
          <a href="/articles/choose-protocol/" class="rr-article-thumb" aria-label="阅读文章：线路协议，应该怎么选？">
            <picture>
              <source type="image/avif" srcset="/images/port-768.avif 768w, /images/port.avif 1536w" sizes="(max-width: 860px) 136px, 240px" />
              <source type="image/webp" srcset="/images/port-768.webp 768w, /images/port.webp 1536w" sizes="(max-width: 860px) 136px, 240px" />
              <img src="/images/port.png" alt="网络端口与红色网线连接配图（示意非实测照片）" width="1536" height="1024" loading="lazy" decoding="async" />
            </picture>
          </a>
          <div class="rr-article-body">
            <h3 class="rr-article-title">
              <a href="/articles/choose-protocol/">线路协议，应该怎么选？</a>
            </h3>
            <p class="rr-article-excerpt">
              不同的线路协议在速度、稳定性与兼容性上各有取舍。本文梳理常见协议的特点与适用场景，帮助你根据网络环境与使用需求做出选择。
            </p>
            <div class="rr-article-sublinks" aria-label="协议选型核心锚点">
              <ul class="rr-sublink-row">
                <li v-for="a in article3Anchors" :key="a.href"><a :href="a.href">{{ a.label }}</a></li>
              </ul>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- 07 光速云商业展示（位于研究与文章之后、页脚之前，受 __RR_PROMO_ENABLED__ 严格门控） -->
    <aside v-if="promoEnabled" class="rr-promo-wrap" aria-label="商业推广展示区域" data-ad="true">
      <div class="rr-promo-bar">
        <div class="rr-promo-head">
          <span class="rr-promo-accent" aria-hidden="true"></span>
          <div class="rr-promo-identity">
            <div class="rr-promo-title-line">光速云 · 商业推广</div>
            <div class="rr-promo-disclosure">含推广链接，通过链接注册可能为本站带来佣金</div>
          </div>
        </div>

        <div class="rr-promo-meta">
          <span>套餐与评测</span>
          <span>轻量B版</span>
          <span>99元/年</span>
          <span>月均8.25元</span>
          <span>资料确认日2026-12-27</span>
          <span>未测试</span>
        </div>

        <a href="/brands/guangsuyun/" class="rr-promo-cta">
          <span>查看档案</span>
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9 5L16 12L9 19" />
          </svg>
        </a>
      </div>
    </aside>
  </main>
</template>
