import { MetadataRoute } from 'next';
import { supabaseAdmin, supabase } from '@/lib/supabase';
import { CATEGORY_LIST } from '@/lib/categories';
import { COLLECTION_LIST } from '@/lib/collections';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://ecomstacksdirectory.com';

  // 1. Static Pages
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/pricing`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/subscribe`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.3,
    },
  ];

  // 2. Category SEO Landing Pages
  const categoryRoutes: MetadataRoute.Sitemap = CATEGORY_LIST.map((cat) => ({
    url: `${baseUrl}/category/${cat.slug}`,
    lastModified: new Date(),
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  // 2b. High-Intent Programmatic SEO "/best" Collection Guides
  const bestCollectionRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/best`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    ...COLLECTION_LIST.map((col) => ({
      url: `${baseUrl}/best/${col.slug}`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.9,
    })),
  ];

  // 2c. Free E-Commerce Traffic-Magnet Calculators
  const freeCalculatorRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/tools`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/shopify-profit-calculator`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/roas-calculator`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
  ];

  // 3. Dynamic Tool Detail Pages + Alternatives Comparison Pages
  let dynamicRoutes: MetadataRoute.Sitemap = [];
  try {
    const isBypass = process.env.NEXT_PUBLIC_MOCK_BYPASS === 'true';
    const isPlaceholder =
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');

    if (!isPlaceholder && !isBypass) {
      const client = supabaseAdmin || supabase;
      const { data, error } = await client
        .from('items')
        .select('id, created_at')
        .eq('status', 'approved')
        .order('created_at', { ascending: false });

      if (!error && data) {
        for (const item of data) {
          const lastMod = item.created_at ? new Date(item.created_at) : new Date();
          dynamicRoutes.push({
            url: `${baseUrl}/items/${item.id}`,
            lastModified: lastMod,
            changeFrequency: 'weekly',
            priority: 0.8,
          });
          dynamicRoutes.push({
            url: `${baseUrl}/items/${item.id}/alternatives`,
            lastModified: lastMod,
            changeFrequency: 'weekly',
            priority: 0.7,
          });
        }
      } else if (error) {
        console.error('Supabase sitemap query error:', error);
      }
    }
  } catch (err) {
    console.error('Failed to fetch items for sitemap:', err);
  }

  return [...staticRoutes, ...categoryRoutes, ...bestCollectionRoutes, ...freeCalculatorRoutes, ...dynamicRoutes];
}
