import type { Theme } from 'vitepress';
import Layout from './layouts/Layout.vue';
import './styles/main.css';

import EvidenceChecklistTool from './components/EvidenceChecklistTool.vue';
import CostCalculatorTool from './components/CostCalculatorTool.vue';
import PeakLoggerTool from './components/PeakLoggerTool.vue';
import BrandExplorer from './components/BrandExplorer.vue';
import ClientExplorer from './components/ClientExplorer.vue';
import FreeResourceExplorer from './components/FreeResourceExplorer.vue';
import SoftwareExplorer from './components/SoftwareExplorer.vue';
import AiToolExplorer from './components/AiToolExplorer.vue';
import RouteMentionsChart from './components/RouteMentionsChart.vue';
import FullSearchPanel from './components/FullSearchPanel.vue';
import BrandRegisterCta from './components/BrandRegisterCta.vue';
import PriceExplorer from './components/PriceExplorer.vue';

export default {
  Layout,
  enhanceApp({ app }) {
    app.component('EvidenceChecklistTool', EvidenceChecklistTool);
    app.component('CostCalculatorTool', CostCalculatorTool);
    app.component('PeakLoggerTool', PeakLoggerTool);
    app.component('BrandExplorer', BrandExplorer);
    app.component('ClientExplorer', ClientExplorer);
    app.component('FreeResourceExplorer', FreeResourceExplorer);
    app.component('SoftwareExplorer', SoftwareExplorer);
    app.component('AiToolExplorer', AiToolExplorer);
    app.component('RouteMentionsChart', RouteMentionsChart);
    app.component('FullSearchPanel', FullSearchPanel);
    app.component('BrandRegisterCta', BrandRegisterCta);
    app.component('PriceExplorer', PriceExplorer);
  },
} satisfies Theme;
