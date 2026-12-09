import type { APIRoute } from 'astro';
import { publishedRoutes } from '../utils/routes';
import { SITE } from '../data/site';

export const GET: APIRoute = async () => {
  const routes = await publishedRoutes();
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes
    .map((r) => `  <url><loc>${new URL(r.path, SITE.url).href}</loc><lastmod>${r.lastmod}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
