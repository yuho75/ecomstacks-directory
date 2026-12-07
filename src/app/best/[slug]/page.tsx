import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { supabaseAdmin, supabase } from '@/lib/supabase';
import {
  COLLECTION_LIST,
  getCollectionBySlug,
  matchCollectionItems,
  CollectionToolItem,
} from '@/lib/collections';
import { getCategoryBySlug } from '@/lib/categories';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ToolCard from '@/components/ToolCard';
import VisitWebsiteButton from '@/components/VisitWebsiteButton';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface BestCollectionPageProps {
  params: {
    slug: string;
  };
}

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
    console.error('Error fetching items for /best/[slug]:', err);
  }
  return [];
}

function extractPricingText(rawOverview: string | null | undefined): string {
  if (!rawOverview || !rawOverview.trim().startsWith('{')) return 'See official site';
  try {
    const parsed = JSON.parse(rawOverview);
    const pricing = String(parsed.pricing || '').trim();
    if (!pricing) return 'See official site';
    return pricing.length > 120 ? `${pricing.slice(0, 117)}...` : pricing;
  } catch {
    return 'See official site';
  }
}

export async function generateMetadata({ params }: BestCollectionPageProps): Promise<Metadata> {
  const col = getCollectionBySlug(params.slug);
  if (!col) {
    return { title: 'Guide Not Found | EcomStacks' };
  }

  const canonicalUrl = `https://ecomstacksdirectory.com/best/${col.slug}`;

  return {
    title: col.seoTitle,
    description: col.seoDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: col.seoTitle,
      description: col.seoDescription,
      url: canonicalUrl,
      type: 'website',
      siteName: 'EcomStacks',
    },
    twitter: {
      card: 'summary_large_image',
      title: col.seoTitle,
      description: col.seoDescription,
    },
  };
}

export default async function BestCollectionPage({ params }: BestCollectionPageProps) {
  const col = getCollectionBySlug(params.slug);
  if (!col) {
    notFound();
  }

  const allItems = await getAllApprovedItems();
  const matchedItems = matchCollectionItems(col, allItems);
  const parentCategory = getCategoryBySlug(col.primaryCategorySlug);
  const otherCollections = COLLECTION_LIST.filter((c) => c.slug !== col.slug);

  const pageUrl = `https://ecomstacksdirectory.com/best/${col.slug}`;

  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: col.heroHeadline,
    description: col.seoDescription,
    url: pageUrl,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: matchedItems.length,
      itemListElement: matchedItems.slice(0, 30).map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.title,
        url: `https://ecomstacksdirectory.com/items/${item.id}`,
      })),
    },
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: col.faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.answer,
      },
    })),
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
        item: 'https://ecomstacksdirectory.com/best',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: col.shortName,
        item: pageUrl,
      },
    ],
  };

  const safeJsonLd = (obj: unknown) => JSON.stringify(obj).replace(/</g, '\\u003c');

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(collectionJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
      />

      <Header />

      <main className="max-w-container-max w-full mx-auto px-gutter py-lg flex-grow space-y-xl">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-on-surface-variant font-medium">
          <Link href="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link href="/best" className="hover:text-primary transition-colors">
            Best Tool Guides
          </Link>
          <span>/</span>
          <span className="text-on-surface font-semibold">{col.shortName}</span>
        </nav>

        {/* Hero Section */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-lg md:p-xl tool-card-shadow">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="inline-flex items-center gap-1.5 bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              <span className="material-symbols-outlined text-[16px]">{col.icon}</span>
              {col.badgeLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 bg-surface-container-high text-on-surface-variant px-3 py-1 rounded-full text-xs font-semibold">
              {matchedItems.length} Vetted Tools · Updated 2026
            </span>
            {parentCategory && (
              <Link
                href={`/category/${parentCategory.slug}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                All {parentCategory.name}
                <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
              </Link>
            )}
          </div>

          <h1
            className="text-3xl md:text-5xl font-extrabold text-on-surface tracking-tight mb-4"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            {col.heroHeadline}
          </h1>
          <p className="text-base md:text-lg text-on-surface-variant max-w-3xl leading-relaxed">
            {col.heroSubheadline}
          </p>

          {/* Quick Switcher across all 8 Guides */}
          <div className="flex flex-wrap items-center gap-2 mt-6 pt-5 border-t border-outline-variant/60">
            <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mr-1">
              More Guides:
            </span>
            <Link
              href="/best"
              className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
            >
              All Guides
            </Link>
            {COLLECTION_LIST.map((c) => (
              <Link
                key={c.slug}
                href={`/best/${c.slug}`}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  c.slug === col.slug
                    ? 'bg-primary text-white shadow-sm'
                    : 'bg-surface-container hover:bg-surface-container-high text-on-surface-variant'
                }`}
              >
                {c.shortName}
              </Link>
            ))}
          </div>
        </section>

        {/* High-Conversion Side-by-Side Comparison Table (with Tracked Outbound Clicks) */}
        {matchedItems.length > 0 && (
          <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-md md:p-lg tool-card-shadow">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-md">
              <div>
                <h2 className="font-headline-md text-[22px] text-on-surface font-bold">
                  Quick Comparison Table ({matchedItems.length} Tools)
                </h2>
                <p className="text-sm text-on-surface-variant mt-1">
                  Compare key capabilities and pricing at a glance, or click straight through to try any tool.
                </p>
              </div>
              <Link
                href="/?submit=true&tier=standard"
                className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1 shrink-0"
              >
                Missing a great tool? Submit it
                <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-outline-variant text-xs uppercase tracking-wider text-on-surface-variant">
                    <th className="py-3 pr-4 font-bold">Tool</th>
                    <th className="py-3 pr-4 font-bold">Best For</th>
                    <th className="py-3 pr-4 font-bold">Pricing</th>
                    <th className="py-3 font-bold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/40">
                  {matchedItems.map((item) => (
                    <tr key={item.id} className="hover:bg-surface-container-low/60 transition-colors">
                      <td className="py-3.5 pr-4 font-bold text-on-surface whitespace-nowrap align-top">
                        <div className="flex items-center gap-2">
                          <Link href={`/items/${item.id}`} className="hover:text-primary transition-colors">
                            {item.title}
                          </Link>
                          {item.tier === 'premium' && (
                            <span className="bg-amber-500 text-amber-950 px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase">
                              Premium
                            </span>
                          )}
                          {item.tier === 'featured' && (
                            <span className="bg-primary text-white px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase">
                              Featured
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-on-surface-variant align-top leading-relaxed min-w-[210px] max-w-sm">
                        {item.description}
                      </td>
                      <td className="py-3.5 pr-4 text-on-surface-variant text-xs align-top leading-relaxed min-w-[200px] max-w-xs">
                        {extractPricingText(item.detailed_overview)}
                      </td>
                      <td className="py-3.5 text-right whitespace-nowrap align-top">
                        <div className="inline-flex items-center justify-end gap-2.5">
                          <Link
                            href={`/items/${item.id}`}
                            className="text-xs font-semibold text-on-surface-variant hover:text-primary hover:underline"
                          >
                            Review
                          </Link>
                          <Link
                            href={`/items/${item.id}/alternatives`}
                            className="text-xs font-semibold text-on-surface-variant hover:text-primary hover:underline hidden sm:inline"
                          >
                            Alternatives
                          </Link>
                          <VisitWebsiteButton itemId={item.id} url={item.url} compact />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Full Visual Cards Grid */}
        <section>
          <div className="flex items-center justify-between mb-md">
            <h2 className="font-headline-md text-headline-md text-on-surface font-bold">
              Explore {col.shortName} Tools ({matchedItems.length})
            </h2>
          </div>

          {matchedItems.length === 0 ? (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-xl text-center">
              <p className="text-on-surface-variant">No tools matched this collection yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-md">
              {matchedItems.map((item) => (
                <ToolCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </section>

        {/* Editorial Buying Guide & FAQ (SEO Depth) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg">
          <section className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-2xl p-lg tool-card-shadow">
            <h2 className="font-headline-md text-[20px] text-on-surface font-bold mb-3 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[22px]">checklist</span>
              How to Choose the Right Tool
            </h2>
            <ul className="space-y-3 text-sm text-on-surface-variant leading-relaxed">
              {col.buyingGuide.map((tip, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-2xl p-lg tool-card-shadow">
            <h2 className="font-headline-md text-[20px] text-on-surface font-bold mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[22px]">help</span>
              Frequently Asked Questions
            </h2>
            <div className="space-y-4">
              {col.faqs.map((faq, idx) => (
                <div
                  key={idx}
                  className={idx > 0 ? 'pt-4 border-t border-outline-variant/50' : ''}
                >
                  <h3 className="text-[15px] font-bold text-on-surface mb-1.5">{faq.question}</h3>
                  <p className="text-sm text-on-surface-variant leading-relaxed">{faq.answer}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Related Guides */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-md md:p-lg">
          <h2 className="text-base font-bold text-on-surface mb-3">
            Explore More E-Commerce Buying Guides
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {otherCollections.slice(0, 4).map((other) => (
              <Link
                key={other.slug}
                href={`/best/${other.slug}`}
                className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/60 hover:border-primary/50 transition-all group"
              >
                <div className="flex items-center gap-1.5 text-primary text-xs font-bold mb-1">
                  <span className="material-symbols-outlined text-[15px]">{other.icon}</span>
                  <span>{other.badgeLabel}</span>
                </div>
                <div className="text-sm font-bold text-on-surface group-hover:text-primary transition-colors line-clamp-1">
                  {other.shortName}
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
