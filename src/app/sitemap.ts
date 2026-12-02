import { MetadataRoute } from 'next';
import { supabaseAdmin, supabase } from '@/lib/supabase';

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

  // 2. Dynamic Tool Pages (All Approved Items)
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
        dynamicRoutes = data.map((item) => ({
          url: `${baseUrl}/items/${item.id}`,
          lastModified: item.created_at ? new Date(item.created_at) : new Date(),
          changeFrequency: 'weekly',
          priority: 0.8,
        }));
      } else if (error) {
        console.error('Supabase sitemap query error:', error);
      }
    }
  } catch (err) {
    console.error('Failed to fetch items for sitemap:', err);
  }

  return [...staticRoutes, ...dynamicRoutes];
}
