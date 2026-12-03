import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { supabaseAdmin, supabase } from '@/lib/supabase';
import { categoryToSlug } from '@/lib/categories';
import { getOptimizedCloudinaryUrl } from '@/lib/utils';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface AlternativesPageProps {
  params: {
    id: string;
  };
}

function parseSeoJson(raw: string | null | undefined): any {
  if (!raw || !raw.trim().startsWith('{')) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

async function getToolAndAlternatives(id: string) {
  const isBypass = process.env.NEXT_PUBLIC_MOCK_BYPASS === 'true';
  const isPlaceholder =
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');

  let allApproved: any[] = [];
  let currentItem: any = null;

  if (isPlaceholder || isBypass) {
    const { getMockItems, getMockItemById } = await import('@/lib/mockDb');
    currentItem = await getMockItemById(id);
    allApproved = await getMockItems('approved');
  } else {
    const client = supabaseAdmin || supabase;
    const { data: itemData } = await client
      .from('items')
      .select('*')
      .eq('id', id)
      .single();

    if (itemData && itemData.status !== 'deleted') {
      currentItem = itemData;
    }

    const { data: approvedData } = await client
      .from('items')
      .select('*')
      .eq('status', 'approved')
      .order('created_at', { ascending: false });

    if (approvedData) {
      allApproved = approvedData;
    }
  }

  if (!currentItem) return null;

  const currentSeo = parseSeoJson(currentItem.detailed_overview);
  const namedAlternatives: string[] = Array.isArray(currentSeo.alternatives)
    ? currentSeo.alternatives.filter((a: any) => typeof a === 'string' && a.trim().length > 0)
    : [];

  // 1. Prioritize Premium & Featured sponsors in the same category (#1/#2 spots on every competitor's alternatives page)
  const sameCategoryAll = allApproved.filter(
    (other) =>
      other.id !== currentItem.id &&
      (other.category || '').toLowerCase().trim() ===
        (currentItem.category || '').toLowerCase().trim()
  );

  const sponsoredInCategory = sameCategoryAll
    .filter((other) => other.tier === 'premium' || other.tier === 'featured')
    .sort((a, b) => {
      const aRank = a.tier === 'premium' ? 2 : 1;
      const bRank = b.tier === 'premium' ? 2 : 1;
      if (aRank !== bRank) return bRank - aRank;
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });

  // 2. Next, match any named alternatives that exist directly in our directory
  const lowerNamed = namedAlternatives.map((n) => n.toLowerCase().trim());
  const matchedInDirectory = allApproved.filter(
    (other) =>
      other.id !== currentItem.id &&
      !sponsoredInCategory.some((s) => s.id === other.id) &&
      lowerNamed.some(
        (name) =>
          other.title.toLowerCase().trim() === name ||
          other.title.toLowerCase().includes(name) ||
          name.includes(other.title.toLowerCase().trim())
      )
  );

  // 3. Supplement with remaining newest tools in the exact same category
  const remainingSameCategory = sameCategoryAll.filter(
    (other) =>
      !sponsoredInCategory.some((s) => s.id === other.id) &&
      !matchedInDirectory.some((m) => m.id === other.id)
  );

  const directoryAlternatives = [
    ...sponsoredInCategory,
    ...matchedInDirectory,
    ...remainingSameCategory,
  ].slice(0, 6);

  // Named competitors not currently listed in our directory
  const externalOnlyNames = namedAlternatives.filter(
    (name) =>
      !directoryAlternatives.some(
        (d) =>
          d.title.toLowerCase().trim() === name.toLowerCase().trim() ||
          d.title.toLowerCase().includes(name.toLowerCase().trim())
      )
  );

  return {
    item: currentItem,
    seoData: currentSeo,
    directoryAlternatives,
    namedAlternatives,
    externalOnlyNames,
  };
}

export async function generateMetadata({ params }: AlternativesPageProps): Promise<Metadata> {
  const data = await getToolAndAlternatives(params.id);
  if (!data) {
    return { title: 'Alternatives Not Found | EcomStacks' };
  }

  const { item } = data;
  const canonicalUrl = `https://ecomstacksdirectory.com/items/${item.id}/alternatives`;
  const title = `Top ${item.title} Alternatives & Competitors (2026) | EcomStacks`;
  const description = `Compare the best ${item.title} alternatives in ${item.category}. Explore pricing models, key advantages, drawbacks, and vetted tools on EcomStacks.`;

  return {
    title,
    description: description.length > 160 ? `${description.slice(0, 157)}...` : description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: 'article',
      siteName: 'EcomStacks',
      images: item.image_url ? [{ url: item.image_url, alt: `${item.title} Alternatives` }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: item.image_url ? [item.image_url] : [],
    },
  };
}

export default async function AlternativesPage({ params }: AlternativesPageProps) {
  const data = await getToolAndAlternatives(params.id);
  if (!data) {
    notFound();
  }

  const { item, seoData, directoryAlternatives, namedAlternatives, externalOnlyNames } = data;
  const catSlug = categoryToSlug(item.category);
  const pageUrl = `https://ecomstacksdirectory.com/items/${item.id}/alternatives`;
  const itemUrl = `https://ecomstacksdirectory.com/items/${item.id}`;

  const topAltNamesText =
    namedAlternatives.length > 0
      ? namedAlternatives.join(', ')
      : directoryAlternatives.map((a) => a.title).join(', ');

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Top ${item.title} Alternatives (2026)`,
    url: pageUrl,
    numberOfItems: directoryAlternatives.length,
    itemListElement: directoryAlternatives.map((alt: any, idx: number) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: alt.title,
      url: `https://ecomstacksdirectory.com/items/${alt.id}`,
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
        name: item.category || 'Tools',
        item: `https://ecomstacksdirectory.com/category/${catSlug}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: item.title,
        item: itemUrl,
      },
      {
        '@type': 'ListItem',
        position: 4,
        name: 'Alternatives',
        item: pageUrl,
      },
    ],
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `What are the best alternatives to ${item.title}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Top alternatives to ${item.title} in ${item.category} include ${topAltNamesText || 'other curated tools in this category on EcomStacks'}. Compare features, pricing models, and user reviews above to choose the best fit for your workflow.`,
        },
      },
      {
        '@type': 'Question',
        name: `How much does ${item.title} cost?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: seoData.pricing || `Visit the official ${item.title} website for current pricing and plan tiers.`,
        },
      },
      {
        '@type': 'Question',
        name: `Who is ${item.title} best suited for?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text:
            seoData.target_audience ||
            `${item.title} is designed for teams and solo founders seeking ${item.category} workflows.`,
        },
      },
    ],
  };

  const safeJsonLd = (obj: any) => JSON.stringify(obj).replace(/</g, '\\u003c');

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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }}
      />

      <Header />

      <main className="max-w-container-max w-full mx-auto px-gutter py-lg flex-grow space-y-xl">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-on-surface-variant font-medium">
          <Link href="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link href={`/category/${catSlug}`} className="hover:text-primary transition-colors">
            {item.category}
          </Link>
          <span>/</span>
          <Link href={`/items/${item.id}`} className="hover:text-primary transition-colors">
            {item.title}
          </Link>
          <span>/</span>
          <span className="text-on-surface font-semibold">Alternatives</span>
        </nav>

        {/* Hero Summary */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-lg md:p-xl tool-card-shadow">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <Link
              href={`/category/${catSlug}`}
              className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider hover:bg-primary/20 transition-colors"
            >
              {item.category}
            </Link>
            <span className="bg-surface-container-high text-on-surface-variant px-3 py-1 rounded-full text-xs font-semibold">
              2026 Comparison Guide
            </span>
          </div>

          <h1
            className="text-3xl md:text-5xl font-extrabold text-on-surface tracking-tight mb-4"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Top {item.title} Alternatives &amp; Competitors (2026)
          </h1>

          <p className="text-base md:text-lg text-on-surface-variant max-w-4xl leading-relaxed mb-6">
            Evaluating <strong>{item.title}</strong> ({item.description}) or looking for a similar{' '}
            {item.category} tool with a different pricing model or workflow? Below we compare{' '}
            {item.title} side by side against the top alternatives on EcomStacks.
          </p>

          {/* Why Look for an Alternative? (Draws from real drawbacks & pricing) */}
          {(seoData.pricing || (Array.isArray(seoData.cons) && seoData.cons.length > 0)) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-md bg-surface-container-low/70 border border-outline-variant/60 rounded-xl p-md mb-6">
              <div>
                <h2 className="text-sm font-bold text-on-surface mb-1 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px] text-primary">payments</span>
                  {item.title} Pricing Overview
                </h2>
                <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                  {seoData.pricing || 'Check official website for current pricing tiers.'}
                </p>
              </div>
              {Array.isArray(seoData.cons) && seoData.cons.length > 0 && (
                <div>
                  <h2 className="text-sm font-bold text-rose-600 mb-1 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px]">info</span>
                    Why Users Compare Alternatives
                  </h2>
                  <ul className="space-y-1">
                    {seoData.cons.slice(0, 2).map((con: string, i: number) => (
                      <li key={i} className="text-xs sm:text-sm text-on-surface-variant flex items-start gap-1.5">
                        <span className="text-rose-400 font-bold">•</span>
                        <span>{con}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/items/${item.id}`}
              className="inline-flex items-center gap-1.5 bg-primary text-white px-5 py-2.5 rounded-lg text-sm font-bold hover:brightness-110 transition-all shadow-sm"
            >
              <span className="material-symbols-outlined text-[18px]">article</span>
              Read Full {item.title} Review
            </Link>
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-surface-container-high text-on-surface px-5 py-2.5 rounded-lg text-sm font-bold border border-outline-variant hover:border-primary hover:text-primary transition-all"
            >
              Visit {item.title}
              <span className="material-symbols-outlined text-[16px]">open_in_new</span>
            </a>
          </div>
        </section>

        {/* Side-by-Side Comparison Table */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-md md:p-lg tool-card-shadow">
          <h2 className="font-headline-md text-[22px] text-on-surface font-bold mb-2">
            Side-by-Side Comparison: {item.title} vs. Top Alternatives
          </h2>
          <p className="text-sm text-on-surface-variant mb-md">
            Quickly compare target audience, pricing model, and standout strengths across curated {item.category} tools.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-outline-variant text-xs uppercase tracking-wider text-on-surface-variant">
                  <th className="py-3 pr-4 font-bold">Tool</th>
                  <th className="py-3 pr-4 font-bold">Best For</th>
                  <th className="py-3 pr-4 font-bold">Key Advantage</th>
                  <th className="py-3 pr-4 font-bold">Pricing Model</th>
                  <th className="py-3 font-bold text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40">
                {/* Current Tool Row Highlighted */}
                <tr className="bg-primary/5">
                  <td className="py-4 pr-4 font-bold text-primary whitespace-nowrap align-top">
                    {item.title}{' '}
                    <span className="ml-1 text-[10px] bg-primary text-white px-1.5 py-0.5 rounded uppercase">
                      Current
                    </span>
                  </td>
                  <td className="py-4 pr-4 text-xs text-on-surface-variant align-top leading-relaxed min-w-[200px]">
                    {seoData.target_audience || item.description}
                  </td>
                  <td className="py-4 pr-4 text-xs text-on-surface-variant align-top leading-relaxed min-w-[200px]">
                    {seoData.pros?.[0] || item.description}
                  </td>
                  <td className="py-4 pr-4 text-xs text-on-surface-variant align-top leading-relaxed min-w-[220px]">
                    {seoData.pricing || 'See official site'}
                  </td>
                  <td className="py-4 text-right whitespace-nowrap align-top">
                    <Link href={`/items/${item.id}`} className="text-xs font-bold text-primary hover:underline">
                      Full Review →
                    </Link>
                  </td>
                </tr>

                {/* Directory Alternatives */}
                {directoryAlternatives.map((alt: any) => {
                  const altSeo = parseSeoJson(alt.detailed_overview);
                  const isAltPremium = alt.tier === 'premium';
                  const isAltFeatured = alt.tier === 'featured';
                  return (
                    <tr
                      key={alt.id}
                      className={`transition-colors ${
                        isAltPremium
                          ? 'bg-amber-500/5 hover:bg-amber-500/10'
                          : isAltFeatured
                            ? 'bg-primary/[0.03] hover:bg-primary/[0.06]'
                            : 'hover:bg-surface-container-low/60'
                      }`}
                    >
                      <td className="py-4 pr-4 font-bold text-on-surface whitespace-nowrap align-top">
                        <div className="flex flex-col items-start gap-1">
                          <Link href={`/items/${alt.id}`} className="hover:text-primary transition-colors">
                            {alt.title}
                          </Link>
                          {isAltPremium && (
                            <span className="text-[9.5px] bg-amber-500 text-amber-950 px-1.5 py-0.5 rounded font-extrabold uppercase tracking-wider">
                              Premium Pick
                            </span>
                          )}
                          {isAltFeatured && (
                            <span className="text-[9.5px] bg-primary text-white px-1.5 py-0.5 rounded font-extrabold uppercase tracking-wider">
                              Featured Pick
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 pr-4 text-xs text-on-surface-variant align-top leading-relaxed min-w-[200px]">
                        {altSeo.target_audience || alt.description}
                      </td>
                      <td className="py-4 pr-4 text-xs text-on-surface-variant align-top leading-relaxed min-w-[200px]">
                        {altSeo.pros?.[0] || alt.description}
                      </td>
                      <td className="py-4 pr-4 text-xs text-on-surface-variant align-top leading-relaxed min-w-[220px]">
                        {altSeo.pricing || 'See official site'}
                      </td>
                      <td className="py-4 text-right whitespace-nowrap align-top">
                        <Link href={`/items/${alt.id}`} className="text-xs font-bold text-primary hover:underline">
                          Review →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Detailed Breakdown of Each Directory Alternative */}
        <section className="space-y-md">
          <h2 className="font-headline-md text-[24px] text-on-surface font-bold">
            Best Vetted {item.title} Alternatives on EcomStacks
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
            {directoryAlternatives.map((alt: any, index: number) => {
              const altSeo = parseSeoJson(alt.detailed_overview);
              const thumb = getOptimizedCloudinaryUrl(alt.image_url);
              const isAltPremium = alt.tier === 'premium';
              const isAltFeatured = alt.tier === 'featured';
              return (
                <article
                  key={alt.id}
                  className={`bg-surface-container-lowest rounded-2xl overflow-hidden tool-card-shadow flex flex-col ${
                    isAltPremium
                      ? 'border-2 border-amber-500/50'
                      : isAltFeatured
                        ? 'border-2 border-primary/40'
                        : 'border border-outline-variant'
                  }`}
                >
                  <Link href={`/items/${alt.id}`} className="block aspect-video bg-surface-container-high overflow-hidden">
                    <img
                      src={thumb}
                      alt={`${alt.title} Screenshot`}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                  </Link>
                  <div className="p-md flex flex-col flex-grow">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                          isAltPremium
                            ? 'bg-amber-500 text-amber-950'
                            : isAltFeatured
                              ? 'bg-primary text-white'
                              : 'text-primary bg-primary/10'
                        }`}
                      >
                        {isAltPremium
                          ? `★ Premium Pick (#${index + 1})`
                          : isAltFeatured
                            ? `★ Featured Pick (#${index + 1})`
                            : `Alternative #${index + 1}`}
                      </span>
                      <span className="text-xs text-on-surface-variant font-medium">
                        {alt.category}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-on-surface mb-1">
                      <Link href={`/items/${alt.id}`} className="hover:text-primary transition-colors">
                        {alt.title}
                      </Link>
                    </h3>
                    <p className="text-sm text-on-surface-variant mb-4 leading-relaxed">
                      {alt.description}
                    </p>

                    {Array.isArray(altSeo.pros) && altSeo.pros.length > 0 && (
                      <ul className="space-y-1.5 mb-4">
                        {altSeo.pros.slice(0, 2).map((pro: string, i: number) => (
                          <li key={i} className="flex items-start gap-1.5 text-xs text-on-surface-variant">
                            <span className="material-symbols-outlined text-emerald-500 text-[16px] shrink-0">
                              check_circle
                            </span>
                            <span>{pro}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {altSeo.pricing && (
                      <p className="text-xs text-on-surface-variant bg-surface-container-low rounded-lg p-2.5 mb-4 border border-outline-variant/40 leading-relaxed">
                        <strong className="text-on-surface">Pricing:</strong> {altSeo.pricing}
                      </p>
                    )}

                    <div className="mt-auto pt-3 border-t border-outline-variant/50 flex items-center justify-between gap-3">
                      <Link
                        href={`/items/${alt.id}`}
                        className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                      >
                        Read Full Review
                        <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                      </Link>
                      <a
                        href={alt.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-on-surface-variant hover:text-primary flex items-center gap-1"
                      >
                        Visit Website
                        <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Other Notable Market Competitors */}
        {externalOnlyNames.length > 0 && (
          <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-md md:p-lg">
            <h2 className="font-headline-md text-[18px] text-on-surface font-bold mb-2">
              Other Notable {item.title} Competitors
            </h2>
            <p className="text-sm text-on-surface-variant mb-4">
              Depending on your budget and stack, buyers evaluating {item.title} also commonly consider these solutions:
            </p>
            <div className="flex flex-wrap gap-2">
              {externalOnlyNames.map((name, i) => (
                <span
                  key={i}
                  className="bg-surface-container-high text-on-surface px-3.5 py-1.5 rounded-full text-xs font-semibold border border-outline-variant/40"
                >
                  {name}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* FAQ Section */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-md md:p-lg space-y-4">
          <h2 className="font-headline-md text-[22px] text-on-surface font-bold">
            Frequently Asked Questions about {item.title} Alternatives
          </h2>
          <div className="space-y-4 text-sm">
            <div>
              <h3 className="font-bold text-on-surface mb-1">
                What are the best alternatives to {item.title}?
              </h3>
              <p className="text-on-surface-variant leading-relaxed">
                Popular alternatives to {item.title} include {topAltNamesText || 'other vetted solutions listed above'}. If you want to explore the full category, browse all{' '}
                <Link href={`/category/${catSlug}`} className="text-primary font-semibold hover:underline">
                  {item.category} tools on EcomStacks
                </Link>
                .
              </p>
            </div>
            <div>
              <h3 className="font-bold text-on-surface mb-1">
                How does {item.title} pricing work?
              </h3>
              <p className="text-on-surface-variant leading-relaxed">
                {seoData.pricing || `Visit ${item.title}'s official website to check current pricing and trial options.`}
              </p>
            </div>
            <div>
              <h3 className="font-bold text-on-surface mb-1">
                Who should choose {item.title} instead of an alternative?
              </h3>
              <p className="text-on-surface-variant leading-relaxed">
                {seoData.target_audience || `${item.title} is built for creators and teams looking for reliable ${item.category} capabilities.`}
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
