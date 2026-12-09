import type { APIRoute } from 'astro';
import { getArticles } from '../utils/content';
import { brands, speedtests, yuan } from '../utils/data';
import faq from '../data/faq.json';

/** 站内搜索索引：品牌（名称/英文/别名/线路/协议）、文章、测速档案、FAQ */
export const GET: APIRoute = async () => {
  const articles = await getArticles();
  const items = [
    ...brands.map((b) => ({ t: `${b.name}${b.englishName ? ' · ' + b.englishName : ''}`, u: `/brands/${b.slug}/`, k: [b.name, b.englishName, ...b.aliases, b.nodes.lineType, b.nodes.protocol, b.positioning].filter(Boolean).join(' '), d: `品牌资料 · 月付 ${yuan(b.derived.minMonthly)} 起 · 最高 ${b.derived.maxGB} GB/月` })),
    ...articles.map((a) => ({ t: a.data.title, u: a.data.canonicalPath, k: a.data.keywords.join(' ') + ' ' + a.data.group, d: `原创文章 · ${a.data.group}` })),
    ...speedtests.map((s) => ({ t: `${s.brandName} ${s.timeWindow} 节点延迟测速档案`, u: `/speedtest/${s.id}/`, k: `测速 延迟 ${s.brandName} ${s.period}`, d: `测速档案 · 平均 ${s.avg} ms · 响应率 ${s.rate}%` })),
    ...faq.map((f) => ({ t: f.q, u: `/faq/#${f.id}`, k: f.category, d: `常见问题 · ${f.category}` })),
    { t: '梯子套餐成本计算器', u: '/tools/', k: '计算器 年付折月 每GB 流量 价格 工具', d: '研究工具' },
    { t: '梯子品牌对比', u: '/compare/', k: '对比 比较 品牌', d: '研究工具' },
  ];
  return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
