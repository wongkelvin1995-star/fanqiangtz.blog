import fs from 'node:fs';
import path from 'node:path';

export const DIST = path.join(process.cwd(), 'dist');

/** 列出 dist 中所有 HTML 页面：{ file, route } */
export function htmlPages() {
  const out = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.html')) {
        const rel = '/' + path.relative(DIST, p).replace(/\\/g, '/');
        const route = rel === '/404.html' ? '/404' : rel.replace(/index\.html$/, '');
        out.push({ file: p, route });
      }
    }
  };
  walk(DIST);
  return out;
}

/** 站内路径是否对应 dist 中的文件 */
export function resolves(href) {
  const clean = decodeURI(href.split('#')[0].split('?')[0]);
  if (!clean) return true;
  const p = path.join(DIST, clean);
  if (clean.endsWith('/')) return fs.existsSync(path.join(p, 'index.html'));
  return fs.existsSync(p) || fs.existsSync(path.join(p, 'index.html'));
}
