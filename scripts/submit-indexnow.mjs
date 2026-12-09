#!/usr/bin/env node
/**
 * IndexNow 提交脚本（https://www.indexnow.org/documentation）。
 * - 需要环境变量 INDEXNOW_KEY（8–128 位字母数字或连字符），并在 public/<KEY>.txt 中放置同名验证文件、内容为 KEY，部署后可访问。
 * - 只提交“新增或发生实质变化”的 URL：对比 dist 中各页面 HTML 正文的哈希与 .indexnow-state.json 中上次成功提交的记录。
 * - 记录真实提交时间、HTTP 状态码与错误到 docs/indexnow-log.md。默认 dry-run，需加 --submit 才会真正发送。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { htmlPages } from './lib/dist.mjs';

const HOST = 'fanqiangtz.blog';
const KEY = process.env.INDEXNOW_KEY;
const SUBMIT = process.argv.includes('--submit');
const STATE = path.join(process.cwd(), '.indexnow-state.json');
const LOG = path.join(process.cwd(), 'docs', 'indexnow-log.md');

if (!KEY || !/^[A-Za-z0-9-]{8,128}$/.test(KEY)) {
  console.error('[indexnow] 未设置有效的 INDEXNOW_KEY，未提交任何 URL。');
  process.exit(1);
}
const keyFile = path.join(process.cwd(), 'public', `${KEY}.txt`);
if (!fs.existsSync(keyFile) || fs.readFileSync(keyFile, 'utf8').trim() !== KEY) {
  console.error(`[indexnow] 缺少验证文件 public/${KEY}.txt（内容需为 KEY），未提交。`);
  process.exit(1);
}
const prev = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {};
const next = {};
const changed = [];
for (const { file, route } of htmlPages()) {
  if (route === '/404') continue;
  const main = (fs.readFileSync(file, 'utf8').match(/<main[\s\S]*<\/main>/) || [''])[0];
  const hash = crypto.createHash('sha256').update(main).digest('hex').slice(0, 16);
  next[route] = hash;
  if (prev[route] !== hash) changed.push(`https://${HOST}${route}`);
}
for (const r of Object.keys(prev)) if (!(r in next)) changed.push(`https://${HOST}${r}`); // 已删除的 URL 也通知
if (!changed.length) { console.log('[indexnow] 没有新增或变化的 URL，不提交。'); process.exit(0); }
console.log(`[indexnow] 待提交 ${changed.length} 个 URL${SUBMIT ? '' : '（dry-run，加 --submit 才会发送）'}`);
if (!SUBMIT) { for (const u of changed.slice(0, 20)) console.log('  ' + u); process.exit(0); }

const body = { host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: changed.slice(0, 10000) };
const time = new Date().toISOString();
let status = 0, err = '';
try {
  const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(body) });
  status = r.status;
  if (!r.ok) err = await r.text();
} catch (e) { err = String(e); }
fs.mkdirSync(path.dirname(LOG), { recursive: true });
if (!fs.existsSync(LOG)) fs.writeFileSync(LOG, '# IndexNow 提交记录\n\n| 时间（UTC） | URL 数 | HTTP 状态 | 错误 |\n|---|---:|---:|---|\n');
fs.appendFileSync(LOG, `| ${time} | ${changed.length} | ${status || '—'} | ${err.replace(/\|/g, '/').slice(0, 200) || '—'} |\n`);
if (status === 200 || status === 202) { fs.writeFileSync(STATE, JSON.stringify(next, null, 2)); console.log(`[indexnow] 提交成功，HTTP ${status}`); }
else { console.error(`[indexnow] 提交失败：HTTP ${status} ${err}`); process.exit(1); }
