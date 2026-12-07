'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const handleSubscribe = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('loading');
    setFeedback('');
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      if (res.ok) {
        setStatus('success');
        setFeedback('Subscribed! Check your inbox next month.');
        setEmail('');
      } else {
        setStatus('error');
        setFeedback('Already subscribed or invalid email.');
      }
    } catch {
      setStatus('error');
      setFeedback('Network error. Please try again.');
    }
  };

  return (
    <footer
      id="footer-anchor"
      className="w-full bg-[#09090b] border-t border-neutral-800/90 shrink-0 pt-14 pb-10 mt-auto text-left"
    >
      <div className="max-w-container-max w-full mx-auto px-gutter">
        {/* Main 4-Column SaaS Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Column 1: Brand + Newsletter */}
          <div className="sm:col-span-2 lg:col-span-4 flex flex-col gap-4">
            <Link href="/" className="inline-flex items-center gap-2.5 w-fit group">
              <div className="relative w-8 h-8 flex items-center justify-center bg-black rounded shrink-0 border border-neutral-800 group-hover:border-neutral-600 transition-colors">
                <svg
                  className="w-4 h-4 text-white"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M12 3L21 7.5L12 12L3 7.5L12 3Z" fill="currentColor" fillOpacity="0.2" />
                  <path d="M3 12L12 16.5L21 12" />
                  <path d="M3 16.5L12 21L21 16.5" />
                </svg>
              </div>
              <span
                className="text-[22px] font-extrabold tracking-[-0.045em] text-white select-none"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                Ecom<span className="text-neutral-400">Stacks</span>
              </span>
            </Link>

            <p className="text-sm text-neutral-400 leading-relaxed max-w-sm">
              Discover the best high-converting micro-tools and AI stacks built specifically for e-commerce growth.
            </p>

            {/* Compact Newsletter Form */}
            <div className="pt-2 max-w-sm">
              <div className="text-xs font-bold uppercase tracking-[0.1em] text-neutral-300 mb-2">
                Monthly E-Commerce Digest
              </div>
              <form className="flex gap-2" onSubmit={handleSubscribe}>
                <input
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onInvalid={(e) =>
                    (e.target as HTMLInputElement).setCustomValidity('Please enter a valid email address.')
                  }
                  onInput={(e) => (e.target as HTMLInputElement).setCustomValidity('')}
                  placeholder="you@store.com"
                  className="flex-1 min-w-0 bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-white text-sm placeholder:text-neutral-500 focus:outline-none focus:border-neutral-500 transition-colors"
                />
                <button
                  type="submit"
                  disabled={status === 'loading'}
                  className="bg-white text-black font-bold px-4 py-2 rounded-lg text-sm hover:bg-neutral-200 disabled:opacity-60 transition-colors shrink-0 cursor-pointer"
                >
                  {status === 'loading' ? '...' : 'Subscribe'}
                </button>
              </form>
              {feedback && (
                <p
                  className={`text-xs mt-2 font-medium ${
                    status === 'success' ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {feedback}
                </p>
              )}
            </div>
          </div>

          {/* Column 2: Categories */}
          <div className="lg:col-span-2">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-neutral-400 mb-4">
              Categories
            </h3>
            <ul className="space-y-2.5 text-[13.5px]">
              <li>
                <Link
                  href="/category/visual-design"
                  className="text-neutral-300 hover:text-white transition-colors"
                >
                  Visual &amp; Design
                </Link>
              </li>
              <li>
                <Link
                  href="/category/copywriting-marketing"
                  className="text-neutral-300 hover:text-white transition-colors"
                >
                  Copywriting &amp; Marketing
                </Link>
              </li>
              <li>
                <Link
                  href="/category/store-optimization"
                  className="text-neutral-300 hover:text-white transition-colors"
                >
                  Store Optimization
                </Link>
              </li>
              <li>
                <Link
                  href="/category/automation"
                  className="text-neutral-300 hover:text-white transition-colors"
                >
                  Automation
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Buying Guides */}
          <div className="lg:col-span-3">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-neutral-400 mb-4">
              <Link href="/best" className="hover:text-white transition-colors">
                Buying Guides
              </Link>
            </h3>
            <ul className="space-y-2.5 text-[13.5px]">
              <li>
                <Link
                  href="/best/ai-product-photography"
                  className="text-neutral-300 hover:text-white transition-colors"
                >
                  AI Product Photography
                </Link>
              </li>
              <li>
                <Link
                  href="/best/ai-fashion-apparel-tools"
                  className="text-neutral-300 hover:text-white transition-colors"
                >
                  Fashion &amp; Ghost Mannequin
                </Link>
              </li>
              <li>
                <Link
                  href="/best/ecommerce-video-ads"
                  className="text-neutral-300 hover:text-white transition-colors"
                >
                  AI Video Ads &amp; UGC
                </Link>
              </li>
              <li>
                <Link
                  href="/best/background-remover-image-upscalers"
                  className="text-neutral-300 hover:text-white transition-colors"
                >
                  Background Removers &amp; Upscalers
                </Link>
              </li>
              <li>
                <Link
                  href="/best/shopify-cro-landing-pages"
                  className="text-neutral-300 hover:text-white transition-colors"
                >
                  Shopify CRO &amp; Landing Pages
                </Link>
              </li>
              <li>
                <Link
                  href="/best/shopify-email-sms-marketing"
                  className="text-neutral-300 hover:text-white transition-colors"
                >
                  Email &amp; SMS Marketing
                </Link>
              </li>
              <li>
                <Link
                  href="/best/amazon-marketplace-seller-tools"
                  className="text-neutral-300 hover:text-white transition-colors"
                >
                  Marketplace &amp; Seller Ops
                </Link>
              </li>
              <li>
                <Link
                  href="/best/ai-customer-support-automation"
                  className="text-neutral-300 hover:text-white transition-colors"
                >
                  AI Support &amp; Automation
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Free Calculators & Platform */}
          <div className="lg:col-span-3 flex flex-col gap-6">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-neutral-400 mb-4">
                <Link href="/tools" className="hover:text-white transition-colors">
                  Free Calculators
                </Link>
              </h3>
              <ul className="space-y-2.5 text-[13.5px]">
                <li>
                  <Link
                    href="/tools/shopify-profit-calculator"
                    className="text-neutral-300 hover:text-white transition-colors"
                  >
                    Shopify Profit Margin Calculator
                  </Link>
                </li>
                <li>
                  <Link
                    href="/tools/roas-calculator"
                    className="text-neutral-300 hover:text-white transition-colors"
                  >
                    Break-Even ROAS Calculator
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-neutral-400 mb-3">
                Platform
              </h3>
              <ul className="space-y-2 text-[13.5px]">
                <li>
                  <Link href="/pricing" className="text-neutral-300 hover:text-white transition-colors">
                    Pricing
                  </Link>
                </li>
                <li>
                  <Link href="/manage" className="text-neutral-300 hover:text-white transition-colors">
                    Find My Tools
                  </Link>
                </li>
                <li>
                  <Link href="/?submit=true" className="text-neutral-300 hover:text-white transition-colors">
                    Submit a Tool
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-12 pt-6 border-t border-neutral-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>&copy; {new Date().getFullYear()} EcomStacks. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/terms" className="hover:text-neutral-200 transition-colors">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-neutral-200 transition-colors">
              Privacy
            </Link>
            <Link href="/api/rss" className="hover:text-neutral-200 transition-colors">
              RSS Feed
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
