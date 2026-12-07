import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const canonicalUrl = 'https://ecomstacksdirectory.com/tools';

export const metadata: Metadata = {
  title: 'Free E-Commerce & Shopify Calculators (Profit Margin & ROAS) | EcomStacks',
  description:
    'Free browser-based calculators for Shopify merchants and DTC brands: calculate true unit profit margin after fees and find your exact break-even ROAS & CPA.',
  alternates: {
    canonical: canonicalUrl,
  },
  openGraph: {
    title: 'Free E-Commerce & Shopify Calculators | EcomStacks',
    description:
      'Instant Shopify Profit Margin Calculator and Break-Even ROAS Calculator with zero signup required.',
    url: canonicalUrl,
    type: 'website',
    siteName: 'EcomStacks',
  },
};

const FREE_TOOLS = [
  {
    slug: 'shopify-profit-calculator',
    badge: 'Unit Economics',
    icon: 'calculate',
    title: 'Shopify Profit Margin & Fee Calculator',
    description:
      'Calculate true net profit per order, exact Shopify payment processing fees (Basic / Grow / Advanced), break-even CPA, and projected monthly profit.',
    highlights: ['Shopify Basic / Grow / Advanced fee presets', 'Stacked unit cost bar', 'Instant break-even CPA & ROAS'],
  },
  {
    slug: 'roas-calculator',
    badge: 'Paid Ads & Scaling',
    icon: 'monitoring',
    title: 'E-Commerce Break-Even ROAS Calculator',
    description:
      'Find the exact Return on Ad Spend (ROAS) needed to stay profitable across Meta, TikTok, and Google Ads—with a 6-level profitability scenario matrix.',
    highlights: ['Interactive ROAS slider', 'Break-even ROAS & max CPA', '1.5x–5.0x monthly profit matrix'],
  },
];

export default function FreeToolsHubPage() {
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://ecomstacksdirectory.com' },
      { '@type': 'ListItem', position: 2, name: 'Free Calculators', item: canonicalUrl },
    ],
  };

  const safeJsonLd = (obj: unknown) => JSON.stringify(obj).replace(/</g, '\\u003c');

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
      />

      <Header />

      <main className="max-w-container-max w-full mx-auto px-gutter py-lg flex-grow space-y-xl">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-on-surface-variant font-medium">
          <Link href="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <span>/</span>
          <span className="text-on-surface font-semibold">Free Calculators</span>
        </nav>

        <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-lg md:p-xl tool-card-shadow">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="inline-flex items-center gap-1.5 bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              <span className="material-symbols-outlined text-[16px]">calculate</span>
              100% Free · No Signup
            </span>
          </div>
          <h1
            className="text-3xl md:text-5xl font-extrabold text-on-surface tracking-tight mb-4"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Free E-Commerce &amp; Shopify Calculators
          </h1>
          <p className="text-base md:text-lg text-on-surface-variant max-w-3xl leading-relaxed">
            Fast, accurate browser utilities built for Shopify founders, Amazon sellers, and DTC media buyers. Run your numbers before scaling ad spend.
          </p>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-lg">
          {FREE_TOOLS.map((tool) => (
            <Link
              key={tool.slug}
              href={`/tools/${tool.slug}`}
              className="group bg-surface-container-lowest border border-outline-variant rounded-2xl p-lg tool-card-shadow hover:border-primary/60 transition-all flex flex-col justify-between gap-5"
            >
              <div>
                <span className="inline-flex items-center gap-1.5 bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold mb-3">
                  <span className="material-symbols-outlined text-[16px]">{tool.icon}</span>
                  {tool.badge}
                </span>
                <h2
                  className="text-2xl font-extrabold text-on-surface group-hover:text-primary transition-colors mb-2"
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                >
                  {tool.title}
                </h2>
                <p className="text-sm text-on-surface-variant leading-relaxed mb-4">
                  {tool.description}
                </p>
                <ul className="space-y-1.5 text-xs font-medium text-on-surface-variant">
                  {tool.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-emerald-500 text-[15px]">check_circle</span>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-outline-variant/60 flex items-center justify-between">
                <span className="text-xs font-semibold text-on-surface-variant">Free browser tool</span>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-primary group-hover:translate-x-0.5 transition-transform">
                  Open Calculator
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </span>
              </div>
            </Link>
          ))}
        </section>

        {/* Cross-link to Curated Tool Guides */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-on-surface">Looking for tools to boost your conversion rate or lower CPA?</h2>
            <p className="text-sm text-on-surface-variant mt-1">
              Browse 80+ vetted e-commerce AI tools and side-by-side comparison guides on EcomStacks.
            </p>
          </div>
          <Link
            href="/best"
            className="inline-flex items-center justify-center gap-1.5 bg-primary text-on-primary px-5 py-2.5 rounded-lg text-sm font-bold hover:brightness-110 transition-all shrink-0"
          >
            Explore Best Tool Guides
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  );
}
