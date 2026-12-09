#!/usr/bin/env node
/** 构建后检查：所有站内链接、图片、锚点是否有效；外部链接是否正确标注 rel；孤立页面检测。 */
import fs from 'node:fs';
import { htmlPages, resolves } from './lib/dist.mjs';

const OFFICIAL = new Set(Object.values(JSON.parse(fs.readFileSync('data-source/brands/official-sites.json', 'utf8')).sites));
const pages = htmlPages();
const errors = [];
const inbound = new Map(pages.map((p) => [p.route, 0]));
const idsByRoute = new Map();
// 去掉脚本内容后再扫描（脚本中的模板字符串不是真实链接）
const html = new Map(pages.map((p) => [p.route, fs.readFileSync(p.file, 'utf8').replace(/<script\b[\s\S]*?<\/script>/g, '')]));
for (const [r, h] of html) idsByRoute.set(r, new Set([...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));

for (const [route, h] of html) {
  for (const m of h.matchAll(/<a\b([^>]*)>/g)) {
    const attrs = m[1];
    const href = (attrs.match(/href="([^"]*)"/) || [])[1];
    if (href === undefined) continue;
    if (/^(mailto:|tel:)/.test(href)) continue;
    if (/^https?:\/\//.test(href)) {
      if (href.startsWith('https://fanqiangtz.blog')) errors.push(`${route}：站内链接使用了绝对地址 ${href}`);
      const rel = (attrs.match(/rel="([^"]*)"/) || [])[1] ?? '';
      const isOfficial = OFFICIAL.has(href);
      if (isOfficial) {
        // 站长核实的官网：不带邀请码，不是推广链接；仍需 nofollow noopener
        if (!/nofollow/.test(rel) || !/noopener/.test(rel)) errors.push(`${route}：官网链接缺少 rel="nofollow noopener"：${href}`);
        if (/sponsored/.test(rel)) errors.push(`${route}：官网链接不应标为 sponsored：${href}`);
      } else if (!/sponsored/.test(rel) || !/nofollow/.test(rel) || !/noopener/.test(rel)) errors.push(`${route}：外部链接缺少 rel="sponsored nofollow noopener"：${href}`);
      continue;
    }
    if (href.startsWith('#')) {
      if (href.length > 1 && !idsByRoute.get(route).has(decodeURIComponent(href.slice(1)))) errors.push(`${route}：页内锚点不存在 ${href}`);
      continue;
    }
    if (!href.startsWith('/')) { errors.push(`${route}：相对链接 ${href}`); continue; }
    if (!resolves(href)) { errors.push(`${route}：失效链接 ${href}`); continue; }
    const target = href.split('#')[0].split('?')[0];
    if (inbound.has(target) && target !== route) inbound.set(target, inbound.get(target) + 1);
    const anchor = href.split('#')[1];
    if (anchor && idsByRoute.has(target) && !idsByRoute.get(target).has(decodeURIComponent(anchor))) errors.push(`${route}：锚点不存在 ${href}`);
  }
  for (const m of h.matchAll(/<img\b[^>]*src="([^"]+)"/g)) if (m[1].startsWith('/') && !resolves(m[1])) errors.push(`${route}：图片不存在 ${m[1]}`);
  for (const m of h.matchAll(/data-zoom="([^"]+)"/g)) if (!resolves(m[1])) errors.push(`${route}：放大图片不存在 ${m[1]}`);
}
const orphans = [...inbound].filter(([r, n]) => n === 0 && r !== '/' && r !== '/404');
for (const [r] of orphans) errors.push(`孤立页面（没有任何站内链接指向）：${r}`);
console.log(`[check-links] ${pages.length} 个页面，问题 ${errors.length} 个。`);
if (errors.length) { for (const e of errors.slice(0, 80)) console.error('  ✗ ' + e); process.exit(1); }
