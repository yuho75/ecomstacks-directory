import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase';
import { SEED_ITEMS } from '@/lib/seeds';
import { getOptimizedCloudinaryUrl, formatDate, getHybridDetails } from '@/lib/utils';
import { categoryToSlug } from '@/lib/categories';
import { getCollectionsForItem } from '@/lib/collections';
import type { Metadata } from 'next';
import EditToolButton from '@/components/EditToolButton';
import ItemViewTracker from '@/components/ItemViewTracker';
import VisitWebsiteButton from '@/components/VisitWebsiteButton';
import ItemReviews from '@/components/ItemReviews';
import EmbedBadgeWidget from '@/components/EmbedBadgeWidget';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface PageProps {
  params: {
    id: string;
  };
}

async function getToolById(id: string) {
  const isBypass = process.env.NEXT_PUBLIC_MOCK_BYPASS === 'true';
  const isPlaceholder = !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');
  
  // 1. Fetch from mock DB first if sandbox is active
  if (isPlaceholder || isBypass) {
    try {
      const { getMockItemById } = await import('@/lib/mockDb');
      const mockItem = await getMockItemById(id);
      if (mockItem) {
        if (mockItem.status === 'deleted') return null;
        return mockItem;
      }
    } catch (e) {
      console.error('Error fetching item from Mock DB:', e);
    }
    return null;
  }

  // 2. Fetch directly from live Supabase (now fully populated with rich details!)
  try {
    const { data, error } = await supabaseAdmin
      .from('items')
      .select('*')
      .eq('id', id)
      .single();

    if (!error && data) {
      if (data.status === 'deleted') return null;
      return data;
    }
  } catch (e) {
    console.error('Error fetching item by ID from Supabase:', e);
  }

  // 3. Fallback: Check seeds directly by raw ID if database is disconnected
  const seed = SEED_ITEMS.find((s) => s.id === id);
  if (seed) return seed;

  return null;
}

// Fetch recommendations based on category (Premium & Featured sponsors always rank #1)
async function getRecommendations(category: string, currentId: string) {
  let dbItems: any[] = [];
  const isBypass = process.env.NEXT_PUBLIC_MOCK_BYPASS === 'true';
  const isPlaceholder = !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');

  if (!isPlaceholder && !isBypass) {
    try {
      const { data } = await supabaseAdmin
        .from('items')
        .select('*')
        .eq('status', 'approved')
        .eq('category', category)
        .neq('id', currentId)
        .order('created_at', { ascending: false });
      if (data) dbItems = data;
    } catch (e) {
      console.error(e);
    }
  } else {
    try {
      const { getMockItems } = await import('@/lib/mockDb');
      const allMock = await getMockItems('approved');
      dbItems = allMock.filter(item => item.category === category && item.id !== currentId);
    } catch (e) {
      console.error('Error fetching recommendations from Mock DB:', e);
    }
  }

  // Combine with seed items only if DB has fewer than 2 items
  const seedRecommendations = dbItems.length < 2
    ? SEED_ITEMS.filter((s) => s.category === category && s.id !== currentId)
    : [];

  const combined = [...dbItems, ...seedRecommendations];
  const unique = combined.filter((v, i, a) => a.findIndex(t => t.id === v.id) === i);

  // Prioritize Premium (3) > Featured (2) > Standard (1), then newest first
  const tierPriority = (t?: string) => {
    const val = (t || '').toLowerCase();
    if (val === 'premium') return 3;
    if (val === 'featured') return 2;
    return 1;
  };

  unique.sort((a, b) => {
    const diff = tierPriority(b.tier) - tierPriority(a.tier);
    if (diff !== 0) return diff;
    return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
  });

  return unique.slice(0, 2);
}

// Fetch reviews for the item
async function getReviewsByItemId(id: string) {
  let dbReviews: any[] = [];
  const isBypass = process.env.NEXT_PUBLIC_MOCK_BYPASS === 'true';
  const isPlaceholder = !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');

  if (!isPlaceholder && !isBypass) {
    try {
      const { data } = await supabaseAdmin
        .from('reviews')
        .select('*')
        .eq('item_id', id)
        .eq('status', 'approved')
        .order('created_at', { ascending: false });
      if (data) dbReviews = data;
    } catch (e) {
      console.error('Error fetching reviews:', e);
    }
  } else {
    try {
      const { getMockReviews } = await import('@/lib/mockDb');
      dbReviews = await getMockReviews('approved', id);
    } catch (e) {
      console.error('Error fetching mock reviews:', e);
    }
  }
  return dbReviews;
}

// Generate dynamic SEO titles and metadata tags per product
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const item = await getToolById(params.id);
  if (!item) {
    return {
      title: 'Tool Not Found | EcomStacks',
    };
  }

  const canonicalUrl = `https://ecomstacksdirectory.com/items/${item.id}`;
  const seoTitle = `${item.title} Review, Pricing & Alternatives (2026) | EcomStacks`;
  const rawDesc = item.description
    ? `${item.title}: ${item.description}. Read our in-depth review, pros & cons, pricing model, top alternatives, and user reviews on EcomStacks.`
    : `Read our in-depth ${item.title} review, key features, pricing model, pros & cons, top alternatives, and verified customer reviews on EcomStacks.`;
  const seoDescription = rawDesc.length > 160 ? `${rawDesc.slice(0, 157)}...` : rawDesc;

  return {
    title: seoTitle,
    description: seoDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: seoTitle,
      description: seoDescription,
      url: canonicalUrl,
      type: 'article',
      siteName: 'EcomStacks',
      images: item.image_url ? [{ url: item.image_url, alt: `${item.title} Preview` }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title: seoTitle,
      description: seoDescription,
      images: item.image_url ? [item.image_url] : [],
    },
  };
}


export default async function Page({ params }: PageProps) {
  const item = await getToolById(params.id);

  if (!item) {
    notFound();
  }

  const recommendations = await getRecommendations(item.category, item.id);
  const reviews = await getReviewsByItemId(item.id);
  const optimizedImage = getOptimizedCloudinaryUrl(item.image_url);

  // Parse structured SEO / detailed overview JSON once for hero tags and detailed sections
  let overviewText = item.detailed_overview || '';
  let seoData: any = {};

  if (overviewText.trim().startsWith('{')) {
    try {
      seoData = JSON.parse(overviewText);
      overviewText = seoData.overview || '';
    } catch (e) {
      console.error('Failed to parse detailed_overview JSON:', e);
    }
  }

  if (!overviewText) {
    overviewText = item.description
      ? `${item.title} is designed to streamline modern creative and digital operations. ${item.description}. Built with simplicity and performance in mind, it allows creators, solo founders, and agile teams to execute professional workflows without unnecessary technical complexity.`
      : `${item.title} provides specialized functionality to accelerate online workflows, helping modern creators and digital operators save time and scale their projects effectively.`;
  }

  const dynamicTags: string[] = Array.isArray(seoData.tags)
    ? seoData.tags.filter((t: any) => typeof t === 'string' && t.trim().length > 0).slice(0, 2)
    : [];

  // Build JSON-LD structured data for Google Rich Snippets (SoftwareApplication + AggregateRating + BreadcrumbList)
  const pageUrl = `https://ecomstacksdirectory.com/items/${item.id}`;
  const catSlug = categoryToSlug(item.category);
  const reviewCount = reviews.length;
  const avgRating =
    reviewCount > 0
      ? Number(
          (
            reviews.reduce((sum: number, r: any) => sum + (Number(r.rating) || 5), 0) /
            reviewCount
          ).toFixed(1)
        )
      : item.rating
        ? Number(item.rating)
        : null;

  const softwareJsonLd: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: item.title,
    description: item.description || overviewText.slice(0, 200),
    url: pageUrl,
    sameAs: item.url,
    applicationCategory: item.category || 'BusinessApplication',
    operatingSystem: 'Web',
    image: optimizedImage,
  };

  if (avgRating && (reviewCount > 0 || (item.rating_count && item.rating_count > 0))) {
    softwareJsonLd.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: avgRating,
      bestRating: 5,
      worstRating: 1,
      ratingCount: reviewCount > 0 ? reviewCount : Number(item.rating_count),
    };
  }

  if (reviewCount > 0) {
    softwareJsonLd.review = reviews.slice(0, 5).map((r: any) => ({
      '@type': 'Review',
      author: {
        '@type': 'Person',
        name: r.author || 'Verified User',
      },
      reviewRating: {
        '@type': 'Rating',
        ratingValue: Number(r.rating) || 5,
        bestRating: 5,
        worstRating: 1,
      },
      reviewBody: r.content,
    }));
  }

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
        item: pageUrl,
      },
    ],
  };

  const safeJsonLd = (obj: any) => JSON.stringify(obj).replace(/</g, '\\u003c');

  return (
    <>
      {/* Structured Data for Google Search Rich Snippets */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(softwareJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
      />

      {/* Silent click & view tracker - fires card_view on mount */}
      <ItemViewTracker itemId={item.id} />

      {/* TopNavBar */}
      <Header />

      {/* Main content */}
      <main className="max-w-container-max w-full mx-auto px-gutter py-md flex-grow">
        {/* Back Button */}
        <div className="mb-md">
          <Link 
            href="/" 
            className="inline-flex items-center gap-xs bg-primary text-on-primary px-4 py-2 rounded-lg font-label-md text-label-md hover:brightness-110 active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            Back to Tools
          </Link>
        </div>

        {/* Hero Section Tool Card */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-md md:p-lg tool-card-shadow flex flex-col md:flex-row gap-lg mb-xl">
          <div className="w-full md:w-1/2 aspect-video rounded-lg overflow-hidden border border-outline-variant bg-surface-container-low group shrink-0">
            <img 
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" 
              src={optimizedImage} 
              alt={`${item.title} Screenshot Preview`}
            />
          </div>
          <div className="w-full md:w-1/2 flex flex-col justify-center">
            <div className="flex items-center gap-sm mb-base">
              <div className="w-10 h-10 bg-primary-container rounded-lg flex items-center justify-center text-white shrink-0">
                <span className="material-symbols-outlined">auto_fix_high</span>
              </div>
              <h1 className="font-headline-lg text-headline-lg text-on-surface font-bold">{item.title}</h1>
            </div>
            <p className="font-body-lg text-body-lg text-on-surface-variant mb-md leading-relaxed">
              {item.description}
            </p>
            <div className="flex flex-wrap gap-sm mb-lg">
              {item.tier === 'premium' && (
                <span className="bg-gradient-to-r from-amber-500 to-yellow-500 text-amber-950 px-sm py-1 rounded-full font-bold text-label-sm uppercase tracking-wider inline-flex items-center gap-1 shadow-sm">
                  <span className="material-symbols-outlined text-[14px]">diamond</span>
                  Premium Gold Sponsor
                </span>
              )}
              {item.tier === 'featured' && (
                <span className="bg-primary text-white px-sm py-1 rounded-full font-bold text-label-sm uppercase tracking-wider inline-flex items-center gap-1 shadow-sm">
                  <span className="material-symbols-outlined text-[14px]">workspace_premium</span>
                  Featured Sponsor
                </span>
              )}
              <Link
                href={`/category/${catSlug}`}
                className="bg-surface-container-high hover:bg-primary hover:text-white text-on-surface-variant px-sm py-1 rounded-full font-label-sm text-label-sm uppercase tracking-wider border border-outline-variant transition-colors"
              >
                {item.category}
              </Link>
              {dynamicTags.map((tag, idx) => (
                <span
                  key={idx}
                  className="bg-surface-container-high text-on-surface-variant px-sm py-1 rounded-full font-label-sm text-label-sm uppercase tracking-wider border border-outline-variant"
                >
                  {tag}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap gap-sm items-stretch sm:items-center">
              <VisitWebsiteButton itemId={item.id} url={item.url} />
              <Link
                href={`/items/${item.id}/alternatives`}
                className="inline-flex items-center justify-center gap-xs bg-surface-container-high hover:bg-primary hover:text-white text-on-surface px-4 py-3 rounded-lg font-label-md text-label-md border border-outline-variant transition-all active:scale-95 whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[18px]">compare_arrows</span>
                Compare Alternatives
              </Link>
              <EditToolButton itemId={item.id} itemTitle={item.title} />
              <div className="flex items-center gap-xs text-on-surface-variant font-label-md whitespace-nowrap self-center">
                <span className="material-symbols-outlined text-primary text-[18px]">verified</span>
                Verified Listing
              </div>
            </div>
          </div>
        </section>

        {/* Two Column Layout */}
        <div className="flex flex-col lg:flex-row gap-xl">
          {/* Left Column (70%) */}
          <div className="lg:w-[70%] space-y-xl">
            {/* Detailed Description */}
            <section>
              <h2 className="font-headline-md text-headline-md text-on-surface mb-md">Detailed Overview</h2>
              <div className="space-y-md text-on-surface-variant font-body-md leading-relaxed">
                {(() => {
                  return (
                    <div className="space-y-lg">
                      <p className="text-[17px] leading-relaxed text-on-surface-variant font-medium">{overviewText}</p>
                      
                      {seoData.target_audience && (
                        <div className="bg-primary/5 p-md rounded-xl border border-primary/10">
                          <h3 className="font-headline-md text-[18px] text-primary font-bold mb-xs flex items-center gap-2">
                            <span className="material-symbols-outlined text-[20px]">group</span>
                            Who is this for?
                          </h3>
                          <p className="text-on-surface-variant">{seoData.target_audience}</p>
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-md mt-lg">
                        {seoData.pros && seoData.pros.length > 0 && (
                          <div className="space-y-xs bg-surface-container-lowest p-md rounded-xl border border-outline-variant shadow-sm">
                            <h3 className="font-headline-md text-[18px] text-emerald-600 font-bold mb-sm flex items-center gap-2">
                              <span className="material-symbols-outlined text-[20px]">check_circle</span>
                              Key Advantages
                            </h3>
                            <ul className="space-y-2">
                              {seoData.pros.map((pro: string, i: number) => (
                                <li key={i} className="flex items-start gap-2 text-on-surface-variant text-sm">
                                  <span className="material-symbols-outlined text-emerald-500 text-[18px] shrink-0">done</span>
                                  <span>{pro}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {seoData.cons && seoData.cons.length > 0 && (
                          <div className="space-y-xs bg-surface-container-lowest p-md rounded-xl border border-outline-variant shadow-sm">
                            <h3 className="font-headline-md text-[18px] text-rose-600 font-bold mb-sm flex items-center gap-2">
                              <span className="material-symbols-outlined text-[20px]">cancel</span>
                              Potential Drawbacks
                            </h3>
                            <ul className="space-y-2">
                              {seoData.cons.map((con: string, i: number) => (
                                <li key={i} className="flex items-start gap-2 text-on-surface-variant text-sm">
                                  <span className="material-symbols-outlined text-rose-400 text-[18px] shrink-0">close</span>
                                  <span>{con}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      {seoData.pricing && (
                        <div className="mt-md">
                          <h3 className="font-headline-md text-[18px] text-on-surface font-bold mb-xs flex items-center gap-2">
                            <span className="material-symbols-outlined text-[20px]">payments</span>
                            Pricing Model
                          </h3>
                          <p className="text-on-surface-variant text-sm bg-surface-container-low p-sm rounded-lg border border-outline-variant/50">{seoData.pricing}</p>
                        </div>
                      )}

                      <div className="mt-md">
                        <h3 className="font-headline-md text-[18px] text-on-surface font-bold mb-xs flex items-center gap-2">
                          <span className="material-symbols-outlined text-[20px]">compare_arrows</span>
                          Top Alternatives
                        </h3>
                        {seoData.alternatives && seoData.alternatives.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-3">
                            {seoData.alternatives.map((alt: string, i: number) => (
                              <span key={i} className="bg-surface-container-high text-on-surface-variant px-3 py-1 rounded-full text-xs font-semibold border border-outline-variant/30">
                                {alt}
                              </span>
                            ))}
                          </div>
                        )}
                        <Link
                          href={`/items/${item.id}/alternatives`}
                          className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
                        >
                          <span>Compare Top {item.title} Alternatives (2026 Guide)</span>
                          <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                        </Link>
                      </div>

                      {/* DEEP DIVE LONG-FORM CONTENT */}
                      {seoData.deep_dive && (Array.isArray(seoData.deep_dive) ? seoData.deep_dive.length > 0 : typeof seoData.deep_dive === 'string') && (
                        <div className="mt-xl space-y-lg border-t border-outline-variant/30 pt-lg">
                          <h2 className="font-headline-lg text-[24px] text-on-surface font-bold mb-md">In-Depth Review</h2>
                          {Array.isArray(seoData.deep_dive) ? (
                            seoData.deep_dive.map((section: any, idx: number) => (
                              <div key={idx} className="space-y-sm">
                                {section.title && <h3 className="font-headline-md text-[20px] text-on-surface font-bold">{section.title}</h3>}
                                <p className="text-on-surface-variant text-[16px] leading-relaxed whitespace-pre-line">{section.content || section}</p>
                              </div>
                            ))
                          ) : (
                            <div className="space-y-sm">
                              <p className="text-on-surface-variant text-[16px] leading-relaxed whitespace-pre-line">{seoData.deep_dive}</p>
                            </div>
                          )}
                        </div>
                      )}
                      
                      {/* Render legacy title1/desc1 if they exist for backwards compatibility */}
                      {seoData.title1 && (
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-lg mt-lg">
                           <div className="space-y-base">
                             <h3 className="font-headline-md text-[20px] text-on-surface font-semibold">{seoData.title1}</h3>
                             <p>{seoData.desc1}</p>
                           </div>
                           <div className="space-y-base">
                             <h3 className="font-headline-md text-[20px] text-on-surface font-semibold">{seoData.title2}</h3>
                             <p>{seoData.desc2}</p>
                           </div>
                         </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </section>

            {/* Key Features */}
            <section>
              <h2 className="font-headline-md text-headline-md text-on-surface mb-md">Key Features</h2>
              {item.key_features && item.key_features.length >= 3 ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
                  <div className="bg-surface-container-lowest p-md rounded-xl border border-outline-variant tool-card-shadow">
                    <span className="material-symbols-outlined text-primary mb-base" style={{ fontVariationSettings: "'FILL' 1" }}>image</span>
                    <h4 className="font-headline-md text-[18px] text-on-surface mb-xs font-semibold">{item.key_features[0]}</h4>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      {item.key_features_descriptions?.[0] || "Elevate product and marketing visuals into stunning premium-grade graphics with simple inputs."}
                    </p>
                  </div>
                  <div className="bg-surface-container-lowest p-md rounded-xl border border-outline-variant tool-card-shadow">
                    <span className="material-symbols-outlined text-primary mb-base" style={{ fontVariationSettings: "'FILL' 1" }}>trending_up</span>
                    <h4 className="font-headline-md text-[18px] text-on-surface mb-xs font-semibold">{item.key_features[1]}</h4>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      {item.key_features_descriptions?.[1] || "Tuned specifically around retail psychology to capture traffic and maximize checkout actions."}
                    </p>
                  </div>
                  <div className="bg-surface-container-lowest p-md rounded-xl border border-outline-variant tool-card-shadow">
                    <span className="material-symbols-outlined text-primary mb-base" style={{ fontVariationSettings: "'FILL' 1" }}>integration_instructions</span>
                    <h4 className="font-headline-md text-[18px] text-on-surface mb-xs font-semibold">{item.key_features[2]}</h4>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      {item.key_features_descriptions?.[2] || "Zero complex integrations required. Deploy, embed, or integrate into storefront configurations instantly."}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
                  <div className="bg-surface-container-lowest p-md rounded-xl border border-outline-variant tool-card-shadow">
                    <span className="material-symbols-outlined text-primary mb-base" style={{ fontVariationSettings: "'FILL' 1" }}>image</span>
                    <h4 className="font-headline-md text-[18px] text-on-surface mb-xs font-semibold">Visual Excellence</h4>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">Elevate product and marketing visuals into stunning premium-grade graphics with simple inputs.</p>
                  </div>
                  <div className="bg-surface-container-lowest p-md rounded-xl border border-outline-variant tool-card-shadow">
                    <span className="material-symbols-outlined text-primary mb-base" style={{ fontVariationSettings: "'FILL' 1" }}>trending_up</span>
                    <h4 className="font-headline-md text-[18px] text-on-surface mb-xs font-semibold">Conversion Lift</h4>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">Tuned specifically around retail psychology to capture traffic and maximize checkout actions.</p>
                  </div>
                  <div className="bg-surface-container-lowest p-md rounded-xl border border-outline-variant tool-card-shadow">
                    <span className="material-symbols-outlined text-primary mb-base" style={{ fontVariationSettings: "'FILL' 1" }}>integration_instructions</span>
                    <h4 className="font-headline-md text-[18px] text-on-surface mb-xs font-semibold">Simple Launch</h4>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">Zero complex integrations required. Deploy, embed, or integrate into storefront configurations instantly.</p>
                  </div>
                </div>
              )}
            </section>

            {/* Customer Reviews */}
            <ItemReviews itemId={item.id} itemTitle={item.title} reviews={reviews} />

          </div>

          {/* Right Column Sidebar (30%) */}
          <aside className="lg:w-[30%] space-y-lg">
            <div className="sticky top-28 space-y-lg">
              {item.tier === 'featured' || item.tier === 'premium' ? (
                /* ── Competitor-Free Clean Sponsor Card for Featured & Premium ── */
                <div
                  className={`rounded-2xl p-md border-2 shadow-sm ${
                    item.tier === 'premium'
                      ? 'bg-gradient-to-br from-amber-500/10 via-surface-container-lowest to-yellow-500/5 border-amber-500/40'
                      : 'bg-gradient-to-br from-primary/10 via-surface-container-lowest to-primary/5 border-primary/30'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className={`material-symbols-outlined text-[22px] ${
                        item.tier === 'premium' ? 'text-amber-500' : 'text-primary'
                      }`}
                    >
                      {item.tier === 'premium' ? 'diamond' : 'workspace_premium'}
                    </span>
                    <h2 className="font-headline-md text-[18px] text-on-surface font-bold">
                      {item.tier === 'premium' ? 'Official Premium Sponsor' : 'Official Featured Sponsor'}
                    </h2>
                  </div>
                  <p className="text-xs text-on-surface-variant leading-relaxed mb-4">
                    <strong>{item.title}</strong> is a verified {item.tier === 'premium' ? 'Premium Gold' : 'Featured'} partner in{' '}
                    <strong>{item.category}</strong> — vetted by EcomStacks with an ad-free, distraction-free listing page.
                  </p>
                  <VisitWebsiteButton itemId={item.id} url={item.url} />
                </div>
              ) : (
                <>
                  <h2 className="font-headline-md text-[20px] text-on-surface font-bold">Similar Recommendations</h2>

                  {recommendations.length === 0 ? (
                    <p className="text-body-sm text-on-surface-variant">No recommended tools found in this category yet.</p>
                  ) : (
                    recommendations.map((rec) => {
                      const isRecPremium = rec.tier === 'premium';
                      const isRecFeatured = rec.tier === 'featured';
                      return (
                        <div
                          key={rec.id}
                          className={`bg-surface-container-lowest rounded-xl overflow-hidden tool-card-shadow tool-card-hover group ${
                            isRecPremium
                              ? 'border-2 border-amber-500/50'
                              : isRecFeatured
                                ? 'border-2 border-primary/40'
                                : 'border border-outline-variant'
                          }`}
                        >
                          <Link href={`/items/${rec.id}`} className="block h-32 bg-surface-container-low overflow-hidden relative">
                            <img 
                              className="w-full h-full object-cover brightness-90 group-hover:brightness-100 group-hover:scale-105 transition-all duration-500" 
                              src={getOptimizedCloudinaryUrl(rec.image_url)} 
                              alt={rec.title} 
                            />
                            {(isRecPremium || isRecFeatured) && (
                              <span
                                className={`absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider shadow-sm ${
                                  isRecPremium
                                    ? 'bg-amber-500 text-amber-950'
                                    : 'bg-primary text-white'
                                }`}
                              >
                                {isRecPremium ? 'Premium Pick' : 'Featured Pick'}
                              </span>
                            )}
                          </Link>
                          <div className="p-md">
                            <div className="flex items-center justify-between mb-xs">
                              <h3 className="font-headline-md text-[16px] text-on-surface font-semibold line-clamp-1 min-w-0">
                                <Link href={`/items/${rec.id}`} className="hover:text-primary transition-colors">
                                  {rec.title}
                                </Link>
                              </h3>
                              <span className="material-symbols-outlined text-tertiary-container text-[16px] shrink-0 ml-2" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                            </div>
                            <p className="font-body-sm text-body-sm text-on-surface-variant mb-md line-clamp-1">{rec.description}</p>
                            <Link className="text-primary font-label-sm text-label-sm flex items-center gap-xs hover:underline" href={`/items/${rec.id}`}>
                              View Details
                            </Link>
                          </div>
                        </div>
                      );
                    })
                  )}
                </>
              )}

              {/* Featured in Curated Buying Guides (Internal SEO Linking) */}
              {(() => {
                const relatedGuides = getCollectionsForItem(item);
                if (relatedGuides.length === 0) return null;
                return (
                  <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-md tool-card-shadow">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-on-surface-variant mb-2.5 flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-primary text-[16px]">auto_awesome</span>
                      Featured in Buying Guides
                    </h3>
                    <div className="flex flex-col gap-2">
                      {relatedGuides.map((guide) => (
                        <Link
                          key={guide.slug}
                          href={`/best/${guide.slug}`}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-surface-container-low hover:bg-primary/10 text-xs font-bold text-on-surface hover:text-primary transition-colors group"
                        >
                          <span className="flex items-center gap-1.5 min-w-0 truncate">
                            <span className="material-symbols-outlined text-[15px] text-primary shrink-0">{guide.icon}</span>
                            <span className="truncate">Best {guide.shortName}</span>
                          </span>
                          <span className="material-symbols-outlined text-[15px] shrink-0 group-hover:translate-x-0.5 transition-transform">
                            arrow_forward
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Official Maker Embed Badge */}
              <EmbedBadgeWidget itemId={item.id} itemTitle={item.title} compact />

              {/* Sidebar CTA */}
              <div className="bg-primary-container p-md rounded-xl text-white shadow-md">
                <h4 className="font-headline-md text-[18px] mb-xs font-bold text-white">List your AI tool</h4>
                <p className="font-body-sm text-body-sm text-on-primary-container mb-md leading-relaxed">
                  Promote your tool to e-commerce brands and online sellers looking for AI and SaaS solutions.
                </p>
                <Link 
                  href="/?submit=true"
                  className="bg-white text-primary px-md py-sm rounded-lg font-label-md text-label-md w-full hover:bg-surface-container-lowest transition-colors text-center block shadow-sm"
                >
                  Get Started
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </>
  );
}
