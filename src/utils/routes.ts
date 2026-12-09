import { getArticles } from './content';
import { brands, speedtests } from './data';
import { getCollection } from 'astro:content';
import { SITE } from '../data/site';

/** 正式发布的规范 URL（Sitemap 唯一来源）。不含 404、筛选参数页。 */
export async function publishedRoutes() {
  const articles = await getArticles();
  const notes = await getCollection('speedtests');
  const fixed = ['/', '/brands/', '/compare/', '/tools/', '/knowledge/', '/guides/', '/articles/', '/faq/', '/methodology/', '/author/anan/', '/about/', '/disclosure/', '/corrections/', '/privacy/', '/contact/'];
  const routes = new Map<string, string>();
  for (const p of fixed) routes.set(p, SITE.launchDate);
  for (const a of articles) routes.set(a.data.canonicalPath, a.data.updated.toISOString().slice(0, 10));
  for (const b of brands) routes.set(`/brands/${b.slug}/`, SITE.launchDate);
  for (const t of speedtests) if (notes.some((n) => n.data.id === t.id)) routes.set(`/speedtest/${t.id}/`, SITE.launchDate);
  return [...routes.entries()].map(([path, lastmod]) => ({ path, lastmod }));
}
