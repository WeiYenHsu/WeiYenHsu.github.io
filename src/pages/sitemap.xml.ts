import type { APIRoute } from 'astro';
import { loadSiteData } from '../lib/data';

// Static sitemap for search engines. Add a path here when a new page is created.
const PAGES = ['/', '/research/', '/publications/', '/people/', '/honors/', '/service/', '/join/'];

export const GET: APIRoute = ({ site }) => {
  const base = (site?.href ?? 'https://weiyenhsu.github.io/').replace(/\/$/, '');
  const lastmod = loadSiteData().last_updated;
  const urls = PAGES.map(
    (path) => `  <url>\n    <loc>${base}${path}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`,
  ).join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
