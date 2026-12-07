import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { supabaseAdmin, supabase } from '@/lib/supabase';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ShopifyProfitCalculator from '@/components/ShopifyProfitCalculator';
import VisitWebsiteButton from '@/components/VisitWebsiteButton';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const canonicalUrl = 'https://ecomstacksdirectory.com/tools/shopify-profit-calculator';

export const metadata: Metadata = {
  title: 'Free Shopify Profit Margin & Fee Calculator (2026) | EcomStacks',
  description:
    'Calculate your true Shopify profit margin after COGS, shipping, Shopify Payments fees (Basic, Grow, Advanced), and ad spend CPA. Instant break-even ROAS included.',
  alternates: {
    canonical: canonicalUrl,
  },
  openGraph: {
    title: 'Free Shopify Profit Margin & Fee Calculator (2026) | EcomStacks',
    description:
      'Instant unit economics calculator for Shopify & DTC brands. See net profit per order, exact payment fees, break-even CPA, and monthly profit projection.',
    url: canonicalUrl,
    type: 'website',
    siteName: 'EcomStacks',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Shopify Profit Margin & Fee Calculator (2026)',
    description: 'Check your true Shopify net profit margin, fees, and break-even ROAS in seconds.',
  },
};

const FAQS = [
  {
    question: 'What is a healthy net profit margin for a Shopify store?',
    answer:
      'Most healthy DTC Shopify brands target a 60%+ gross margin (before ads) and a 15%–25% net profit margin after ad spend, shipping, and payment fees. Below 10% net margin leaves very little buffer for returns or rising CPMs.',
  },
  {
    question: 'What are Shopify Payments processing fees in 2026?',
    answer:
      'Standard US online card rates are 2.9% + $0.30 on Shopify Basic, 2.6% + $0.30 on Shopify Grow, and 2.4% + $0.30 on Shopify Advanced. If you use a third-party gateway, Shopify may also charge an additional transaction fee.',
  },
  {
    question: 'How do you calculate Break-Even CPA and Break-Even ROAS?',
    answer:
      'Break-Even CPA equals your Gross Profit per order (Selling Price minus COGS, Shipping, and Payment Fee). Break-Even ROAS equals Selling Price divided by Gross Profit—any ROAS above that number generates net profit.',
  },
];

async function getRecommendedMarginTools() {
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
      'seller-margin',
      'rebuy',
      'instant',
      'pagefly',
      'alia popups',
      'loox',
      'triple whale',
      'thoughtmetric',
    ];

    const picked = data
      .filter((it: any) => {
        const t = String(it.title || '').toLowerCase();
        return preferredTitles.some((p) => t.includes(p)) || it.category === 'Store Optimization';
      })
      .sort((a: any, b: any) => {
        const aIdx = preferredTitles.findIndex((p) => String(a.title || '').toLowerCase().includes(p));
        const bIdx = preferredTitles.findIndex((p) => String(b.title || '').toLowerCase().includes(p));
        const aScore = aIdx === -1 ? 99 : aIdx;
        const bScore = bIdx === -1 ? 99 : bIdx;
        return aScore - bScore;
      })
      .slice(0, 6);

    return picked;
  } catch {
    return [];
  }
}

export default async function ShopifyProfitCalculatorPage() {
  const recommendedTools = await getRecommendedMarginTools();

  const webAppJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Shopify Profit Margin & Fee Calculator',
    url: canonicalUrl,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description:
      'Free online calculator to compute Shopify unit profit margin, payment processing fees, break-even CPA, and break-even ROAS.',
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
      { '@type': 'ListItem', position: 3, name: 'Shopify Profit Calculator', item: canonicalUrl },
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
          <span className="text-on-surface font-semibold">Shopify Profit Margin Calculator</span>
        </nav>

        {/* Header */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              <span className="material-symbols-outlined text-[15px]">calculate</span>
              Free E-Commerce Calculator
            </span>
            <Link
              href="/tools/roas-calculator"
              className="inline-flex items-center gap-1 bg-surface-container hover:bg-surface-container-high text-on-surface-variant px-3 py-1 rounded-full text-xs font-semibold transition-colors"
            >
              Switch to ROAS Calculator →
            </Link>
          </div>
          <h1
            className="text-3xl md:text-5xl font-extrabold text-on-surface tracking-tight"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Shopify Profit Margin &amp; Fee Calculator
          </h1>
          <p className="text-base md:text-lg text-on-surface-variant max-w-3xl leading-relaxed">
            Instantly see your true net profit per order after product COGS, shipping, Shopify Payments fees, and ad spend—plus your exact break-even CPA and ROAS.
          </p>
        </section>

        {/* Interactive Calculator */}
        <ShopifyProfitCalculator />

        {/* Contextual Conversion Block: Vetted Margin & CRO Tools */}
        {recommendedTools.length > 0 && (
          <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-md md:p-lg tool-card-shadow">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-md">
              <div>
                <h2 className="font-headline-md text-[22px] text-on-surface font-bold">
                  Tools to Boost Your Store Margin &amp; AOV
                </h2>
                <p className="text-sm text-on-surface-variant mt-1">
                  Tight margin? Raising AOV by 15% with upsells or better landing pages often beats chasing cheaper clicks.
                </p>
              </div>
              <Link
                href="/best/shopify-cro-landing-pages"
                className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1 shrink-0"
              >
                Compare All CRO Tools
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
              Shopify Profit Formulas Explained
            </h2>
            <ul className="space-y-3 text-sm text-on-surface-variant leading-relaxed">
              <li>
                <strong className="text-on-surface">Gross Profit:</strong> Selling Price − COGS − Shipping − Payment Fee
              </li>
              <li>
                <strong className="text-on-surface">Net Profit:</strong> Gross Profit − Ad Spend (CPA)
              </li>
              <li>
                <strong className="text-on-surface">Net Margin (%):</strong> (Net Profit ÷ Selling Price) × 100
              </li>
              <li>
                <strong className="text-on-surface">Break-Even ROAS:</strong> Selling Price ÷ Gross Profit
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
