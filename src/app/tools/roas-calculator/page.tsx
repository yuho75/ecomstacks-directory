import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { supabaseAdmin, supabase } from '@/lib/supabase';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import RoasCalculator from '@/components/RoasCalculator';
import VisitWebsiteButton from '@/components/VisitWebsiteButton';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const canonicalUrl = 'https://ecomstacksdirectory.com/tools/roas-calculator';

export const metadata: Metadata = {
  title: 'Free E-Commerce Break-Even ROAS Calculator (Meta, TikTok & Google Ads) | EcomStacks',
  description:
    'Find your exact break-even ROAS and max CPA for Shopify and DTC ads. Compare monthly net profit across 1.5x to 5.0x ROAS scenarios instantly.',
  alternates: {
    canonical: canonicalUrl,
  },
  openGraph: {
    title: 'Free E-Commerce Break-Even ROAS Calculator (2026) | EcomStacks',
    description:
      'Calculate break-even ROAS, maximum profitable CPA, and monthly net profit across Meta, TikTok, and Google Ads.',
    url: canonicalUrl,
    type: 'website',
    siteName: 'EcomStacks',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free E-Commerce Break-Even ROAS Calculator',
    description: 'Know your exact break-even ROAS before scaling Meta, TikTok, or Google Ads.',
  },
};

const FAQS = [
  {
    question: 'What is Break-Even ROAS in e-commerce?',
    answer:
      'Break-Even ROAS is the minimum Return on Ad Spend required so your ad-driven revenue covers product cost, shipping, payment fees, and the ad spend itself. For example, if your contribution margin before ads is 50%, your break-even ROAS is 2.0x.',
  },
  {
    question: 'Why does a 2.5x ROAS lose money for some Shopify stores and profit for others?',
    answer:
      'Because unit margins differ dramatically. A skincare brand with a 75% margin breaks even at just 1.33x ROAS, whereas a low-margin gadget store with a 35% margin needs 2.86x ROAS just to stop losing money.',
  },
  {
    question: 'How can DTC brands lower CPA and beat their break-even ROAS?',
    answer:
      'Focus on three levers: faster creative testing (AI product photography & UGC video ads), higher product page conversion rates, and raising Average Order Value (AOV) via bundles and cart upsells.',
  },
];

async function getRecommendedAdTools() {
  const isBypass = process.env.NEXT_PUBLIC_MOCK_BYPASS === 'true';
  const isPlaceholder =
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');

  if (isPlaceholder || isBypass) return [];

  try {
    const client = supabaseAdmin || supabase;
    const { data, error } = await client
      .from('items')
      .select('id, title, description, url, category, tier')
      .eq('status', 'approved')
      .order('created_at', { ascending: false });

    if (error || !data) return [];

    const preferredTitles = [
      'triple whale',
      'thoughtmetric',
      'nereo',
      'adcreative.ai',
      'reeling',
      'pebblely',
      'klaviyo',
      'orisu',
    ];

    return data
      .filter((it: any) => {
        const t = String(it.title || '').toLowerCase();
        return preferredTitles.some((p) => t.includes(p));
      })
      .sort((a: any, b: any) => {
        const aIdx = preferredTitles.findIndex((p) => String(a.title || '').toLowerCase().includes(p));
        const bIdx = preferredTitles.findIndex((p) => String(b.title || '').toLowerCase().includes(p));
        return (aIdx === -1 ? 99 : aIdx) - (bIdx === -1 ? 99 : bIdx);
      })
      .slice(0, 6);
  } catch {
    return [];
  }
}

export default async function RoasCalculatorPage() {
  const recommendedTools = await getRecommendedAdTools();

  const webAppJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'E-Commerce Break-Even ROAS Calculator',
    url: canonicalUrl,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description:
      'Free calculator to find break-even ROAS, maximum CPA, and monthly net ad profit for Shopify and DTC e-commerce stores.',
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://ecomstacksdirectory.com' },
      { '@type': 'ListItem', position: 2, name: 'Free Calculators', item: 'https://ecomstacksdirectory.com/tools' },
      { '@type': 'ListItem', position: 3, name: 'Break-Even ROAS Calculator', item: canonicalUrl },
    ],
  };

  const safeJsonLd = (obj: unknown) => JSON.stringify(obj).replace(/</g, '\\u003c');

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(webAppJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }} />

      <Header />

      <main className="max-w-container-max w-full mx-auto px-gutter py-lg flex-grow space-y-xl">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-on-surface-variant font-medium">
          <Link href="/" className="hover:text-primary transition-colors">Home</Link>
          <span>/</span>
          <Link href="/tools" className="hover:text-primary transition-colors">Free Calculators</Link>
          <span>/</span>
          <span className="text-on-surface font-semibold">Break-Even ROAS Calculator</span>
        </nav>

        {/* Header */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              <span className="material-symbols-outlined text-[15px]">monitoring</span>
              Paid Ads Profitability Tool
            </span>
            <Link
              href="/tools/shopify-profit-calculator"
              className="inline-flex items-center gap-1 bg-surface-container hover:bg-surface-container-high text-on-surface-variant px-3 py-1 rounded-full text-xs font-semibold transition-colors"
            >
              Switch to Shopify Profit Calculator →
            </Link>
          </div>
          <h1
            className="text-3xl md:text-5xl font-extrabold text-on-surface tracking-tight"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            E-Commerce Break-Even ROAS Calculator
          </h1>
          <p className="text-base md:text-lg text-on-surface-variant max-w-3xl leading-relaxed">
            Know your exact break-even ROAS and maximum profitable CPA before scaling Meta, TikTok, or Google Shopping campaigns.
          </p>
        </section>

        {/* Interactive ROAS Calculator */}
        <RoasCalculator />

        {/* Contextual Conversion Block: Ad Creative & Attribution Tools */}
        {recommendedTools.length > 0 && (
          <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-md md:p-lg tool-card-shadow">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-md">
              <div>
                <h2 className="font-headline-md text-[22px] text-on-surface font-bold">
                  Vetted Tools to Improve ROAS &amp; Lower CPA
                </h2>
                <p className="text-sm text-on-surface-variant mt-1">
                  Track true ad attribution and ship higher-converting creative tests faster with these curated e-commerce tools.
                </p>
              </div>
              <Link
                href="/best/ecommerce-video-ads"
                className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1 shrink-0"
              >
                Compare AI Video Ad Tools
                <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {recommendedTools.map((tool: any) => (
                <div
                  key={tool.id}
                  className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/70 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <Link
                        href={`/items/${tool.id}`}
                        className="font-bold text-[15px] text-on-surface hover:text-primary transition-colors truncate"
                      >
                        {tool.title}
                      </Link>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant bg-surface-container px-2 py-0.5 rounded shrink-0">
                        {tool.category}
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant leading-relaxed line-clamp-2">
                      {tool.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-outline-variant/50">
                    <Link
                      href={`/items/${tool.id}`}
                      className="text-xs font-semibold text-on-surface-variant hover:text-primary hover:underline"
                    >
                      Read Review
                    </Link>
                    <VisitWebsiteButton itemId={tool.id} url={tool.url} compact />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Formula & FAQ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg">
          <section className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-2xl p-lg tool-card-shadow">
            <h2 className="font-headline-md text-[20px] text-on-surface font-bold mb-3">
              Break-Even ROAS Formula
            </h2>
            <ul className="space-y-3 text-sm text-on-surface-variant leading-relaxed">
              <li>
                <strong className="text-on-surface">Contribution Margin:</strong> AOV − (COGS + Shipping + Payment Fee)
              </li>
              <li>
                <strong className="text-on-surface">Break-Even CPA:</strong> Equals your exact Contribution Margin per order
              </li>
              <li>
                <strong className="text-on-surface">Break-Even ROAS:</strong> AOV ÷ Contribution Margin
              </li>
              <li>
                <strong className="text-on-surface">Rule of Thumb:</strong> Aim for at least 1.3x–1.5x above break-even ROAS to leave healthy net profit after returns and overhead.
              </li>
            </ul>
          </section>

          <section className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-2xl p-lg tool-card-shadow">
            <h2 className="font-headline-md text-[20px] text-on-surface font-bold mb-4">
              Frequently Asked Questions
            </h2>
            <div className="space-y-4">
              {FAQS.map((faq, idx) => (
                <div key={idx} className={idx > 0 ? 'pt-4 border-t border-outline-variant/50' : ''}>
                  <h3 className="text-[15px] font-bold text-on-surface mb-1">{faq.question}</h3>
                  <p className="text-sm text-on-surface-variant leading-relaxed">{faq.answer}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
