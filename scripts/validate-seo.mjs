#!/usr/bin/env node
/**
 * 构建后 SEO 检查：Title/Description 重复与长度、H1 唯一、Canonical 正确、lang、OG、
 * 图片 Alt、noindex、Sitemap 与实际页面一致、robots、JSON-LD 可解析且不含评分、正文可直接从 HTML 读取、关键词堆砌。
 */
import fs from 'node:fs';
import path from 'node:path';
import { htmlPages, DIST } from './lib/dist.mjs';

const SITE = 'https://fanqiangtz.blog';
const pages = htmlPages();
const errors = [];
const warns = [];
const titles = new Map();
const descs = new Map();
const text = (h) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ');
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const sitemap = fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8');
const smUrls = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
const robots = fs.readFileSync(path.join(DIST, 'robots.txt'), 'utf8');
if (!/Sitemap: https:\/\/fanqiangtz\.blog\/sitemap\.xml/.test(robots)) errors.push('robots.txt 未声明 Sitemap');
if (/Disallow:\s*\/\s*$/m.test(robots)) errors.push('robots.txt 屏蔽了全站');
const report = [];

for (const { file, route } of pages) {
  const h = fs.readFileSync(file, 'utf8');
  const title = decode((h.match(/<title>([^<]*)<\/title>/) || [])[1] ?? '');
  const desc = decode((h.match(/<meta name="description" content="([^"]*)"/) || [])[1] ?? '');
  const canon = (h.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  const noindex = /<meta name="robots" content="noindex/.test(h);
  const h1 = (h.match(/<h1[\s>]/g) || []).length;
  const is404 = route === '/404';
  if (!/<html lang="zh-CN">/.test(h)) errors.push(`${route}：html lang 不是 zh-CN`);
  if (!title) errors.push(`${route}：缺少 title`);
  if (!desc) errors.push(`${route}：缺少 meta description`);
  if (h1 !== 1) errors.push(`${route}：H1 数量为 ${h1}`);
  if (!canon) errors.push(`${route}：缺少 canonical`);
  const expected = SITE + (is404 ? '/404/' : route);
  if (canon && canon !== expected) errors.push(`${route}：canonical ${canon} 与页面地址不一致`);
  if (!is404) {
    if (noindex) errors.push(`${route}：正式页面被设置为 noindex`);
    if (!smUrls.has(expected)) errors.push(`${route}：未收录进 sitemap.xml`);
    if (titles.has(title)) errors.push(`Title 重复：「${title}」(${titles.get(title)} 与 ${route})`);
    if (descs.has(desc)) errors.push(`Description 重复：${descs.get(desc)} 与 ${route}`);
    titles.set(title, route);
    descs.set(desc, route);
    if ([...title].length > 48) warns.push(`${route}：Title 偏长（${[...title].length} 字）`);
    if ([...desc].length < 50 || [...desc].length > 160) warns.push(`${route}：Description 长度 ${[...desc].length} 字（建议 50–160）`);
  } else if (!noindex) errors.push('404 页面应为 noindex');
  if (!/property="og:title"/.test(h) || !/property="og:url"/.test(h)) errors.push(`${route}：缺少 Open Graph`);
  for (const m of h.matchAll(/<img\b([^>]*)>/g)) {
    if (!/\salt="/.test(m[1])) errors.push(`${route}：图片缺少 alt 属性`);
    if (/alt="([^"]*)"/.test(m[1])) {
      const alt = m[1].match(/alt="([^"]*)"/)[1];
      if ((alt.match(/翻墙|梯子|机场推荐/g) || []).length > 1) warns.push(`${route}：图片 Alt 疑似堆砌关键词：${alt}`);
    }
  }
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const j = JSON.parse(m[1]);
      if (/AggregateRating|"Review"|ratingValue/.test(m[1])) errors.push(`${route}：结构化数据含评分/评论`);
      if (!j['@context']) errors.push(`${route}：JSON-LD 缺少 @context`);
    } catch { errors.push(`${route}：JSON-LD 无法解析`); }
  }
  const body = text((h.match(/<main[\s\S]*<\/main>/) || [''])[0]);
  const han = (body.match(/[一-鿿]/g) || []).length;
  if (!is404 && han < 300) warns.push(`${route}：HTML 正文汉字仅 ${han}，可能是低价值页面`);
  const kw = { 翻墙: (body.match(/翻墙/g) || []).length, 梯子: (body.match(/梯子/g) || []).length };
  const density = han ? (kw.翻墙 * 2 + kw.梯子 * 2) / han : 0;
  if (density > 0.08) warns.push(`${route}：“翻墙/梯子”字频占正文 ${(density * 100).toFixed(1)}%，检查是否堆砌`);
  report.push({ route, title, h1, han, density: +(density * 100).toFixed(2) });
}
for (const u of smUrls) {
  const r = u.replace(SITE, '');
  if (!pages.some((p) => p.route === r)) errors.push(`sitemap 包含不存在的页面：${u}`);
}
const L = ['# SEO 检查结果（自动生成）', '', `生成时间：${new Date().toISOString()}；页面 ${pages.length} 个；sitemap URL ${smUrls.size} 个；错误 ${errors.length}；提醒 ${warns.length}`, ''];
for (const e of errors) L.push(`- ❌ ${e}`);
for (const w of warns) L.push(`- ⚠️ ${w}`);
L.push('', '| 路由 | 正文汉字 | “翻墙/梯子”字频% | Title |', '|---|---:|---:|---|');
for (const r of report.sort((a, b) => a.route.localeCompare(b.route))) L.push(`| ${r.route} | ${r.han} | ${r.density} | ${r.title} |`);
fs.mkdirSync('docs/generated', { recursive: true });
fs.writeFileSync('docs/generated/seo-check.md', L.join('\n'));
console.log(`[validate-seo] ${pages.length} 个页面，sitemap ${smUrls.size} 个 URL，错误 ${errors.length}，提醒 ${warns.length}。`);
for (const w of warns) console.log('  ! ' + w);
if (errors.length) { for (const e of errors) console.error('  ✗ ' + e); process.exit(1); }
