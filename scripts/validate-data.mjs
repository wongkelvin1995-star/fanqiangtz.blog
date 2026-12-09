#!/usr/bin/env node
/**
 * 内容真实性与完整性检查（构建前运行），输出 docs/content-audit.md。
 * 失败条件（退出码 1）：禁用表述、引用外站排名、正文写 H1、链接到不存在的站内路径、
 * 必需内容缺失（25 篇文章 / 35 条 FAQ / 每个品牌一份解说 / 测速解说）。
 */
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const ROOT = process.cwd();
const C = (p) => path.join(ROOT, 'src/content', p);
const brands = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/generated/brands.json'), 'utf8'));
const speed = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/generated/speedtests.json'), 'utf8'));
const faq = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/faq.json'), 'utf8'));

const BANNED = ['全天稳定', '永不掉线', '永远不限速', '100%可用', '100% 可用', '全网最快', '所有节点完美运行', '闭眼入', '强烈推荐', '零容忍', '强烈适合', '第一名', '最好的机场'];
const NEGATION = /(不|禁止|避免|不要|不能|不使用|不应|不得|并非|不等于|没有|不代表|不写|无法|而不是|不会|“|「)/;
const FOREIGN_RANK = /\d+\s*家中并列第/;

const brandSlugs = new Set(brands.map((b) => b.slug));
const read = (dir) => (fs.existsSync(C(dir)) ? fs.readdirSync(C(dir)).filter((f) => f.endsWith('.md')).map((f) => {
  const raw = fs.readFileSync(path.join(C(dir), f), 'utf8');
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  return { file: `src/content/${dir}/${f}`, id: f.replace(/\.md$/, ''), data: m ? YAML.parse(m[1]) : {}, body: m ? m[2] : raw };
}) : []);
const articles = read('articles');
const notes = read('brand-notes');
const stNotes = read('speedtests');
const home = read('home');

const validPaths = new Set(['/', '/brands/', '/compare/', '/tools/', '/knowledge/', '/guides/', '/articles/', '/faq/', '/methodology/', '/author/anan/', '/about/', '/disclosure/', '/corrections/', '/privacy/', '/contact/', '/navigation/', '/speedtest/', '/recommend/', '/pricing/', '/budget/', '/traffic/', '/network/', '/fanqiang/', '/ladder/', '/risk-watch/', '/official-verification/', '/knowledge/airport-vpn/', '/knowledge/network-proxy/', '/guides/beginners/']);
for (const a of articles) validPaths.add(a.data.canonicalPath);
for (const b of brands) validPaths.add(`/brands/${b.slug}/`);
for (const s of speed) validPaths.add(`/speedtest/${s.id}/`);

const han = (s) => (s.match(/[一-鿿]/g) || []).length;
const errors = [];
const warns = [];
const rows = [];

function scan(file, text) {
  for (const line of text.split(/\r?\n/)) {
    for (const w of BANNED) {
      if (line.includes(w)) {
        const idx = line.indexOf(w);
        const before = line.slice(Math.max(0, idx - 14), idx);
        if (!NEGATION.test(before)) errors.push(`${file}：出现禁用表述「${w}」：…${line.slice(Math.max(0, idx - 20), idx + 20)}…`);
      }
    }
    if (FOREIGN_RANK.test(line)) errors.push(`${file}：引用了外部站点排名说法：${line.trim().slice(0, 60)}`);
  }
  if (/^#\s/m.test(text)) errors.push(`${file}：正文含 H1（# 标题），H1 由页面模板生成`);
  for (const m of text.matchAll(/\]\((\/[^)\s#]*)(#[^)]*)?\)/g)) {
    const p = m[1].endsWith('/') ? m[1] : m[1] + '/';
    if (!validPaths.has(p)) errors.push(`${file}：站内链接指向不存在的路径 ${m[1]}`);
  }
  for (const m of text.matchAll(/\/brands\/([a-z0-9-]+)\//g)) if (!brandSlugs.has(m[1])) errors.push(`${file}：品牌 slug 不存在 ${m[1]}`);
}

// 文章
const canon = new Map();
for (const a of articles) {
  scan(a.file, a.body + '\n' + (a.data.description ?? '') + '\n' + (a.data.summary ?? ''));
  const n = han(a.body);
  if (n < 1300) warns.push(`${a.file}：正文汉字 ${n}，低于建议的 1500`);
  if (canon.has(a.data.canonicalPath)) errors.push(`正式 URL 冲突：${a.data.canonicalPath} 同时被 ${canon.get(a.data.canonicalPath)} 与 ${a.id} 使用`);
  canon.set(a.data.canonicalPath, a.id);
  if (!/研究结论/.test(a.body)) warns.push(`${a.file}：缺少“研究结论”小节`);
  rows.push(['文章', a.id, a.data.title, n, a.data.canonicalPath]);
}
if (articles.length !== 25) errors.push(`原创文章数量为 ${articles.length}，应为 25`);
const nums = articles.map((a) => a.data.num).sort((x, y) => x - y);
if (nums.join() !== Array.from({ length: 25 }, (_, i) => i + 1).join()) errors.push(`文章编号不连续：${nums.join(',')}`);

// 品牌解说
for (const b of brands) {
  const n = notes.find((x) => x.data.slug === b.slug);
  if (!n) { errors.push(`品牌 ${b.name} 缺少编辑解说 src/content/brand-notes/${b.slug}.md`); continue; }
  scan(n.file, n.body + '\n' + n.data.summary);
  if (b.affiliateUrl && n.body.includes(b.affiliateUrl)) errors.push(`${n.file}：正文直接写入推广链接（应由页面渲染并披露）`);
  rows.push(['品牌解说', b.slug, b.name, han(n.body), `/brands/${b.slug}/`]);
}
// 测速解说
for (const s of speed) {
  const n = stNotes.find((x) => x.data.id === s.id);
  if (!n) { errors.push(`测速档案 ${s.id} 缺少原创解说`); continue; }
  scan(n.file, n.body);
  const h2 = (n.body.match(/^##\s/gm) || []).length;
  if (h2 < 8) errors.push(`${n.file}：测速解说应有 8 个模块，当前 ${h2}`);
  if (s.image && !n.data.imageAlt) errors.push(`${n.file}：有图片但缺少 imageAlt`);
  rows.push(['测速解说', s.id, n.data.title, han(n.body), `/speedtest/${s.id}/`]);
}
// FAQ
if (faq.length !== 35) errors.push(`FAQ 数量为 ${faq.length}，应为 35`);
for (const f of faq) {
  scan(`faq.json#${f.id}`, f.a);
  const n = f.a.length;
  if (n < 60) warns.push(`FAQ ${f.id} 答案偏短（${n} 字）`);
  if (f.link && !validPaths.has(f.link)) errors.push(`FAQ ${f.id} 链接不存在：${f.link}`);
}
for (const h of home) { scan(h.file, h.body); rows.push(['首页内容块', h.id, h.data.title, han(h.body), '/']); }

// 报告
const L = ['# 内容审计报告（content-audit）', '', `> 由 \`scripts/validate-data.mjs\` 在每次构建前自动生成。生成时间：${new Date().toISOString().slice(0, 10)}`, ''];
L.push('## 一、汇总', '');
L.push(`- 原创文章：${articles.length} 篇；FAQ：${faq.length} 条；品牌解说：${notes.length} 份；测速解说：${stNotes.length} 份；首页内容块：${home.length} 个`);
L.push(`- 检查项：禁用绝对化表述、外站排名引用、正文 H1、站内链接有效性、品牌 slug、正式 URL 冲突、测速 8 模块、图片 Alt`);
L.push(`- 错误：**${errors.length}**；提醒：**${warns.length}**`, '');
if (errors.length) { L.push('## 二、错误', ''); for (const e of errors) L.push(`- ❌ ${e}`); L.push(''); }
if (warns.length) { L.push('## 三、提醒', ''); for (const w of warns) L.push(`- ⚠️ ${w}`); L.push(''); }
L.push('## 四、内容清单（汉字数为正文中的汉字，不含数字、英文与标点）', '', '| 类型 | id | 标题 | 汉字数 | 正式 URL |', '|---|---|---|---:|---|');
for (const r of rows) L.push(`| ${r.join(' | ')} |`);
L.push('');
fs.writeFileSync(path.join(ROOT, 'docs/content-audit.md'), L.join('\n'));
console.log(`[validate-data] 错误 ${errors.length}，提醒 ${warns.length}`);
if (errors.length) { for (const e of errors) console.error('  ✗ ' + e); process.exit(1); }
