<script setup lang="ts">
import { ref, computed } from 'vue';
import clientsRaw from '@approved/clients.json';

const props = defineProps<{
  platformFilter?: string;
}>();

const query = ref('');
const selectedPlatform = ref(props.platformFilter || 'all');

const platformOptions = [
  { id: 'all', label: '全部平台（28 款）', href: '/clients/' },
  { id: 'windows', label: 'Windows', href: '/clients/windows/' },
  { id: 'macos', label: 'macOS', href: '/clients/macos/' },
  { id: 'android', label: 'Android', href: '/clients/android/' },
  { id: 'ios', label: 'iOS / iPadOS', href: '/clients/ios/' },
  { id: 'linux', label: 'Linux', href: '/clients/linux/' },
  { id: 'openwrt', label: '路由器与 OpenWrt', href: '/clients/openwrt/' },
];

const statusSummaryByPlatform: Record<string, string> = {
  all: '涵盖六大系统与多类代理内核；软件客户端本身不含节点服务，选型时请与机场套餐及协议格式分开核对。',
  windows: '面向 Windows 桌面环境，重点核对 x64/ARM64 架构、系统代理与 WinTUN 虚拟网卡权限边界。',
  macos: '面向 macOS 桌面环境，重点区分 Apple Silicon 与 Intel 安装包及 Network Extension 授权差异。',
  android: '面向 Android 移动设备，重点核实官方 APK 包名、arm64-v8a 架构与单应用 VpnService 通道互斥规则。',
  ios: '面向 iOS 与 iPadOS 设备，重点核对外区 App Store 应用编号、付费买断归属与扩展内存上限。',
  linux: '面向 Linux 桌面与服务器环境，重点核对发行版包格式、systemd 守护进程与 SSH 防失联策略。',
  openwrt: '面向 OpenWrt 与 ImmortalWrt 软路由环境，重点核实固件版本、firewall4 防火墙世代与闪存余量。',
};

function formatOfficialLabel(url: string): string {
  if (!url) return '待核验';
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'github.com') {
      const segs = u.pathname.split('/').filter(Boolean).slice(0, 2);
      return segs.length ? `github.com/${segs.join('/')}` : host;
    }
    if (host === 'apps.apple.com') {
      const idM = /id\d+/.exec(u.pathname);
      return idM ? `App Store (${idM[0]})` : 'apps.apple.com';
    }
    const cleanPath = u.pathname.replace(/\/$/, '');
    return cleanPath && cleanPath.length <= 24 ? `${host}${cleanPath}` : host;
  } catch {
    return '官方入口';
  }
}

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  return clientsRaw.filter((c) => {
    if (selectedPlatform.value !== 'all' && !c.platforms.includes(selectedPlatform.value)) return false;
    if (q) {
      const hay = `${c.name} ${c.clientId} ${c.platformsRaw} ${c.researchFocus} ${c.facts}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
});
</script>

<template>
  <section aria-labelledby="client-explorer-heading">
    <div class="rr-panel rr-panel--tinted">
      <h2 id="client-explorer-heading" style="margin-top: 0; border: none; padding: 0;">按系统与内核筛选客户端（共 {{ clientsRaw.length }} 份档案）</h2>
      <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px;">
        <a
          v-for="p in platformOptions"
          :key="p.id"
          :href="p.href"
          :class="['rr-btn', selectedPlatform === p.id ? 'rr-btn--primary' : '']"
          style="text-decoration: none;"
        >
          {{ p.label }}
        </a>
      </div>
      <div class="rr-field" style="max-width: 420px;">
        <label for="cl-q">检索客户端名称、内核或协议（如 Mihomo、sing-box、TUN、Shadowrocket）</label>
        <input id="cl-q" v-model="query" type="search" placeholder="输入客户端名或技术关键词..." />
      </div>
      <p style="font-size: 13px; color: #555; margin: 10px 0 0;">
        当前筛选命中 <strong>{{ filtered.length }}</strong> 款：{{ statusSummaryByPlatform[selectedPlatform] || statusSummaryByPlatform.all }}
      </p>
    </div>

    <div class="rr-table-scroll" tabindex="0" role="region" aria-label="客户端总览表">
      <table class="rr-route-table" style="font-size: 14px;">
        <thead>
          <tr>
            <th scope="col">客户端名称</th>
            <th scope="col">适用系统</th>
            <th scope="col">核心研究方向与功能事实</th>
            <th scope="col">官方项目入口</th>
            <th scope="col" style="text-align: center;">详情页</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in filtered" :key="c.clientId">
            <th scope="row" style="font-size: 15px;">
              <a :href="c.canonicalPath">{{ c.name }}</a>
              <div style="font-family: var(--rr-font-mono); font-size: 11.5px; color: #666; font-weight: 400;">{{ c.clientId }}</div>
            </th>
            <td>{{ c.platformsRaw }}</td>
            <td>
              <strong>{{ c.researchFocus }}</strong>
              <div style="font-size: 13px; color: #444; margin-top: 3px;">{{ c.facts }}</div>
            </td>
            <td>
              <a
                v-if="c.officialUrl"
                :href="c.officialUrl"
                target="_blank"
                rel="noopener noreferrer"
                style="color: #950421; text-decoration: underline; word-break: break-all; font-size: 13px;"
              >
                {{ formatOfficialLabel(c.officialUrl) }}
              </a>
              <span v-else>待核验</span>
            </td>
            <td style="text-align: center;">
              <a :href="c.canonicalPath" style="color: #950421; font-weight: 700; text-decoration: underline;">{{ c.name }} 档案</a>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
