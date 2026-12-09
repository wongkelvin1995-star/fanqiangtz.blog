#!/usr/bin/env node
/** 轻量代码检查：JSON 可解析、源码无调试残留/占位文字、无硬编码 http 站内链接、行尾无冲突标记。 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const errors = [];
const walk = (dir, out = []) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
};
const files = [...walk(path.join(ROOT, 'src')), ...walk(path.join(ROOT, 'scripts')), path.join(ROOT, 'astro.config.mjs')];
for (const f of files) {
  const rel = path.relative(ROOT, f).replace(/\\/g, '/');
  const ext = path.extname(f);
  if (!['.ts', '.mjs', '.astro', '.json', '.md', '.css'].includes(ext) || rel === 'scripts/lint.mjs') continue;
  const t = fs.readFileSync(f, 'utf8');
  if (ext === '.json') { try { JSON.parse(t); } catch (e) { errors.push(`${rel}：JSON 无法解析 ${e.message}`); } }
  if (/^(<{7}|>{7}|={7})( |$)/m.test(t)) errors.push(`${rel}：存在合并冲突标记`);
  if (['.ts', '.astro'].includes(ext) && /\bconsole\.log\(/.test(t) && !rel.startsWith('scripts/')) errors.push(`${rel}：前端源码含 console.log`);
  if (/\bdebugger\b/.test(t)) errors.push(`${rel}：含 debugger`);
  if (/(TODO|FIXME|lorem ipsum|占位文字|示例品牌)/i.test(t) && !rel.startsWith('scripts/')) errors.push(`${rel}：含占位/待办文字`);
  if (/href="https?:\/\/fanqiangtz\.blog/.test(t)) errors.push(`${rel}：站内链接应使用相对路径`);
  if (t.includes('�')) errors.push(`${rel}：含乱码字符 U+FFFD`);
}
console.log(`[lint] 检查 ${files.length} 个文件，问题 ${errors.length} 个。`);
if (errors.length) { for (const e of errors) console.error('  ✗ ' + e); process.exit(1); }
