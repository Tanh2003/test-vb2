import type { MetadataRoute } from 'next';
import { CA_SEO_DATA, SITE_URL, safeIsoDate } from '@/lib/seo-data';
import { getPublishedBlogsCached } from '@/lib/seo-server';

const STATIC_UPDATED_AT = new Date('2026-12-05T00:00:00.000Z');

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: STATIC_UPDATED_AT,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/select-exam`,
      lastModified: STATIC_UPDATED_AT,
      changeFrequency: 'daily',
      priority: 0.95,
    },
    ...Object.values(CA_SEO_DATA).map((item) => ({
      url: `${SITE_URL}/de-thi/${item.slug}`,
      lastModified: STATIC_UPDATED_AT,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    })),
    {
      url: `${SITE_URL}/blog`,
      lastModified: STATIC_UPDATED_AT,
      changeFrequency: 'daily',
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified: STATIC_UPDATED_AT,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
  ];

  const blogs = await getPublishedBlogsCached();
  const blogRoutes: MetadataRoute.Sitemap = blogs.map((b) => ({
    url: `${SITE_URL}/blog/${encodeURIComponent(b.slug || b.id)}`,
    lastModified: new Date(safeIsoDate(b.updatedAt || b.createdAt)),
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  return [...staticRoutes, ...blogRoutes];
}
