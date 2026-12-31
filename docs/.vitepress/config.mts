import { defineConfig, type HeadConfig } from 'vitepress';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE_URL = 'https://jichangxianlu.com';
const SITE_NAME = '机场线路';
const SITE_BRAND_EN = 'RouteReview';
const INDEXABLE = process.env.INDEXABLE !== 'false';
const PROMO_ENABLED = process.env.PROMO_ENABLED !== 'false';

// Load approved clients once at build time for accurate SoftwareApplication operatingSystem & free/paid schema
const PLATFORM_LABELS: Record<string, string> = {
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
  android: 'Android',
  ios: 'iOS, iPadOS',
  openwrt: 'OpenWrt',
};
const PAID_CLIENT_IDS = new Set(['shadowrocket', 'quantumult-x', 'stash', 'surge-ios', 'surge-mac', 'potatso']);
const CLIENT_OS_MAP = new Map<string, string>();
try {
  const clientsJson = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../data/approved/clients.json'), 'utf8'));
  for (const c of clientsJson) {
    if (c.clientId && Array.isArray(c.platforms) && c.platforms.length > 0) {
      CLIENT_OS_MAP.set(
        c.clientId,
        c.platforms.map((p: string) => PLATFORM_LABELS[p] || p).join(', ')
      );
    }
  }
} catch {
  // Fallback handled per-page if clients.json is unavailable
}

const OG_IMAGE_MAP: Record<string, string> = {
  'index.md': '/images/og/home.png',
  'guides/airport-lines/index.md': '/images/og/guide-airport-lines.png',
  'prices/index.md': '/images/og/prices.png',
  'methodology/index.md': '/images/og/methodology.png',
  'research/route-mentions/index.md': '/images/og/research-route-mentions.png',
  'brands/index.md': '/images/og/brands.png',
  'brands/guangsuyun/index.md': '/images/og/brands-guangsuyun.png',
  'brands/jilianyun/index.md': '/images/og/brands-jilianyun.png',
  'brands/huanqiuti/index.md': '/images/og/brands-huanqiuti.png',
  'brands/sogoyun/index.md': '/images/og/brands-sogoyun.png',
  'brands/ermaoyun/index.md': '/images/og/brands-ermaoyun.png',
  'brands/conflicts/index.md': '/images/og/brands-conflicts.png',
  'clients/index.md': '/images/og/clients.png',
  'free/index.md': '/images/og/free.png',
  'software/index.md': '/images/og/software.png',
  'ai/index.md': '/images/og/ai.png',
  'tools/index.md': '/images/og/tools.png',
  'tools/check/index.md': '/images/og/tools-check.png',
  'tools/cost/index.md': '/images/og/tools-cost.png',
  'tools/peak-log/index.md': '/images/og/tools-peak-log.png',
  'articles/latency-vs-speed/index.md': '/images/og/article-latency-vs-speed.png',
  'articles/annual-vs-volume/index.md': '/images/og/article-annual-vs-volume.png',
  'articles/choose-protocol/index.md': '/images/og/article-choose-protocol.png',
  'topics/iepl-vs-iplc/index.md': '/images/og/topic-iepl-vs-iplc.png',
  'topics/direct-vs-relay/index.md': '/images/og/topic-direct-vs-relay.png',
  'topics/isp-guide/index.md': '/images/og/topic-isp-guide.png',
  'topics/node-regions/index.md': '/images/og/topic-node-regions.png',
  'topics/dedicated/index.md': '/images/og/topic-dedicated.png',
  'topics/peak/index.md': '/images/og/topic-peak.png',
  'topics/is-dedicated-worth-it/index.md': '/images/og/topic-is-dedicated-worth-it.png',
  'topics/peak-congestion-causes/index.md': '/images/og/topic-peak-congestion-causes.png',
  'topics/dedicated-vs-regular/index.md': '/images/og/topic-dedicated-vs-regular.png',
  'topics/plan-value-guide/index.md': '/images/og/topic-plan-value-guide.png',
  'topics/monthly-vs-annual/index.md': '/images/og/topic-monthly-vs-annual.png',
  'topics/route-verification/index.md': '/images/og/topic-route-verification.png',
};

function resolveOgImage(relativePath: string): string {
  if (OG_IMAGE_MAP[relativePath]) return `${SITE_URL}${OG_IMAGE_MAP[relativePath]}`;
  if (relativePath.startsWith('clients/')) return `${SITE_URL}/images/og/clients.png`;
  if (relativePath.startsWith('topics/')) return `${SITE_URL}/images/og/guide-airport-lines.png`;
  if (relativePath.startsWith('research/')) return `${SITE_URL}/images/og/research-route-mentions.png`;
  if (relativePath.startsWith('brands/')) return `${SITE_URL}/images/og/brands.png`;
  return `${SITE_URL}/images/og/default.png`;
}

function toCanonical(relativePath: string): string {
  if (relativePath === 'index.md') return `${SITE_URL}/`;
  const clean = relativePath
    .replace(/(^|\/)index\.md$/, '$1')
    .replace(/\.md$/, '/');
  return `${SITE_URL}/${clean.replace(/^\/+/, '')}`;
}

export default defineConfig({
  lang: 'zh-CN',
  title: SITE_NAME,
  titleTemplate: ':title｜机场线路',
  description: '看懂线路差异，选对适合自己的机场。独立互联网代理线路研究与专线价值评测平台，覆盖直连、中转、IEPL、IPLC、BGP、节点倍率与晚高峰网络表现。',
  cleanUrls: false,
  lastUpdated: false,
  appearance: false,
  sitemap: undefined,
  markdown: {
    headers: {
      level: [2, 3],
    },
    config(md) {
      // Auto-inject safe rel attributes on external links
      const defaultRender =
        md.renderer.rules.link_open ||
        ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
      md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
        const token = tokens[idx];
        const href = token.attrGet('href') || '';
        if (/^https?:\/\//i.test(href) && !href.startsWith(SITE_URL)) {
          const currentRel = token.attrGet('rel') || '';
          const parts = new Set(currentRel.split(/\s+/).filter(Boolean));
          parts.add('noopener');
          parts.add('noreferrer');
          token.attrSet('rel', [...parts].join(' '));
          token.attrSet('target', '_blank');
        }
        return defaultRender(tokens, idx, options, env, self);
      };

      // Wrap Markdown tables in responsive scroll container so tables span 100% width on desktop & scroll on mobile
      const defaultTableOpen =
        md.renderer.rules.table_open ||
        ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
      const defaultTableClose =
        md.renderer.rules.table_close ||
        ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
      md.renderer.rules.table_open = (tokens, idx, options, env, self) =>
        `<div class="rr-table-scroll" tabindex="0" role="region" aria-label="数据对照表">${defaultTableOpen(tokens, idx, options, env, self)}`;
      md.renderer.rules.table_close = (tokens, idx, options, env, self) =>
        `${defaultTableClose(tokens, idx, options, env, self)}</div>`;
    },
  },
  vite: {
    define: {
      __RR_INDEXABLE__: JSON.stringify(INDEXABLE),
      __RR_PROMO_ENABLED__: JSON.stringify(PROMO_ENABLED),
    },
    resolve: {
      alias: {
        '@approved': path.resolve(__dirname, '../../data/approved'),
        '@lib': path.resolve(__dirname, '../../src/lib'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('data/approved/plans.json')) return 'data-plans';
            if (id.includes('data/approved/offers.json')) return 'data-offers';
            if (id.includes('data/approved/brands.json')) return 'data-brands';
            if (id.includes('data/approved/')) return 'data-kbs';
          },
        },
      },
    },
  },
  head: (() => {
    const heads: HeadConfig[] = [
      ['meta', { charset: 'utf-8' }],
      ['meta', { name: 'viewport', content: 'width=device-width, initial-scale=1.0' }],
      ['meta', { name: 'theme-color', content: '#FFFFFF' }],
      ['link', { rel: 'icon', type: 'image/svg+xml', href: '/icons/mark.svg' }],
      ['meta', { property: 'og:site_name', content: `${SITE_NAME} ${SITE_BRAND_EN}` }],
      ['meta', { property: 'og:locale', content: 'zh_CN' }],
    ];
    // Zero-placeholder verification hooks (emitted only when env vars are supplied)
    if (process.env.SITE_VERIFY_GOOGLE) {
      heads.push(['meta', { name: 'google-site-verification', content: process.env.SITE_VERIFY_GOOGLE }]);
    }
    if (process.env.SITE_VERIFY_BING) {
      heads.push(['meta', { name: 'msvalidate.01', content: process.env.SITE_VERIFY_BING }]);
    }
    if (process.env.SITE_VERIFY_BAIDU) {
      heads.push(['meta', { name: 'baidu-site-verification', content: process.env.SITE_VERIFY_BAIDU }]);
    }
    if (process.env.SITE_VERIFY_SHENMA) {
      heads.push(['meta', { name: 'shenma-site-verification', content: process.env.SITE_VERIFY_SHENMA }]);
    }
    return heads;
  })(),
  transformPageData(pageData) {
    const canonical = toCanonical(pageData.relativePath);
    const fm = pageData.frontmatter || {};
    const isNoIndexPage =
      !INDEXABLE ||
      fm.noindex === true ||
      pageData.relativePath === '404.md' ||
      pageData.relativePath.startsWith('search/');

    const robotsContent = isNoIndexPage ? 'noindex, nofollow' : 'index, follow';
    const title = fm.seoTitle || pageData.title || SITE_NAME;
    const description = fm.description || pageData.description || '看懂线路差异，选对适合自己的机场。';
    const dateModified = typeof fm.dateModified === 'string' ? fm.dateModified : '2026-12-31';
    const datePublished = typeof fm.datePublished === 'string' ? fm.datePublished : '2026-12-27';

    const ogImage = fm.ogImage
      ? fm.ogImage.startsWith('http')
        ? fm.ogImage
        : `${SITE_URL}${fm.ogImage}`
      : resolveOgImage(pageData.relativePath);

    pageData.frontmatter.head = pageData.frontmatter.head || [];
    const is404 = pageData.relativePath === '404.md';
    const pageHead: HeadConfig[] = [
      ['meta', { name: 'robots', content: robotsContent }],
      ...(!is404 ? ([['link', { rel: 'canonical', href: canonical }]] as HeadConfig[]) : []),
      ['meta', { property: 'og:type', content: fm.layout === 'home' ? 'website' : 'article' }],
      ['meta', { property: 'og:title', content: title }],
      ['meta', { property: 'og:description', content: description }],
      ...(!is404 ? ([['meta', { property: 'og:url', content: canonical }]] as HeadConfig[]) : []),
      ['meta', { property: 'og:image', content: ogImage }],
      ['meta', { property: 'og:image:width', content: '1200' }],
      ['meta', { property: 'og:image:height', content: '630' }],
      ['meta', { property: 'og:image:type', content: 'image/png' }],
      ['meta', { property: 'og:image:alt', content: `${title} - 机场线路 RouteReview` }],
      ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
      ['meta', { name: 'twitter:title', content: title }],
      ['meta', { name: 'twitter:description', content: description }],
      ['meta', { name: 'twitter:image', content: ogImage }],
    ];

    // Structured data graph (self-contained #organization & #website + page schema + breadcrumb + FAQPage)
    const orgNode: Record<string, unknown> = {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: SITE_NAME,
      alternateName: SITE_BRAND_EN,
      url: `${SITE_URL}/`,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/icons/mark.svg`,
        width: 64,
        height: 64,
      },
    };
    const websiteNode: Record<string, unknown> = {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: SITE_NAME,
      alternateName: SITE_BRAND_EN,
      inLanguage: 'zh-CN',
      publisher: { '@id': `${SITE_URL}/#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: `${SITE_URL}/search/?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    };

    const graph: Record<string, unknown>[] = [];
    if (pageData.relativePath === 'index.md') {
      graph.push(orgNode, websiteNode);
    } else if (is404) {
      if (Array.isArray(fm.breadcrumbs) && fm.breadcrumbs.length > 0) {
        graph.push({
          '@type': 'BreadcrumbList',
          '@id': `${SITE_URL}/404.html#breadcrumb`,
          itemListElement: fm.breadcrumbs.map((bc: { name: string; path: string }, idx: number) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: bc.name,
            item: bc.path.startsWith('http') ? bc.path : `${SITE_URL}${bc.path}`,
          })),
        });
      }
    } else {
      graph.push(orgNode, websiteNode);
      const schemaType = fm.schemaType || 'Article';
      const baseNode: Record<string, unknown> = {
        '@type': schemaType,
        '@id': `${canonical}#primary`,
        url: canonical,
        name: title,
        headline: fm.h1 || title,
        description,
        inLanguage: 'zh-CN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        publisher: { '@id': `${SITE_URL}/#organization` },
      };
      if (schemaType === 'Article' || schemaType === 'TechArticle') {
        baseNode.datePublished = datePublished;
        baseNode.dateModified = dateModified;
        baseNode.image = ogImage;
        baseNode.mainEntityOfPage = { '@type': 'WebPage', '@id': canonical };
        baseNode.author = { '@id': `${SITE_URL}/#organization` };
      } else if (schemaType === 'WebApplication') {
        // Free first-party browser tools (/tools/*)
        baseNode.applicationCategory = 'UtilitiesApplication';
        baseNode.operatingSystem = 'Any';
        baseNode.isAccessibleForFree = true;
        baseNode.offers = { '@type': 'Offer', price: '0', priceCurrency: 'CNY' };
      } else if (schemaType === 'SoftwareApplication') {
        // Third-party proxy client archives (/clients/*): exact OS, no fabricated 0 CNY Offer
        const clientSlug = pageData.relativePath.replace(/^clients\/|\/index\.md$/g, '');
        baseNode.applicationCategory = 'NetworkingApplication';
        baseNode.operatingSystem = fm.operatingSystem || CLIENT_OS_MAP.get(clientSlug) || 'Cross-Platform';
        baseNode.isAccessibleForFree = !PAID_CLIENT_IDS.has(clientSlug);
      } else if (schemaType === 'Dataset') {
        baseNode.dateModified = dateModified;
        baseNode.creator = { '@id': `${SITE_URL}/#organization` };
        baseNode.license = `${SITE_URL}/editorial/`;
      }
      graph.push(baseNode);

      if (Array.isArray(fm.breadcrumbs) && fm.breadcrumbs.length > 0) {
        graph.push({
          '@type': 'BreadcrumbList',
          '@id': `${canonical}#breadcrumb`,
          itemListElement: fm.breadcrumbs.map((bc: { name: string; path: string }, idx: number) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: bc.name,
            item: bc.path.startsWith('http') ? bc.path : `${SITE_URL}${bc.path}`,
          })),
        });
      }

      if (Array.isArray(fm.faq) && fm.faq.length > 0) {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${canonical}#faq`,
          mainEntity: fm.faq.map((item: { q: string; a: string }) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.a,
            },
          })),
        });
      }
    }

    if (graph.length > 0) {
      pageHead.push([
        'script',
        { type: 'application/ld+json' },
        JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }),
      ]);
    }

    pageData.frontmatter.head.push(...pageHead);
  },
});
