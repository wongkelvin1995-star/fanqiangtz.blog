/**
 * 首页“热门机场推荐”（六家，顺序由站长指定）与“分时段机场推荐参考”表。
 * 所有数字均在构建时取自品牌资料库（brands.json）与测速档案（speedtests.json），不手写数值。
 */
import { brands, speedtests, yuan } from './data';

type Br = (typeof brands)[number];
type Test = (typeof speedtests)[number];

export const bySlug = (slug: string): Br => {
  const b = brands.find((x) => x.slug === slug);
  if (!b) throw new Error(`首页热门推荐缺少品牌 ${slug}`);
  return b;
};
export const testOf = (slug: string): Test | undefined => speedtests.find((t) => t.brandSlug === slug);

const cheapestYear = (b: Br) =>
  b.plans.cyclic
    .filter((p) => p.prices['年付'] !== undefined)
    .map((p) => ({ name: p.name, y: p.prices['年付'] as number, m: (p.prices['年付'] as number) / 12 }))
    .sort((a, c) => a.m - c.m)[0];

const respText = (t: Test) => (t.responded === t.total ? '全部响应' : '中 ' + t.responded + ' 个响应');
const testLine = (slug: string) => {
  const t = testOf(slug);
  if (!t) return '';
  return t.timeWindow + ' 记录中 ' + t.total + ' 个节点' + respText(t) + '，平均延迟 ' + t.avg + ' ms';
};

interface Featured {
  slug: string;
  label: string;
  angle: string;
  slot: string;
  slotKind: string;
  pending?: boolean;
  /** 站长确认的商业关系披露 */
  disclosure?: string;
  text: (b: Br) => string;
}

const defs: Featured[] = [
  {
    slug: 'lingdongyun', label: '灵动云', angle: '综合型机场与长期网络使用推荐', slot: '20:00–21:00', slotKind: '历史观察时段',
    disclosure: '本站与灵动云之间仅为推广返利关系：读者通过本站推广链接购买时，本站可能获得返利；不改变读者支付的价格，本站与灵动云无其他经营关联。',
    text: (b) => {
      const y = cheapestYear(b);
      return `资料称线路为 ${b.nodes.lineType}；全节点 1x、不限同时在线设备。月付 ${yuan(b.derived.minMonthly)} 起（${b.derived.entryGB} GB），顶档每月 ${b.derived.maxGB} GB，提供${b.derived.cycles.join('、')}共 ${b.derived.cycles.length} 种周期，年付折月最低约 ${yuan(y.m)}（${y.name}，${yuan(y.y)}/年），另有年付小包与不限时流量包，适合按用量逐步升级、打算长期使用的读者。2026-11-29 晚间 ${testLine('lingdongyun')}。`;
    },
  },
  {
    slug: 'twilight', label: '暮光加速', angle: '性价比机场与凌晨网络使用参考', slot: '01:00–02:00', slotKind: '历史观察时段',
    text: (b) => {
      const y = cheapestYear(b);
      const std = b.plans.cyclic[1];
      const stdText = std ? std.name + '每月 ' + std.gbPerMonth + ' GB、月付 ' + yuan(std.prices['月付']) + '，' : '';
      return `四档周期套餐月付 ${yuan(b.derived.minMonthly)} 起（${b.derived.entryGB} GB），${stdText}年付折月约 ${yuan(y.m)} 起，适合预算固定的读者。资料称采用 ${b.nodes.lineType}、${b.nodes.protocol} 协议。深夜使用或跨时区办公可参考凌晨 ${testLine('twilight')}；品牌资料也注明套餐优势不代表速度优于其他品牌。`;
    },
  },
  {
    slug: 'flyv', label: 'FLYV', angle: '大流量机场与傍晚网络使用参考', slot: '17:00–18:00', slotKind: '历史观察时段',
    text: (b) =>
      `四档方案从每月 ${b.derived.entryGB} GB（${yuan(b.derived.minMonthly)}/月）到 ${b.derived.maxGB} GB，按地区标注线路：港台 IEPL、日本与新加坡 IPLC / IEPL、美国 BGP 直连优化。资料写明年付约为月付总价的 85%，月内流量用完可购买同档重置包，另有一次性流量包，适合影音娱乐、高频使用的读者。傍晚 ${testLine('flyv')}。`,
  },
  {
    slug: 'wavenet', label: '浪网', angle: '大流量机场与夜间网络使用参考', slot: '22:00–23:00', slotKind: '计划观察时段', pending: true,
    text: (b) => {
      const top = b.plans.cyclic.find((p) => p.gbPerMonth === b.derived.maxGB);
      const ty = top?.prices['年付'];
      const yearText = ty ? '、年付 ' + yuan(ty) + '（折月约 ' + yuan(ty / 12) + '）' : '';
      return `四档都有月付至年付，月付 ${yuan(b.derived.minMonthly)} 起（${b.derived.entryGB} GB），顶档每月 ${b.derived.maxGB} GB${yearText}，是本站收录品牌中最高的月流量档。资料称 ${b.nodes.lineType}、${b.nodes.protocol}、全节点 1x、不限设备，适合流量大、多设备的长期用户。22:00–23:00 时段的实测图尚未提供，`;
    },
  },
  {
    slug: 'invisible', label: '隐形人', angle: '早间网络与日常轻办公参考', slot: '07:00–08:00', slotKind: '历史观察时段',
    text: (b) => {
      const y = cheapestYear(b);
      return `入门档月付 ${yuan(b.derived.minMonthly)} 含 ${b.derived.entryGB} GB，年付 ${yuan(y.y)}（折月约 ${yuan(y.m)}），顶档每月 ${b.derived.maxGB} GB。资料称线路为 ${b.nodes.lineType}，协议 ${b.nodes.protocol}，客户端覆盖 ${b.devices.platforms.join('、')}；周期套餐不限设备，一次性流量包限 1–3 台。早间 ${testLine('invisible')}，可供早间浏览资讯、轻办公的读者参考。`;
    },
  },
  {
    slug: 'laddercloud', label: '梯子云', angle: '下午办公与日常网络使用参考', slot: '14:00–15:00', slotKind: '历史观察时段',
    text: (b) => {
      const y = cheapestYear(b);
      return `四档订阅按用量区分线路：初阶基础中转、中阶 BGP 三网入口优化、高阶 IEPL 专线、顶阶企业级专线集群。月付 ${yuan(b.derived.minMonthly)} 起（${b.derived.entryGB} GB），年付折月约 ${yuan(y.m)} 起，另有 ${yuan(b.derived.miniYear)}/年小包、流量包与独享定制；联系客服可获取通用订阅，用于 Clash、sing-box 等。下午 ${testLine('laddercloud')}（品牌资料总节点数为 ${b.nodes.count} 个）。`;
    },
  },
];

export const featured = defs.map((f) => {
  const b = bySlug(f.slug);
  return { ...f, b, body: f.text(b), test: testOf(f.slug) };
});

export const slotUse: Record<string, string> = {
  '01:00–02:00': '凌晨使用、跨时区办公',
  '07:00–08:00': '早间通勤、资讯浏览',
  '11:00–12:00': '午间日常使用',
  '14:00–15:00': '下午办公、学习与资料查询',
  '17:00–18:00': '傍晚娱乐、影音',
  '20:00–21:00': '晚间高峰、日常长期使用',
  '22:00–23:00': '深夜高流量使用',
};

/** 分时段对照表：全部现有测速记录 + 浪网 22:00–23:00 待补充，按时段排序。 */
export const slotRows: { slot: string; t: Test | undefined; b: Br }[] = [
  ...speedtests.map((t) => ({ slot: t.timeWindow, t, b: bySlug(t.brandSlug) })),
  { slot: '22:00–23:00', t: undefined, b: bySlug('wavenet') },
].sort((a, c) => a.slot.localeCompare(c.slot));
