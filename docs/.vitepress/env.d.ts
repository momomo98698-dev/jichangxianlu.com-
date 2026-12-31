declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>;
  export default component;
}

declare module '../scripts/build-production.mjs' {
  export function validateReleaseApproval(
    approval: Record<string, unknown> | null,
    nowDateStr?: string
  ): { approved: boolean; reason: string };
}

declare const __RR_INDEXABLE__: boolean;
declare const __RR_PROMO_ENABLED__: boolean;
