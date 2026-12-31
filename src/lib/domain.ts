/**
 * 机场线路（jichangxianlu.com）核心客观研究与核算引擎
 * 纯函数实现，供前端工具组件、数据校验与单元测试共用。
 * 商业展示开关（promoEnabled）严禁影响任何客观排序、计算与研究结论。
 */

export type BillingPeriod = '月' | '季' | '半年' | '年' | '两年' | '三年' | '次' | '天' | '未知';

export interface PlanCostInput {
  label: string;
  initialPrice: number | null;
  currency: string;
  period: BillingPeriod;
  /** 每周期流量或一次性总流量（GB） */
  quotaGb: number | null;
  /** 是否按周期刷新（true=月/周期重置，false=一次性总量） */
  recurringReset: boolean;
  /** 节点倍率，未知或0需独立处理 */
  multiplier: number | null;
  /** 用户预计每月实际传输流量（GB） */
  expectedMonthlyGb: number | null;
  /** 用户预计实际使用月数 */
  expectedMonths: number | null;
  /** 输入用量是否已是乘过倍率后的计费流量 */
  alreadyBilled?: boolean;
  /** 是否有有效单月购买资格 */
  supportsSingleMonth?: boolean;
  /** 优惠状态：active / expired / excluded / none */
  couponStatus?: 'active' | 'expired' | 'excluded' | 'none';
  couponCode?: string;
  couponDiscountRate?: number; // e.g. 0.9 for 9折
  planRowId?: string;
  hasConflict?: boolean;
}

export interface PlanCostResult {
  label: string;
  currency: string;
  valid: boolean;
  errors: string[];
  warnings: string[];
  ineligibleReasons: string[];
  /** 实际首付（不套用过期或被排除的优惠码） */
  actualInitialPayment: number | null;
  /** 同周期折算月均（仅月/季/半年/年/两年/三年换算；次与天不换算） */
  monthlyEquivalent: number | null;
  /** 是否具备真实单月付款资格（禁止将年付折算混入月付榜） */
  monthlyEligible: boolean;
  /** 预计总计费流量（GB） */
  billedTrafficGb: number | null;
  /** 周期内有效可用实际流量（GB，按倍率折算） */
  effectiveUsableGb: number | null;
  /** 预计在 expectedMonths 内的总支出 */
  estimatedTotalCost: number | null;
  /** 预计有效月均支出（按实际使用月数摊销） */
  estimatedEffectiveMonthlyCost: number | null;
  /** 是否预计超额 */
  willExceedQuota: boolean | null;
  /** 闲置/未用额度估算（GB） */
  unusedQuotaGb: number | null;
}

export interface ComparePlansResult {
  planA: PlanCostResult;
  planB: PlanCostResult;
  comparable: boolean;
  /** planB - planA 的预计总支出差额（仅同币种且均有效时计算） */
  costDifference: number | null;
  incomparableReason: string | null;
}

/** 固定排除自动套用 AMM 优惠码的光速云特殊套餐 */
export const AMM_EXCLUDED_PLAN_IDS = new Set<string>(['JC-001-P01', 'JC-001-P02']);

export function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function periodToMonths(period: BillingPeriod): number | null {
  switch (period) {
    case '月':
      return 1;
    case '季':
      return 3;
    case '半年':
      return 6;
    case '年':
      return 12;
    case '两年':
      return 24;
    case '三年':
      return 36;
    default:
      return null;
  }
}

/**
 * 流量倍率换算：
 * - 实际传输流量 × 倍率 = 计费流量
 * - 若输入已标明为计费流量，禁止二次相乘
 * - 倍率为 0、负值或未知时独立处理，严禁除零
 */
export function calculateBilledTraffic(params: {
  trafficGb: number | null;
  multiplier: number | null;
  alreadyBilled?: boolean;
}): {
  billedGb: number | null;
  actualEquivalentGb: number | null;
  mode: 'normal' | 'already_billed' | 'zero_rate' | 'invalid' | 'unknown';
  note: string;
} {
  const { trafficGb, multiplier, alreadyBilled = false } = params;
  if (trafficGb === null || Number.isNaN(trafficGb)) {
    return { billedGb: null, actualEquivalentGb: null, mode: 'unknown', note: '流量输入缺失，无法计算。' };
  }
  if (trafficGb < 0) {
    return { billedGb: null, actualEquivalentGb: null, mode: 'invalid', note: '流量不能为负值。' };
  }
  if (multiplier !== null && multiplier < 0) {
    return { billedGb: null, actualEquivalentGb: null, mode: 'invalid', note: '节点倍率不能为负值。' };
  }
  if (alreadyBilled) {
    if (multiplier === null || multiplier === 0) {
      return {
        billedGb: round2(trafficGb),
        actualEquivalentGb: null,
        mode: 'already_billed',
        note: '输入值已为计费流量，严禁重复乘倍率；倍率未知或为 0 时不反推实际传输量。',
      };
    }
    return {
      billedGb: round2(trafficGb),
      actualEquivalentGb: round2(trafficGb / multiplier),
      mode: 'already_billed',
      note: '输入值已为计费流量，保持原值不重复乘倍率，并反算对应实际传输流量。',
    };
  }
  if (multiplier === null) {
    return { billedGb: null, actualEquivalentGb: round2(trafficGb), mode: 'unknown', note: '节点倍率未知，仅保留实际传输量，不推算计费量。' };
  }
  if (multiplier === 0) {
    return {
      billedGb: 0,
      actualEquivalentGb: round2(trafficGb),
      mode: 'zero_rate',
      note: '0 倍率（免费/公益节点规则）按 0 计费量独立记录，禁止将 0 作为除数折算可用总量。',
    };
  }
  return {
    billedGb: round2(trafficGb * multiplier),
    actualEquivalentGb: round2(trafficGb),
    mode: 'normal',
    note: `按实际传输量 × ${multiplier} 倍率计算计费流量。`,
  };
}

/**
 * 判断优惠码是否允许应用到目标套餐
 */
export function isCouponApplicable(input: {
  planRowId?: string;
  couponCode?: string;
  couponStatus?: 'active' | 'expired' | 'excluded' | 'none';
}): { allowed: boolean; reason: string | null } {
  const code = (input.couponCode || '').trim().toUpperCase();
  if (!code || input.couponStatus === 'none' || !input.couponStatus) {
    return { allowed: false, reason: null };
  }
  if (input.couponStatus === 'expired') {
    return { allowed: false, reason: `优惠码 ${code} 已过期，按原价核算。` };
  }
  if (input.couponStatus === 'excluded') {
    return { allowed: false, reason: `该套餐明确排除优惠码 ${code}，不自动折价。` };
  }
  if (code === 'AMM' && input.planRowId && AMM_EXCLUDED_PLAN_IDS.has(input.planRowId)) {
    return {
      allowed: false,
      reason: `依据原资料条款，${input.planRowId}（光速云永久C/轻量B）不支持优惠打折，禁止自动套用 AMM。`,
    };
  }
  return { allowed: true, reason: null };
}

export function evaluatePlanCost(input: PlanCostInput): PlanCostResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const ineligibleReasons: string[] = [];

  if (input.hasConflict) {
    warnings.push('该记录存在双值或字段冲突，已隔离，不参与自动优劣比较。');
  }
  if (input.initialPrice === null || Number.isNaN(input.initialPrice)) {
    errors.push('首付金额未知，无法完成费用折算。');
  } else if (input.initialPrice < 0) {
    errors.push('首付金额不能为负值。');
  }
  if (input.quotaGb !== null && input.quotaGb < 0) {
    errors.push('套餐流量额度不能为负值。');
  }
  if (input.multiplier !== null && input.multiplier < 0) {
    errors.push('节点倍率不能为负值。');
  }
  if (input.expectedMonthlyGb !== null && input.expectedMonthlyGb < 0) {
    errors.push('预计月用量不能为负值。');
  }
  if (input.expectedMonths !== null && input.expectedMonths <= 0) {
    errors.push('预计使用月数必须大于 0（禁止零分母或负值）。');
  }

  const couponCheck = isCouponApplicable(input);
  if (couponCheck.reason) {
    warnings.push(couponCheck.reason);
  }

  if (errors.length > 0 || input.hasConflict) {
    return {
      label: input.label,
      currency: input.currency || '未知',
      valid: false,
      errors,
      warnings,
      ineligibleReasons: input.hasConflict ? ['双值冲突记录禁止自动比较'] : ['输入缺失或非法'],
      actualInitialPayment: null,
      monthlyEquivalent: null,
      monthlyEligible: false,
      billedTrafficGb: null,
      effectiveUsableGb: null,
      estimatedTotalCost: null,
      estimatedEffectiveMonthlyCost: null,
      willExceedQuota: null,
      unusedQuotaGb: null,
    };
  }

  let actualInitialPayment = input.initialPrice as number;
  if (couponCheck.allowed && input.couponDiscountRate && input.couponDiscountRate > 0 && input.couponDiscountRate < 1) {
    actualInitialPayment = round2(actualInitialPayment * input.couponDiscountRate);
  } else {
    actualInitialPayment = round2(actualInitialPayment);
  }

  const periodMonths = periodToMonths(input.period);
  const monthlyEquivalent = periodMonths ? round2(actualInitialPayment / periodMonths) : null;
  const monthlyEligible = input.period === '月' && input.supportsSingleMonth !== false;
  if (!monthlyEligible && input.period !== '月') {
    ineligibleReasons.push(`周期为「${input.period}」，月均折算仅作分摊参考，不具备单月付费资格，不进入月付榜。`);
  }

  const months = input.expectedMonths ?? (periodMonths ?? 1);
  let cyclesNeeded = 1;
  if (periodMonths && input.recurringReset) {
    cyclesNeeded = Math.ceil(months / periodMonths);
  }
  const estimatedTotalCost = round2(actualInitialPayment * cyclesNeeded);
  const estimatedEffectiveMonthlyCost = months > 0 ? round2(estimatedTotalCost / months) : null;

  let billedTrafficGb: number | null = null;
  let effectiveUsableGb: number | null = null;
  let willExceedQuota: boolean | null = null;
  let unusedQuotaGb: number | null = null;

  if (input.expectedMonthlyGb !== null) {
    const totalExpectedRaw = round2(input.expectedMonthlyGb * months);
    const trafficCalc = calculateBilledTraffic({
      trafficGb: totalExpectedRaw,
      multiplier: input.multiplier,
      alreadyBilled: input.alreadyBilled,
    });
    billedTrafficGb = trafficCalc.billedGb;
    if (trafficCalc.mode === 'zero_rate' || trafficCalc.mode === 'unknown') {
      warnings.push(trafficCalc.note);
    }
  }

  if (input.quotaGb !== null) {
    const totalQuotaBilled = input.recurringReset ? round2(input.quotaGb * months) : round2(input.quotaGb);
    if (input.multiplier !== null && input.multiplier > 0) {
      effectiveUsableGb = round2(totalQuotaBilled / input.multiplier);
    } else if (input.multiplier === 0) {
      effectiveUsableGb = null;
      warnings.push('倍率为 0，不执行 quota / multiplier 除法运算。');
    }

    if (billedTrafficGb !== null) {
      willExceedQuota = billedTrafficGb > totalQuotaBilled;
      unusedQuotaGb = willExceedQuota ? 0 : round2(totalQuotaBilled - billedTrafficGb);
    }
  }

  return {
    label: input.label,
    currency: input.currency || '元',
    valid: true,
    errors,
    warnings,
    ineligibleReasons,
    actualInitialPayment,
    monthlyEquivalent,
    monthlyEligible,
    billedTrafficGb,
    effectiveUsableGb,
    estimatedTotalCost,
    estimatedEffectiveMonthlyCost,
    willExceedQuota,
    unusedQuotaGb,
  };
}

export function comparePlans(a: PlanCostInput, b: PlanCostInput): ComparePlansResult {
  const planA = evaluatePlanCost(a);
  const planB = evaluatePlanCost(b);

  if (!planA.valid || !planB.valid) {
    return {
      planA,
      planB,
      comparable: false,
      costDifference: null,
      incomparableReason: '至少一个方案存在缺失字段、非法输入或冲突标记，无法计算差额。',
    };
  }
  if (planA.currency !== planB.currency) {
    return {
      planA,
      planB,
      comparable: false,
      costDifference: null,
      incomparableReason: `币种不一致（${planA.currency} vs ${planB.currency}），严禁未经授权汇率换算直接相减。`,
    };
  }
  if (planA.estimatedTotalCost === null || planB.estimatedTotalCost === null) {
    return {
      planA,
      planB,
      comparable: false,
      costDifference: null,
      incomparableReason: '预计总支出不可计算。',
    };
  }
  return {
    planA,
    planB,
    comparable: true,
    costDifference: round2(planB.estimatedTotalCost - planA.estimatedTotalCost),
    incomparableReason: null,
  };
}

/**
 * 线路证据核对表判定逻辑（禁止把缺乏证据直接定性为造假）
 */
export type EvidenceVerdict =
  | '有来源'
  | '条件不足'
  | '来源冲突'
  | '仅商家声明'
  | '未测试'
  | '需补充';

export interface RouteEvidenceInput {
  routeClaim: string;
  planName: string;
  isp: string;
  region: string;
  entryInfo: string;
  transportDesc: string;
  multiplier: string;
  speedLimit: string;
  timeWindow: string;
  evidenceSource: 'none' | 'merchant_only' | 'public_doc' | 'authorized_test' | 'conflict';
  statusHistory: 'unchanged' | 'changed' | 'unknown';
}

export interface RouteEvidenceItem {
  field: string;
  verdict: EvidenceVerdict;
  detail: string;
}

export function evaluateRouteEvidence(input: RouteEvidenceInput): {
  items: RouteEvidenceItem[];
  summaryNote: string;
} {
  const items: RouteEvidenceItem[] = [];

  // 1. 线路宣传与来源
  if (!input.routeClaim.trim()) {
    items.push({ field: '线路宣传类型', verdict: '需补充', detail: '尚未填写待核对的线路标签（如直连/中转/IEPL/IPLC/BGP）。' });
  } else if (input.evidenceSource === 'conflict') {
    items.push({ field: '线路宣传类型', verdict: '来源冲突', detail: '不同页面或历史快照对线路描述存在矛盾，需保留双方原话待补证。' });
  } else if (input.evidenceSource === 'merchant_only' || input.evidenceSource === 'none') {
    items.push({ field: '线路宣传类型', verdict: '仅商家声明', detail: '目前仅见商家宣传或无第三方交叉证据；缺乏证据不能直接认定造假，但也不构成已核实结论。' });
  } else if (input.evidenceSource === 'public_doc') {
    items.push({ field: '线路宣传类型', verdict: '有来源', detail: '存在公开文档或套餐条款原文可查，仍需核对是否覆盖当前所购套餐。' });
  } else {
    items.push({ field: '线路宣传类型', verdict: '有来源', detail: '附有明确授权测试记录，仍仅代表测试条件与时间窗口内的观察。' });
  }

  // 2. 适用套餐与覆盖范围
  items.push({
    field: '适用套餐与覆盖区段',
    verdict: input.planName.trim() && input.transportDesc.trim() ? (input.evidenceSource === 'merchant_only' ? '仅商家声明' : '有来源') : '条件不足',
    detail: input.planName.trim() && input.transportDesc.trim()
      ? `已标注套餐「${input.planName.trim()}」及传输说明，需核实是否全节点适用。`
      : '未同时写明适用套餐与入口/传输/出口区段，无法判断专线覆盖边界。',
  });

  // 3. 运营商与地区边界
  items.push({
    field: '运营商与节点地区',
    verdict: input.isp.trim() && input.region.trim() ? '有来源' : '条件不足',
    detail: input.isp.trim() && input.region.trim()
      ? `已限定本地运营商（${input.isp.trim()}）与节点地区（${input.region.trim()}）。`
      : '缺少本地运营商或节点地区信息，不同网络出口表现不可混为一谈。',
  });

  // 4. 入口与传输说明
  items.push({
    field: '入口信息与传输说明',
    verdict: input.entryInfo.trim() ? (input.evidenceSource === 'merchant_only' ? '仅商家声明' : '有来源') : '需补充',
    detail: input.entryInfo.trim() ? `记录入口线索：${input.entryInfo.trim()}。` : '未注明国内入口或接入方式，建议先补充官方条款原文。',
  });

  // 5. 倍率与限速条款
  items.push({
    field: '流量倍率与速率限制',
    verdict: input.multiplier.trim() && input.speedLimit.trim() ? '有来源' : '需补充',
    detail: input.multiplier.trim() && input.speedLimit.trim()
      ? `倍率「${input.multiplier.trim()}」，限速说明「${input.speedLimit.trim()}」。`
      : '未完整填写倍率或限速限制，可能影响实际可用流量与吞吐判断。',
  });

  // 6. 实测与时段状态
  items.push({
    field: '时段表现与独立实测',
    verdict: input.evidenceSource === 'authorized_test' && input.timeWindow.trim() ? '有来源' : '未测试',
    detail: input.evidenceSource === 'authorized_test' && input.timeWindow.trim()
      ? `已附授权测试时段「${input.timeWindow.trim()}」，仍需同条件复测。`
      : '缺少本站独立授权实测记录，严格标记为未测试，不推断晚高峰表现。',
  });

  // 7. 历史变更状态
  items.push({
    field: '历史与当前一致性',
    verdict: input.statusHistory === 'changed' ? '来源冲突' : input.statusHistory === 'unknown' ? '条件不足' : '有来源',
    detail:
      input.statusHistory === 'changed'
        ? '历史资料与当前条款存在变化，需以最新核验快照为准。'
        : input.statusHistory === 'unknown'
          ? '未建立历史快照对照，无法确认是否发生线路变更。'
          : '当前核对范围内未发现口径变动，仍需定期复核。',
  });

  return {
    items,
    summaryNote: '核对结论仅反映当前已掌握证据的充分程度：缺乏公开或实测证据时保持「仅商家声明 / 条件不足 / 未测试」，绝不以此直接认定商家造假。',
  };
}

/**
 * 晚高峰与非高峰样本统计引擎
 * 成功率 = 成功次数 / 有效执行次数（失败计入分母，未执行单列；无有效执行返回 null）
 */
export interface PeakSampleRecord {
  id: string;
  isp: string;
  region: string;
  timeWindow: 'peak' | 'off_peak';
  timestamp: string;
  status: 'success' | 'fail' | 'not_executed';
  latencyMs: number | null;
  jitterMs: number | null;
  lossPct: number | null;
  throughputMbps: number | null;
}

export interface PeakGroupStats {
  planned: number;
  success: number;
  fail: number;
  notExecuted: number;
  validExecuted: number;
  successRatePct: number | null;
  medianLatencyMs: number | null;
  p95LatencyMs: number | null;
  medianThroughputMbps: number | null;
}

export function percentile(values: number[], p: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 1) return round2(sorted[0]);
  const rank = (p / 100) * (sorted.length - 1);
  const low = Math.floor(rank);
  const high = Math.ceil(rank);
  const weight = rank - low;
  return round2(sorted[low] + (sorted[high] - sorted[low]) * weight);
}

export function computePeakStats(records: PeakSampleRecord[]): PeakGroupStats {
  const planned = records.length;
  const success = records.filter((r) => r.status === 'success').length;
  const fail = records.filter((r) => r.status === 'fail').length;
  const notExecuted = records.filter((r) => r.status === 'not_executed').length;
  const validExecuted = success + fail;
  const successRatePct = validExecuted > 0 ? round2((success / validExecuted) * 100) : null;

  const latencies = records.filter((r) => r.status === 'success' && r.latencyMs !== null).map((r) => r.latencyMs as number);
  const throughputs = records.filter((r) => r.status === 'success' && r.throughputMbps !== null).map((r) => r.throughputMbps as number);

  return {
    planned,
    success,
    fail,
    notExecuted,
    validExecuted,
    successRatePct,
    medianLatencyMs: percentile(latencies, 50),
    p95LatencyMs: percentile(latencies, 95),
    medianThroughputMbps: percentile(throughputs, 50),
  };
}

/**
 * SERP 统计与对比引擎（对应强制测试用例 9, 10, 11, 12）
 */
export interface SerpResultItem {
  query: string;
  market: string;
  device: 'desktop' | 'mobile';
  url: string;
  host: string;
  organicRank: number | null;
  resultType: 'organic' | 'ad' | 'qa' | 'video' | 'ai_overview';
}

export function countHostAndUrlHits(results: SerpResultItem[]): {
  urlCount: number;
  uniqueHostCount: number;
  byHost: Record<string, { hostHits: 1; urlCount: number; urls: string[] }>;
} {
  const organic = results.filter((r) => r.resultType === 'organic');
  const byHost: Record<string, { hostHits: 1; urlCount: number; urls: string[] }> = {};
  for (const r of organic) {
    const host = r.host.toLowerCase();
    if (!byHost[host]) {
      byHost[host] = { hostHits: 1, urlCount: 0, urls: [] };
    }
    byHost[host].urlCount += 1;
    byHost[host].urls.push(r.url);
  }
  return {
    urlCount: organic.length,
    uniqueHostCount: Object.keys(byHost).length,
    byHost,
  };
}

/**
 * Top10 更替率与退出计算：
 * - 任一期不足 10 条自然结果时不计算 Top10 退出或更替率（返回 null）
 * - 两期完整 Top10 共有 shared 个唯一 URL，更替率 = (10 - shared) / 10 * 100%
 */
export function computeTop10Turnover(
  prevTop10Urls: string[],
  currTop10Urls: string[]
): { turnoverPct: number | null; exitedUrls: string[] | null; reason: string | null } {
  const prevUnique = [...new Set(prevTop10Urls)];
  const currUnique = [...new Set(currTop10Urls)];
  if (prevUnique.length < 10 || currUnique.length < 10) {
    return {
      turnoverPct: null,
      exitedUrls: null,
      reason: `样本不足 10 条（上期 ${prevUnique.length} 条，本期 ${currUnique.length} 条），禁止计算 Top10 退出或更替率。`,
    };
  }
  const prevSet = new Set(prevUnique.slice(0, 10));
  const currSet = new Set(currUnique.slice(0, 10));
  let shared = 0;
  const exitedUrls: string[] = [];
  for (const u of prevSet) {
    if (currSet.has(u)) shared += 1;
    else exitedUrls.push(u);
  }
  return {
    turnoverPct: round2(((10 - shared) / 10) * 100),
    exitedUrls,
    reason: null,
  };
}

/**
 * 排名变化：rank 12 -> 5 返回 +7；采样失败或市场/设备改变返回 null
 */
export function computeRankDelta(params: {
  prevRank: number | null;
  currRank: number | null;
  prevMarket: string;
  currMarket: string;
  prevDevice: string;
  currDevice: string;
  samplingSucceeded: boolean;
}): number | null {
  if (!params.samplingSucceeded) return null;
  if (params.prevMarket !== params.currMarket || params.prevDevice !== params.currDevice) return null;
  if (params.prevRank === null || params.currRank === null) return null;
  return params.prevRank - params.currRank;
}

/**
 * 有效去重 Unicode Han 字符统计（排除导航、页脚、目录、表格、广告、代码、隐藏文字、重复段落）
 */
export function countEffectiveHanCharsFromHtml(html: string): {
  totalHan: number;
  dedupHan: number;
  uniqueParagraphs: number;
  duplicateParagraphsSkipped: number;
} {
  // Isolate <main> or article body if present
  const mainMatch = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  let body = mainMatch ? mainMatch[1] : html;

  // Strip non-body / excluded elements
  const stripTags = [
    'script',
    'style',
    'noscript',
    'template',
    'nav',
    'header',
    'footer',
    'aside',
    'table',
    'figure',
    'pre',
    'code',
    'svg',
    'form',
    'button',
  ];
  for (const tag of stripTags) {
    body = body.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi'), ' ');
  }
  // Strip elements marked hidden, aria-hidden="true", data-ad, data-toc, data-exclude-count
  body = body.replace(/<([a-z0-9]+)\b[^>]*(?:\bhidden\b|aria-hidden=["']true["']|data-ad=["']true["']|data-toc=["']true["']|data-exclude-count=["']true["'])[^>]*>[\s\S]*?<\/\1>/gi, ' ');

  // Extract block segments for paragraph deduplication
  const blocks = body
    .replace(/<\/(p|h1|h2|h3|h4|li|blockquote|div|section|article)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .split(/\n+/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length > 0);

  const seen = new Set<string>();
  let totalHan = 0;
  let dedupHan = 0;
  let uniqueParagraphs = 0;
  let duplicateParagraphsSkipped = 0;

  for (const block of blocks) {
    const hanMatches = block.match(/\p{Script=Han}/gu) || [];
    const count = hanMatches.length;
    if (count === 0) continue;
    totalHan += count;
    const normKey = hanMatches.join('');
    if (seen.has(normKey)) {
      duplicateParagraphsSkipped += 1;
      continue;
    }
    seen.add(normKey);
    uniqueParagraphs += 1;
    dedupHan += count;
  }

  return { totalHan, dedupHan, uniqueParagraphs, duplicateParagraphsSkipped };
}

/**
 * 验证万字核心支柱硬性承诺（>= 10,000 去重有效 Unicode Han 字符，9999 不得通过）
 */
export function passesTenThousandHanGate(dedupHan: number): boolean {
  return dedupHan >= 10000;
}

/**
 * 商业隔离检查：关闭推广后客观品牌列表排序必须 100% 一致
 */
export interface ObjectiveBrandRow {
  brandId: string;
  name: string;
  sourceOrder: number;
  planRowCount: number;
  promoEligible: boolean;
  nonPromotional: boolean;
}

export function sortBrandsObjectively<T extends ObjectiveBrandRow>(
  brands: T[],
  sortBy: 'brandId' | 'planCountDesc' | 'name' = 'brandId',
  _promoEnabled: boolean = false
): T[] {
  // _promoEnabled intentionally ignored: commercial status never affects objective ordering
  const copy = [...brands];
  if (sortBy === 'planCountDesc') {
    return copy.sort((a, b) => b.planRowCount - a.planRowCount || a.brandId.localeCompare(b.brandId));
  }
  if (sortBy === 'name') {
    return copy.sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN') || a.brandId.localeCompare(b.brandId));
  }
  return copy.sort((a, b) => a.brandId.localeCompare(b.brandId));
}

/**
 * V5.0 模式 C 辅助引擎：中文正文 5-gram Jaccard 相似度、BFS 最短点击路径、旧站保护与回归拦截
 */
export function computeChinese5GramJaccard(textA: string, textB: string): number {
  const hanA = (textA.match(/\p{Script=Han}/gu) || []).join('');
  const hanB = (textB.match(/\p{Script=Han}/gu) || []).join('');
  if (hanA.length < 5 || hanB.length < 5) return 0;
  const setA = new Set<string>();
  const setB = new Set<string>();
  for (let i = 0; i <= hanA.length - 5; i++) setA.add(hanA.slice(i, i + 5));
  for (let i = 0; i <= hanB.length - 5; i++) setB.add(hanB.slice(i, i + 5));
  let inter = 0;
  const [small, large] = setA.size < setB.size ? [setA, setB] : [setB, setA];
  for (const g of small) if (large.has(g)) inter += 1;
  const union = setA.size + setB.size - inter;
  return union > 0 ? Number((inter / union).toFixed(4)) : 0;
}

export function computeShortestClickDepths(
  edges: Array<{ from: string; to: string }>,
  startUrl: string = '/'
): Record<string, number> {
  const adj = new Map<string, string[]>();
  for (const e of edges) {
    if (!adj.has(e.from)) adj.set(e.from, []);
    adj.get(e.from)!.push(e.to);
  }
  const dist: Record<string, number> = { [startUrl]: 0 };
  const queue: string[] = [startUrl];
  let idx = 0;
  while (idx < queue.length) {
    const cur = queue[idx++];
    const d = dist[cur];
    for (const next of adj.get(cur) || []) {
      if (dist[next] === undefined) {
        dist[next] = d + 1;
        queue.push(next);
      }
    }
  }
  return dist;
}

export interface LegacyRegressionCheckInput {
  baselineUrls: string[];
  currentUrls: string[];
  pageHtmlByUrl: Record<string, string>;
  expectedDomain: string;
  requiredAnchorsByUrl?: Record<string, string[]>;
  expectIndexable?: boolean;
}

export function detectLegacyRegressions(input: LegacyRegressionCheckInput): {
  passed: boolean;
  issues: Array<{ type: string; url: string; detail: string }>;
} {
  const issues: Array<{ type: string; url: string; detail: string }> = [];
  const currSet = new Set(input.currentUrls);

  for (const u of input.baselineUrls) {
    if (!currSet.has(u)) {
      issues.push({ type: 'BASELINE_URL_LOST', url: u, detail: '基线已有有效 URL 在新构建中丢失' });
    }
  }

  for (const [url, html] of Object.entries(input.pageHtmlByUrl)) {
    const canonM = /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i.exec(html);
    if (canonM && !canonM[1].startsWith(`https://${input.expectedDomain}/`)) {
      issues.push({ type: 'WRONG_DOMAIN_CANONICAL', url, detail: `canonical 指向错误域名: ${canonM[1]}` });
    }
    if (input.expectIndexable && url !== '/404.html' && url !== '/search/') {
      if (/<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html)) {
        issues.push({ type: 'UNEXPECTED_NOINDEX', url, detail: '模板误注入 noindex 标记' });
      }
    }
    const reqAnchors = input.requiredAnchorsByUrl?.[url] || [];
    for (const anc of reqAnchors) {
      if (!new RegExp(`\\bid=["']${anc}["']`, 'i').test(html)) {
        issues.push({ type: 'MISSING_LEGACY_ANCHOR', url, detail: `遗漏已有有效锚点 #${anc}` });
      }
    }
  }

  return { passed: issues.length === 0, issues };
}

export function assignProtectionLevel(params: {
  url: string;
  isCriticalPath: boolean;
  hasSearchData: boolean;
  impressions?: number | null;
  clicks?: number | null;
  hasTechIssue?: boolean;
}): 'L0' | 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'LX' {
  if (params.hasTechIssue) return 'L4';
  if (params.isCriticalPath) return 'L0';
  if (!params.hasSearchData) return 'LX'; // 无站长数据时保守标 LX，绝不判为零价值 L5
  const imp = params.impressions ?? 0;
  const clk = params.clicks ?? 0;
  if (clk > 0) return 'L1';
  if (imp >= 50 && clk === 0) return 'L2';
  return 'L3';
}

