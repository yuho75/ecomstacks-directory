import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { supabaseAdmin, supabase } from '@/lib/supabase';
import { COLLECTION_LIST, matchCollectionItems, CollectionToolItem } from '@/lib/collections';
import { CATEGORY_LIST } from '@/lib/categories';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const canonicalUrl = 'https://ecomstacksdirectory.com/best';

export const metadata: Metadata = {
  title: 'Best E-Commerce & Shopify AI Tool Guides (2026) | EcomStacks',
  description:
    'Browse curated side-by-side comparison guides for AI product photography, ghost mannequin apparel tools, video ad generators, Shopify CRO, email/SMS, and seller operations.',
  alternates: {
    canonical: canonicalUrl,
  },
  openGraph: {
    title: 'Best E-Commerce & Shopify AI Tool Guides (2026) | EcomStacks',
    description:
      'Side-by-side comparison guides built for Shopify, Amazon, and DTC brands. Transparent pricing, pros & cons, and verified reviews.',
    url: canonicalUrl,
    type: 'website',
    siteName: 'EcomStacks',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Best E-Commerce & Shopify AI Tool Guides (2026) | EcomStacks',
    description:
      'Curated comparison guides for AI product photography, video ads, Shopify CRO, email/SMS, and marketplace seller tools.',
  },
};

async function getAllApprovedItems(): Promise<CollectionToolItem[]> {
  const isBypass = process.env.NEXT_PUBLIC_MOCK_BYPASS === 'true';
  const isPlaceholder =
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');

  if (isPlaceholder || isBypass) {
    const { getMockItems } = await import('@/lib/mockDb');
    return (await getMockItems('approved')) as CollectionToolItem[];
  }

  try {
    const client = supabaseAdmin || supabase;
    const { data, error } = await client
      .from('items')
      .select('*')
      .eq('status', 'approved')
      .order('created_at', { ascending: false });

    if (!error && data) {
      return data as CollectionToolItem[];
    }
  } catch (err) {
    console.error('Error fetching items for /best hub:', err);
  }
  return [];
}

export default async function BestCollectionsHubPage() {
  const allItems = await getAllApprovedItems();

  const collectionsWithCounts = COLLECTION_LIST.map((col) => {
    const matched = matchCollectionItems(col, allItems);
    return {
      ...col,
      toolCount: matched.length,
      previewTitles: matched.slice(0, 4).map((m) => m.title),
    };
  });

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Best E-Commerce & Shopify AI Tool Guides (2026)',
    description:
      'Curated side-by-side comparison guides for e-commerce brands, Shopify merchants, and marketplace sellers.',
    url: canonicalUrl,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: COLLECTION_LIST.length,
      itemListElement: COLLECTION_LIST.map((col, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: col.heroHeadline,
        url: `https://ecomstacksdirectory.com/best/${col.slug}`,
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
        name: 'Best Tool Guides',
        item: canonicalUrl,
      },
    ],
  };

  const safeJsonLd = (obj: unknown) => JSON.stringify(obj).replace(/</g, '\\u003c');

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(itemListJsonLd) }}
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
          <span className="text-on-surface font-semibold">Best Tool Guides</span>
        </nav>

        {/* Hero */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-lg md:p-xl tool-card-shadow">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="inline-flex items-center gap-1.5 bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
              Curated Buying Guides
            </span>
            <span className="inline-flex items-center gap-1.5 bg-surface-container-high text-on-surface-variant px-3 py-1 rounded-full text-xs font-semibold">
              {COLLECTION_LIST.length} Guides · {allItems.length} Vetted Tools · Updated 2026
            </span>
          </div>

          <h1
            className="text-3xl md:text-5xl font-extrabold text-on-surface tracking-tight mb-4"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Best E-Commerce &amp; Shopify Tool Guides
          </h1>
          <p className="text-base md:text-lg text-on-surface-variant max-w-3xl leading-relaxed">
            Skip bloated roundup blogs. Every guide below compares vetted micro-tools and SaaS stacks side by side—with real pricing models, pros &amp; cons, and direct links tailored for Shopify, Amazon, and DTC brands.
          </p>
        </section>

        {/* Collections Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-md">
          {collectionsWithCounts.map((col) => (
            <Link
              key={col.slug}
              href={`/best/${col.slug}`}
              className="group bg-surface-container-lowest border border-outline-variant rounded-2xl p-lg tool-card-shadow hover:border-primary/60 transition-all flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 bg-primary/10 text-primary px-2.5 py-1 rounded-full text-xs font-bold">
                    <span className="material-symbols-outlined text-[15px]">{col.icon}</span>
                    {col.badgeLabel}
                  </span>
                  <span className="text-xs font-bold text-on-surface-variant bg-surface-container px-2.5 py-1 rounded-full tabular-nums">
                    {col.toolCount} tools
                  </span>
                </div>

                <h2
                  className="text-xl font-extrabold text-on-surface group-hover:text-primary transition-colors mb-2"
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                >
                  {col.heroHeadline}
                </h2>
                <p className="text-sm text-on-surface-variant leading-relaxed line-clamp-2">
                  {col.heroSubheadline}
                </p>
              </div>

              <div className="pt-3 border-t border-outline-variant/60 flex items-center justify-between gap-3">
                <span className="text-xs text-on-surface-variant truncate">
                  Includes:{' '}
                  <strong className="text-on-surface font-semibold">
                    {col.previewTitles.join(', ')}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-primary shrink-0 group-hover:translate-x-0.5 transition-transform">
                  Compare
                  <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                </span>
              </div>
            </Link>
          ))}
        </section>

        {/* Free Calculators Cross-Link */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-md md:p-lg flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-on-surface">Need to check your unit margins or ad ROAS first?</h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Try our free browser-based e-commerce calculators with zero signup required.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/tools/shopify-profit-calculator"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-primary/10 text-primary hover:bg-primary hover:text-white transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]">calculate</span>
              Shopify Profit Margin Calculator
            </Link>
            <Link
              href="/tools/roas-calculator"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-primary/10 text-primary hover:bg-primary hover:text-white transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]">monitoring</span>
              Break-Even ROAS Calculator
            </Link>
          </div>
        </section>

        {/* Category Links */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-md md:p-lg flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-on-surface">Prefer browsing by broad category?</h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Explore all 4 core EcomStacks categories or submit your own e-commerce micro-tool.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORY_LIST.map((cat) => (
              <Link
                key={cat.slug}
                href={`/category/${cat.slug}`}
                className="px-3 py-1.5 rounded-full text-xs font-semibold bg-surface-container hover:bg-surface-container-high text-on-surface transition-colors"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
