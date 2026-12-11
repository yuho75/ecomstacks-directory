import React from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { getEarlyBirdStatus } from '@/lib/earlyBird';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata = {
  title: 'Pricing - EcomStacks',
  description: 'Simple, transparent pricing to list and feature your AI & e-commerce tool on EcomStacks directory.',
};

export default async function PricingPage() {
  const earlyBird = await getEarlyBirdStatus();

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      {/* Header */}
      <Header />

      {/* Hero */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-md md:px-xl py-24 flex flex-col items-center">
        <div className="text-center max-w-4xl mb-16 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <h1
            className="text-4xl md:text-5xl font-extrabold text-on-surface tracking-tight mb-4"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Boost Your Google SEO &amp; Capture Competitor Traffic
          </h1>
          <p className="text-lg text-on-surface-variant leading-relaxed">
            List your project for a permanent Do-Follow backlink, or upgrade to Featured to pin your tool at the top of the homepage, rank #1 across competitor pages &amp; alternatives guides, and keep your own page 100% competitor-free.
          </p>

          {earlyBird.isEarlyBirdActive ? (
            <div className="mt-6 inline-flex flex-col sm:flex-row items-center gap-2 bg-gradient-to-r from-green-500/10 via-emerald-500/10 to-teal-500/10 border border-green-500/30 text-green-700 px-5 py-3 rounded-2xl shadow-sm text-center">
              <div className="flex items-center gap-1.5 font-bold text-sm sm:text-base">
                <span className="text-xl">🔥</span>
                <span>Early Bird Special: First 100 Tools FREE!</span>
              </div>
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold bg-white/80 px-3 py-1 rounded-full border border-green-200">
                <span className="text-emerald-700">{earlyBird.totalApproved}/100 Claimed</span>
                <span className="text-neutral-300">•</span>
                <span className="text-red-600 font-extrabold animate-pulse">Only {earlyBird.remaining} spots left!</span>
              </div>
            </div>
          ) : (
            <div className="mt-6 inline-flex items-center gap-2 bg-neutral-100 border border-neutral-300 text-neutral-800 text-sm font-semibold px-4 py-2 rounded-full">
              <span className="material-symbols-outlined text-[16px]">verified</span>
              100+ Curated Tools Listed — Standard Listing: $9.99 (One-time)
            </div>
          )}
        </div>

        {/* Pricing Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-5xl">

          {/* ── Standard ($9.99 one-time) ── */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl p-8 flex flex-col hover:border-outline transition-colors relative">
            {earlyBird.isEarlyBirdActive ? (
              <div className="absolute -top-3 left-8 bg-emerald-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">
                Early Bird ({earlyBird.remaining} Left)
              </div>
            ) : (
              <div className="absolute -top-3 left-8 bg-neutral-800 text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">
                One-Time
              </div>
            )}
            <h3 className="text-xl font-bold text-on-surface mb-2">Standard</h3>
            <p className="text-on-surface-variant text-sm mb-6 h-10">
              Basic permanent directory listing and detail-page backlink.
            </p>

            {earlyBird.isEarlyBirdActive ? (
              <div className="mb-6 flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-on-surface">Free</span>
                <span className="text-on-surface-variant line-through text-base">$9.99</span>
                <span className="text-on-surface-variant text-sm font-medium ml-1">one-time</span>
              </div>
            ) : (
              <div className="mb-6">
                <span className="text-4xl font-extrabold text-on-surface">$9.99</span>
                <span className="text-on-surface-variant ml-2 text-sm">one-time</span>
              </div>
            )}

            <ul className="space-y-3.5 mb-8 flex-1">
              <li className="flex items-start gap-3">
                <span className="material-symbols-outlined text-green-500 text-[20px]">check_circle</span>
                <span className="text-sm text-on-surface font-semibold">Permanent Do-Follow Backlink (Detail Page)</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="material-symbols-outlined text-green-500 text-[20px]">check_circle</span>
                <span className="text-sm text-on-surface">Dedicated SEO Review &amp; Alternatives Page</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="material-symbols-outlined text-green-500 text-[20px]">check_circle</span>
                <span className="text-sm text-on-surface">Standard review queue (3–7 days)</span>
              </li>
              <li className="flex items-start gap-3 opacity-60">
                <span className="material-symbols-outlined text-neutral-400 text-[20px]">cancel</span>
                <span className="text-sm text-on-surface-variant">Competitor tools shown on your page</span>
              </li>
            </ul>

            <Link
              href="/?submit=true&tier=standard"
              className="w-full py-3 rounded-xl bg-primary text-white font-bold text-center transition-colors hover:brightness-110 active:scale-95"
            >
              {earlyBird.isEarlyBirdActive
                ? `Submit for Free (${earlyBird.remaining} Left)`
                : 'Get Listed — $9.99 (One-time)'}
            </Link>
          </div>

          {/* ── Featured ($9 / month, auto-renewing) ── */}
          <div className="bg-primary/5 border-2 border-primary rounded-3xl p-8 flex flex-col relative transform md:-translate-y-4 shadow-xl">
            <div className="absolute -top-4 inset-x-0 flex justify-center">
              <span className="bg-primary text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-sm">
                Most Popular · Founder Rate
              </span>
            </div>
            <h3 className="text-xl font-bold text-primary mb-2">Featured</h3>
            <p className="text-on-surface-variant text-sm mb-6 h-10">
              Dominate homepage, buying guides, and competitor traffic.
            </p>
            <div className="mb-6 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-on-surface">$9</span>
              <span className="text-on-surface-variant line-through text-base">$29</span>
              <span className="text-on-surface-variant text-sm font-medium">/ month</span>
            </div>
            <ul className="space-y-3.5 mb-8 flex-1">
              <li className="flex items-start gap-3">
                <span className="material-symbols-outlined text-primary text-[20px]">check_circle</span>
                <span className="text-sm text-on-surface font-bold">Homepage Top Do-Follow Backlink (Pinned 2× Wide Card)</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="material-symbols-outlined text-primary text-[20px]">check_circle</span>
                <span className="text-sm text-on-surface font-bold">#1 Priority on Curated Buying Guides, Sidebars &amp; Alternatives</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="material-symbols-outlined text-primary text-[20px]">check_circle</span>
                <span className="text-sm text-on-surface font-medium">Competitor-Free Listing Page (No Rival Ads)</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="material-symbols-outlined text-primary text-[20px]">check_circle</span>
                <span className="text-sm text-on-surface font-medium">24-Hour Priority Approval &amp; Category Top Spot</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="material-symbols-outlined text-primary text-[20px]">check_circle</span>
                <span className="text-sm text-on-surface font-medium">Cancel anytime (Permanent listing stays live)</span>
              </li>
            </ul>

            <Link
              href="/?submit=true&tier=featured"
              className="w-full py-3 rounded-xl bg-primary text-white font-bold text-center transition-colors hover:brightness-110 active:scale-95 shadow-md"
            >
              Get Featured — $9/mo
            </Link>
          </div>

          {/* ── Premium Annual ($79 / year, auto-renewing) ── */}
          <div className="bg-surface-container-lowest border-2 border-amber-500/40 rounded-3xl p-8 flex flex-col hover:border-amber-500 transition-colors relative shadow-sm">
            <div className="absolute -top-3 left-8 bg-amber-500 text-amber-950 text-xs font-extrabold px-3 py-1 rounded-full shadow-sm">
              Best Value · Save 27%
            </div>
            <h3 className="text-xl font-bold text-on-surface mb-2">Premium Annual</h3>
            <p className="text-on-surface-variant text-sm mb-6 h-10">
              Highest-priority Gold Sponsor status for a full year.
            </p>
            <div className="mb-2 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-on-surface">$79</span>
              <span className="text-on-surface-variant line-through text-base">$108</span>
              <span className="text-on-surface-variant text-sm font-medium">/ year</span>
            </div>
            <p className="text-xs font-semibold text-amber-700 mb-5">
              Only $6.58/mo billed yearly · Save $29/year
            </p>
            <ul className="space-y-3.5 mb-8 flex-1">
              <li className="flex items-start gap-3">
                <span className="material-symbols-outlined text-amber-500 text-[20px]">check_circle</span>
                <span className="text-sm text-on-surface font-bold">Gold Diamond 2× Wide Card (Ranked #1 Above Featured)</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="material-symbols-outlined text-amber-500 text-[20px]">check_circle</span>
                <span className="text-sm text-on-surface font-semibold">#1 Gold Row Across Buying Guides, Sidebars &amp; Alternatives</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="material-symbols-outlined text-amber-500 text-[20px]">check_circle</span>
                <span className="text-sm text-on-surface">12 Months Competitor-Free Detail Page &amp; Top Backlink</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="material-symbols-outlined text-amber-500 text-[20px]">check_circle</span>
                <span className="text-sm text-on-surface">Everything in Featured · Cancel anytime</span>
              </li>
            </ul>

            <Link
              href="/?submit=true&tier=premium"
              className="w-full py-3 rounded-xl bg-on-surface text-surface font-bold text-center transition-colors hover:brightness-90 active:scale-95 shadow-md"
            >
              Go Premium Annual — $79/yr
            </Link>
          </div>

        </div>

        {/* Crisp Side-by-Side Feature Comparison Table */}
        <section className="mt-16 w-full max-w-5xl bg-surface-container-lowest border border-outline-variant rounded-2xl p-md md:p-lg shadow-sm">
          <h2 className="text-xl md:text-2xl font-extrabold text-on-surface text-center mb-2">
            Why Founders Upgrade to Featured or Premium Annual
          </h2>
          <p className="text-sm text-on-surface-variant text-center mb-6">
            Compare exact SEO power, competitor-page exposure, and listing protection across plans.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-outline-variant text-xs uppercase tracking-wider text-on-surface-variant">
                  <th className="py-3 pr-4 font-bold">Feature / Exposure</th>
                  <th className="py-3 px-4 font-bold text-center">Standard ($9.99)</th>
                  <th className="py-3 px-4 font-bold text-center text-primary">Featured ($9/mo)</th>
                  <th className="py-3 pl-4 font-bold text-center text-amber-700">Premium ($79/yr)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40 text-xs sm:text-sm">
                <tr>
                  <td className="py-3 pr-4 font-semibold text-on-surface">Permanent Do-Follow Detail Backlink</td>
                  <td className="py-3 px-4 text-center text-emerald-600 font-bold">✓ Included</td>
                  <td className="py-3 px-4 text-center text-emerald-600 font-bold">✓ Included</td>
                  <td className="py-3 pl-4 text-center text-emerald-600 font-bold">✓ Included</td>
                </tr>
                <tr className="bg-surface-container-low/40">
                  <td className="py-3 pr-4 font-semibold text-on-surface">Homepage Top Do-Follow Backlink (Pinned 2× Card)</td>
                  <td className="py-3 px-4 text-center text-neutral-400">Buried as new tools join</td>
                  <td className="py-3 px-4 text-center text-primary font-bold">✓ Always Pinned</td>
                  <td className="py-3 pl-4 text-center text-amber-700 font-bold">✓ Gold #1 Priority</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-on-surface">#1 Placement on Competitor Sidebars (Same Category)</td>
                  <td className="py-3 px-4 text-center text-neutral-400">—</td>
                  <td className="py-3 px-4 text-center text-primary font-bold">✓ Featured Pick</td>
                  <td className="py-3 pl-4 text-center text-amber-700 font-bold">✓ #1 Premium Pick</td>
                </tr>
                <tr className="bg-surface-container-low/40">
                  <td className="py-3 pr-4 font-semibold text-on-surface">#1 Spot on Curated /best Buying Guides &amp; Alternatives</td>
                  <td className="py-3 px-4 text-center text-neutral-400">—</td>
                  <td className="py-3 px-4 text-center text-primary font-bold">✓ Top of Table</td>
                  <td className="py-3 pl-4 text-center text-amber-700 font-bold">✓ #1 Gold Row</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-on-surface">Competitor-Free Listing Page (No Rival Recommendations)</td>
                  <td className="py-3 px-4 text-center text-neutral-400">Shows 2 rivals</td>
                  <td className="py-3 px-4 text-center text-primary font-bold">✓ 100% Clean</td>
                  <td className="py-3 pl-4 text-center text-amber-700 font-bold">✓ 100% Clean</td>
                </tr>
                <tr className="bg-surface-container-low/40">
                  <td className="py-3 pr-4 font-semibold text-on-surface">Review &amp; Indexing Speed</td>
                  <td className="py-3 px-4 text-center text-on-surface-variant">3–7 days</td>
                  <td className="py-3 px-4 text-center text-primary font-bold">Within 24 hours</td>
                  <td className="py-3 pl-4 text-center text-amber-700 font-bold">Within 24 hours</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* FAQ / Trust Signals */}
        <div className="mt-12 max-w-2xl text-center space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-700">
          {earlyBird.isEarlyBirdActive ? (
            <p className="text-on-surface-variant text-sm">
              ⚡ <strong>Early Bird Phase:</strong> Standard listings are completely free for the first 100 tools (currently <strong>{earlyBird.totalApproved}/100 claimed</strong>, only <strong>{earlyBird.remaining} spots left</strong>). Once 100 approved tools are reached, Standard automatically transitions to $9.99 one-time. Featured ($9/mo) &amp; Premium Annual ($79/yr) renew automatically and can be canceled anytime.
            </p>
          ) : (
            <p className="text-on-surface-variant text-sm">
              ⚡ <strong>Transparent Billing:</strong> Standard listings are $9.99 one-time forever. Featured ($9/mo) &amp; Premium Annual ($79/yr) renew automatically via PayPal and can be canceled anytime — your permanent Standard listing always remains live.
            </p>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
