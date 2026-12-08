import { listSitemapEntries } from '../services/public.service'

export default defineEventHandler(async (event) => {
  const origin = siteOrigin(event)
  const { articles, doctors, categories } = await listSitemapEntries()

  const urls: { path: string; lastmod?: Date }[] = [
    { path: '/' },
    { path: '/articles' },
    { path: '/doctors' },
    ...categories.map((slug) => ({ path: `/articles?category=${slug}` })),
    ...articles.map(({ slug, updatedAt }) => ({ path: `/articles/${slug}`, lastmod: updatedAt })),
    ...doctors.map((id) => ({ path: `/doctors/${id}` })),
  ]

  setHeader(event, 'content-type', 'application/xml; charset=utf-8')
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      ({ path, lastmod }) =>
        `<url><loc>${origin}${path}</loc>${lastmod ? `<lastmod>${lastmod.toISOString()}</lastmod>` : ''}</url>`,
    ),
    '</urlset>',
    '',
  ].join('\n')
})
