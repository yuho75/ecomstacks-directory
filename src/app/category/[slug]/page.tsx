import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { supabaseAdmin, supabase } from '@/lib/supabase';
import { CATEGORY_LIST, getCategoryBySlug } from '@/lib/categories';
import { COLLECTION_LIST } from '@/lib/collections';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ToolCard from '@/components/ToolCard';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface CategoryPageProps {
  params: {
    slug: string;
  };
}

async function getItemsByCategory(categoryName: string) {
  const isBypass = process.env.NEXT_PUBLIC_MOCK_BYPASS === 'true';
  const isPlaceholder =
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');

  if (isPlaceholder || isBypass) {
    const { getMockItems } = await import('@/lib/mockDb');
    const all = await getMockItems('approved');
    return all.filter(
      (i: any) => (i.category || '').toLowerCase().trim() === categoryName.toLowerCase().trim()
    );
  }

  try {
    const client = supabaseAdmin || supabase;
    const { data, error } = await client
      .from('items')
      .select('*')
      .eq('status', 'approved')
      .order('created_at', { ascending: false });

    if (!error && data) {
      return data.filter(
        (i: any) => (i.category || '').toLowerCase().trim() === categoryName.toLowerCase().trim()
      );
    }
  } catch (err) {
    console.error('Error fetching category items:', err);
  }
  return [];
}

function extractPricingText(rawOverview: string | null | undefined): string {
  if (!rawOverview || !rawOverview.trim().startsWith('{')) return 'See official site';
  try {
    const parsed = JSON.parse(rawOverview);
    const pricing = String(parsed.pricing || '').trim();
    return pricing || 'See official site';
  } catch {
    return 'See official site';
  }
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const cat = getCategoryBySlug(params.slug);
  if (!cat) {
    return { title: 'Category Not Found | EcomStacks' };
  }

  const canonicalUrl = `https://ecomstacksdirectory.com/category/${cat.slug}`;

  return {
    title: cat.seoTitle,
    description: cat.seoDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: cat.seoTitle,
      description: cat.seoDescription,
      url: canonicalUrl,
      type: 'website',
      siteName: 'EcomStacks',
    },
    twitter: {
      card: 'summary_large_image',
      title: cat.seoTitle,
      description: cat.seoDescription,
    },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const cat = getCategoryBySlug(params.slug);
  if (!cat) {
    notFound();
  }

  const items = await getItemsByCategory(cat.name);

  // Premium (2) > Featured (1) > Standard (0), then newest first
  const tierRank = (t?: string) => (t === 'premium' ? 2 : t === 'featured' ? 1 : 0);
  const sortedItems = [...items].sort((a, b) => {
    const diff = tierRank(b.tier) - tierRank(a.tier);
    if (diff !== 0) return diff;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const pageUrl = `https://ecomstacksdirectory.com/category/${cat.slug}`;

  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: cat.heroHeadline,
    description: cat.seoDescription,
    url: pageUrl,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: sortedItems.length,
      itemListElement: sortedItems.slice(0, 30).map((item: any, idx: number) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.title,
        url: `https://ecomstacksdirectory.com/items/${item.id}`,
      })),
    },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://ecomstacksdirectory.com',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: cat.name,
        item: pageUrl,
      },
    ],
  };

  const safeJsonLd = (obj: any) => JSON.stringify(obj).replace(/</g, '\\u003c');

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(collectionJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
      />

      <Header />

      <main className="max-w-container-max w-full mx-auto px-gutter py-lg flex-grow space-y-xl">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-on-surface-variant font-medium">
          <Link href="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <span>/</span>
          <span className="text-on-surface font-semibold">{cat.name}</span>
        </nav>

        {/* Hero Section */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-lg md:p-xl tool-card-shadow">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="inline-flex items-center gap-1.5 bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              <span className="material-symbols-outlined text-[16px]">{cat.icon}</span>
              {cat.name}
            </span>
            <span className="inline-flex items-center gap-1.5 bg-surface-container-high text-on-surface-variant px-3 py-1 rounded-full text-xs font-semibold">
              {sortedItems.length} Vetted Tools · Updated 2026
            </span>
          </div>

          <h1
            className="text-3xl md:text-5xl font-extrabold text-on-surface tracking-tight mb-4"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            {cat.heroHeadline}
          </h1>
          <p className="text-base md:text-lg text-on-surface-variant max-w-3xl leading-relaxed mb-4">
            {cat.heroSubheadline}
          </p>
          <p className="text-sm text-on-surface-variant/90 max-w-3xl leading-relaxed">
            {cat.editorialIntro}
          </p>

          {/* Other Categories Quick Switcher */}
          <div className="flex flex-wrap items-center gap-2 mt-6 pt-5 border-t border-outline-variant/60">
            <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mr-1">
              Explore Categories:
            </span>
            <Link
              href="/"
              className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
            >
              All Tools
            </Link>
            {CATEGORY_LIST.map((c) => (
              <Link
                key={c.slug}
                href={`/category/${c.slug}`}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  c.slug === cat.slug
                    ? 'bg-primary text-white shadow-sm'
                    : 'bg-surface-container hover:bg-surface-container-high text-on-surface-variant'
                }`}
              >
                {c.name}
              </Link>
            ))}
          </div>

          {/* Related Niche Buying Guides */}
          <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-outline-variant/40">
            <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mr-1">
              Buying Guides:
            </span>
            {COLLECTION_LIST.filter((col) => col.primaryCategorySlug === cat.slug).map((col) => (
              <Link
                key={col.slug}
                href={`/best/${col.slug}`}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary hover:bg-primary hover:text-white transition-colors"
              >
                <span className="material-symbols-outlined text-[14px]">{col.icon}</span>
                Best {col.shortName}
              </Link>
            ))}
            <Link
              href="/best"
              className="px-2.5 py-1 rounded-full text-xs font-semibold text-on-surface-variant hover:text-primary hover:underline"
            >
              All Guides →
            </Link>
          </div>
        </section>

        {/* Tool Cards Grid */}
        <section>
          <div className="flex items-center justify-between mb-md">
            <h2 className="font-headline-md text-headline-md text-on-surface font-bold">
              All {cat.name} Tools ({sortedItems.length})
            </h2>
            <Link
              href="/?submit=true&tier=standard"
              className="text-xs sm:text-sm font-bold text-primary hover:underline flex items-center gap-1"
            >
              Submit a {cat.name} Tool
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </Link>
          </div>

          {sortedItems.length === 0 ? (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-xl text-center">
              <p className="text-on-surface-variant">No tools listed in this category yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-md">
              {sortedItems.map((item: any) => (
                <ToolCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </section>

        {/* SEO Quick Comparison Table */}
        {sortedItems.length > 0 && (
          <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-md md:p-lg tool-card-shadow">
            <h2 className="font-headline-md text-[22px] text-on-surface font-bold mb-2">
              {cat.name} Pricing &amp; Quick Comparison (2026)
            </h2>
            <p className="text-sm text-on-surface-variant mb-md">
              Compare every curated tool in {cat.name} side by side, read full in-depth reviews, or jump straight to alternatives.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-outline-variant text-xs uppercase tracking-wider text-on-surface-variant">
                    <th className="py-3 pr-4 font-bold">Tool</th>
                    <th className="py-3 pr-4 font-bold">What It Does</th>
                    <th className="py-3 pr-4 font-bold">Pricing Model</th>
                    <th className="py-3 font-bold text-right">Guides</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/40">
                  {sortedItems.map((item: any) => (
                    <tr key={item.id} className="hover:bg-surface-container-low/60 transition-colors">
                      <td className="py-3.5 pr-4 font-bold text-on-surface whitespace-nowrap align-top">
                        <Link href={`/items/${item.id}`} className="hover:text-primary transition-colors">
                          {item.title}
                        </Link>
                      </td>
                      <td className="py-3.5 pr-4 text-on-surface-variant align-top leading-relaxed min-w-[200px] max-w-sm">
                        {item.description}
                      </td>
                      <td className="py-3.5 pr-4 text-on-surface-variant text-xs align-top leading-relaxed min-w-[240px] max-w-md">
                        {extractPricingText(item.detailed_overview)}
                      </td>
                      <td className="py-3.5 text-right whitespace-nowrap align-top">
                        <div className="inline-flex items-center gap-3 text-xs font-semibold">
                          <Link href={`/items/${item.id}`} className="text-primary hover:underline">
                            Review
                          </Link>
                          <Link
                            href={`/items/${item.id}/alternatives`}
                            className="text-on-surface-variant hover:text-primary hover:underline"
                          >
                            Alternatives
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
