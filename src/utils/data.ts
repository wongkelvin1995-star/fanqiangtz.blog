import brandsJson from '../data/generated/brands.json';
import speedJson from '../data/generated/speedtests.json';

type Prices = Partial<Record<'月付' | '季付' | '半年付' | '年付' | '两年付' | '三年付', number>>;
export interface CyclicPlan { name: string; gbPerMonth: number; prices: Prices; note?: string }
export interface TestRecord { type: string; kind: string; header: string; lines: string[]; date?: string; pending?: boolean }
export interface Brand {
  slug: string; order: number; name: string; mono: string; englishName?: string; aliases: string[]; founded?: string;
  positioning?: string; providerAdvantage?: string; providerAudience?: string; affiliateUrl?: string; officialUrl?: string; officialUrlStatus: string; officialVerifiedAt?: string;
  nodes: { text: string; count?: number; countPlus: boolean; regions: string[]; regionCounts: { region: string; count: number }[]; lineType?: string; lineDetail: string[]; protocol?: string; multiplier?: string };
  plans: {
    cyclic: CyclicPlan[]; longCycle: string[];
    mini: { name: string; gbPerMonth: number; yearPrice: number; note?: string }[];
    packs: { name: string; gb: number; price: number; note?: string }[];
    custom: { name: string; gbPerMonth?: number; monthPrice: number; note?: string }[];
  };
  trafficRules: string[];
  devices: { deviceText?: string; unlimited: boolean; platforms: string[]; usage?: string; subscription?: string; subscriptionLevel: string; thirdParty?: string; thirdPartyLevel: string; download?: string; other?: string };
  media: { streaming: string[]; ai: string[]; crossBorder?: string; notes: string[]; disclaimer?: string };
  coupon?: { code: string; discount?: string; applies?: string; excludes?: string; limit?: string };
  service: { channels?: string; hours?: string; refund?: string; trial?: string; payment?: string; antiFraud?: string; other: string[] };
  steps: string[];
  tests: TestRecord[];
  derived: {
    minMonthly?: number; entryGB?: number; maxGB?: number; cycles: string[]; hasHalfYear: boolean; bestYearlyPerGB?: number; bestMonthlyPerGB?: number;
    miniYear?: number; hasPacks: boolean; hasCustom: boolean; hasLatencyChart: boolean; hasOwnerTest: boolean; hasProviderTest: boolean; regionCount: number;
  };
  verificationStatus: string; checkedAt: string; sources: string[]; missing: string[]; issues: string[];
}
export interface Speedtest {
  id: string; brandSlug: string; brandName: string; dateText: string; dateExact: string | null; dateRange: string[]; timeWindow: string; location: string;
  isp: null; device: null; software: null; period?: string; source?: string; protocol: string | null; metric: string;
  total: number; responded: number; timeouts: number; timeoutNodes: string[]; rate: number; avg: number; min: number; max: number;
  regions: { region: string; nodes: number; responded: number; avg: number | null; min: number | null; max: number | null; timeoutOnly?: boolean }[];
  auxiliary: string | null; lowNodes: string | null; highNodes: string | null; abnormal: string | null; nodeNote: string | null;
  download: null; upload: null; jitter: null; packetLoss: null; image: { src: string; width: number; height: number } | null; verification: string;
}

export const brands: Brand[] = brandsJson as unknown as Brand[];
export const speedtests: Speedtest[] = speedJson as unknown as Speedtest[];

export const brandBySlug = (slug: string) => brands.find((b) => b.slug === slug);
export const testsForBrand = (slug: string) => speedtests.filter((t) => t.brandSlug === slug);

/** 默认导航顺序：资料完整度（有测速、有退款/客服资料）优先，其次最低已知月付价格。纯规则排序，不含推广加权。 */
export function completeness(b: Brand) {
  let s = 0;
  if (b.derived.hasLatencyChart) s += 2;
  if (b.derived.hasOwnerTest) s += 1;
  if (b.derived.hasProviderTest) s += 1;
  if (b.service.refund) s += 1;
  if (b.service.channels) s += 1;
  if (b.service.payment) s += 1;
  if (b.nodes.protocol) s += 1;
  if (b.nodes.multiplier) s += 1;
  return s; // 满分 9
}

export const defaultOrder = [...brands].sort(
  (a, b) => completeness(b) - completeness(a) || (a.derived.minMonthly ?? 999) - (b.derived.minMonthly ?? 999) || a.order - b.order,
);

export const yuan = (n?: number | null) => (n == null ? '—' : `¥${+n.toFixed(2)}`);
export const gb = (n?: number | null) => (n == null ? '—' : `${n} GB`);

export const CYCLES = ['月付', '季付', '半年付', '年付', '两年付', '三年付'] as const;
export const CYCLE_MONTHS: Record<string, number> = { 月付: 1, 季付: 3, 半年付: 6, 年付: 12, 两年付: 24, 三年付: 36 };

export const subscriptionLabel: Record<string, string> = {
  yes: '提供订阅链接', no: '不提供订阅链接', discouraged: '官方不推荐订阅链接', ask: '需向客服确认', unknown: '资料未说明',
};
export const thirdPartyLabel: Record<string, string> = {
  yes: '支持第三方客户端', no: '不支持第三方客户端', discouraged: '官方不推荐第三方客户端', ask: '第三方客户端需客服确认', unknown: '资料未说明',
};

/** 首页与导航统计：全部由数据计算 */
export function stats(articleCount: number) {
  const planCount = brands.reduce((s, b) => s + b.plans.cyclic.length + b.plans.mini.length + b.plans.packs.length + b.plans.custom.length, 0);
  const minMonthly = Math.min(...brands.map((b) => b.derived.minMonthly ?? 999));
  return {
    brands: brands.length,
    plans: planCount,
    articles: articleCount,
    speedtests: speedtests.length,
    speedImages: speedtests.filter((t) => t.image).length,
    minMonthly,
    dataDate: brands[0]?.checkedAt ?? '',
  };
}
