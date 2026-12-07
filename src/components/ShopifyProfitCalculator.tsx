'use client';

import React, { useState } from 'react';

type ShopifyPlanKey = 'basic' | 'shopify' | 'advanced' | 'custom';

const SHOPIFY_PLANS: Record<ShopifyPlanKey, { label: string; rate: number; fixed: number }> = {
  basic: { label: 'Shopify Basic (2.9% + $0.30)', rate: 2.9, fixed: 0.3 },
  shopify: { label: 'Shopify Grow (2.6% + $0.30)', rate: 2.6, fixed: 0.3 },
  advanced: { label: 'Shopify Advanced (2.4% + $0.30)', rate: 2.4, fixed: 0.3 },
  custom: { label: 'Custom Fee Rate', rate: 2.9, fixed: 0.3 },
};

const PRESETS = [
  { name: 'DTC Apparel ($49)', price: 49, cogs: 13, shipping: 5.5, adCost: 14, orders: 200 },
  { name: 'Skincare / Beauty ($34)', price: 34, cogs: 6.5, shipping: 4.5, adCost: 10, orders: 350 },
  { name: 'Home Gadget ($119)', price: 119, cogs: 32, shipping: 11, adCost: 30, orders: 120 },
];

export default function ShopifyProfitCalculator() {
  const [price, setPrice] = useState<number>(49);
  const [cogs, setCogs] = useState<number>(13);
  const [shipping, setShipping] = useState<number>(5.5);
  const [adCost, setAdCost] = useState<number>(14);
  const [plan, setPlan] = useState<ShopifyPlanKey>('basic');
  const [feeRate, setFeeRate] = useState<number>(2.9);
  const [feeFixed, setFeeFixed] = useState<number>(0.3);
  const [monthlyOrders, setMonthlyOrders] = useState<number>(200);
  const [copied, setCopied] = useState(false);

  const handlePlanChange = (nextPlan: ShopifyPlanKey) => {
    setPlan(nextPlan);
    if (nextPlan !== 'custom') {
      setFeeRate(SHOPIFY_PLANS[nextPlan].rate);
      setFeeFixed(SHOPIFY_PLANS[nextPlan].fixed);
    }
  };

  const applyPreset = (p: (typeof PRESETS)[number]) => {
    setPrice(p.price);
    setCogs(p.cogs);
    setShipping(p.shipping);
    setAdCost(p.adCost);
    setMonthlyOrders(p.orders);
  };

  const safePrice = Math.max(0, Number.isFinite(price) ? price : 0);
  const safeCogs = Math.max(0, Number.isFinite(cogs) ? cogs : 0);
  const safeShipping = Math.max(0, Number.isFinite(shipping) ? shipping : 0);
  const safeAdCost = Math.max(0, Number.isFinite(adCost) ? adCost : 0);
  const safeFeeRate = Math.max(0, Number.isFinite(feeRate) ? feeRate : 0);
  const safeFeeFixed = Math.max(0, Number.isFinite(feeFixed) ? feeFixed : 0);
  const safeOrders = Math.max(0, Number.isFinite(monthlyOrders) ? monthlyOrders : 0);

  const paymentFee = safePrice > 0 ? safePrice * (safeFeeRate / 100) + safeFeeFixed : 0;
  const grossProfit = safePrice - safeCogs - safeShipping - paymentFee;
  const grossMarginPct = safePrice > 0 ? (grossProfit / safePrice) * 100 : 0;
  const netProfit = grossProfit - safeAdCost;
  const netMarginPct = safePrice > 0 ? (netProfit / safePrice) * 100 : 0;

  const breakEvenCpa = Math.max(0, grossProfit);
  const breakEvenRoas = grossProfit > 0 && safePrice > 0 ? safePrice / grossProfit : null;
  const monthlyRevenue = safePrice * safeOrders;
  const monthlyNetProfit = netProfit * safeOrders;

  const marginStatus =
    netMarginPct >= 20
      ? { label: 'Healthy Margin', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' }
      : netMarginPct >= 10
        ? { label: 'Tight Margin', color: 'text-amber-700 bg-amber-50 border-amber-200' }
        : { label: 'Low / Unprofitable', color: 'text-rose-700 bg-rose-50 border-rose-200' };

  const denom = Math.max(safePrice, safeCogs + safeShipping + paymentFee + safeAdCost, 1);
  const pctCogs = Math.min(100, (safeCogs / denom) * 100);
  const pctShip = Math.min(100 - pctCogs, (safeShipping / denom) * 100);
  const pctFee = Math.min(100 - pctCogs - pctShip, (paymentFee / denom) * 100);
  const pctAd = Math.min(100 - pctCogs - pctShip - pctFee, (safeAdCost / denom) * 100);
  const pctNet = netProfit > 0 ? Math.max(0, 100 - pctCogs - pctShip - pctFee - pctAd) : 0;

  const handleCopySummary = () => {
    const summary = [
      `Shopify Profit Breakdown (via EcomStacks)`,
      `Selling Price: $${safePrice.toFixed(2)}`,
      `COGS: $${safeCogs.toFixed(2)} | Shipping: $${safeShipping.toFixed(2)} | Payment Fee: $${paymentFee.toFixed(2)} | Ad CPA: $${safeAdCost.toFixed(2)}`,
      `Net Profit / Order: $${netProfit.toFixed(2)} (${netMarginPct.toFixed(1)}% Net Margin)`,
      `Break-Even CPA: $${breakEvenCpa.toFixed(2)} | Break-Even ROAS: ${breakEvenRoas ? `${breakEvenRoas.toFixed(2)}x` : 'N/A'}`,
      `Monthly Est. (${safeOrders} orders): $${monthlyNetProfit.toLocaleString(undefined, { maximumFractionDigits: 0 })} net profit`,
    ].join('\n');
    navigator.clipboard?.writeText(summary).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-md md:p-xl tool-card-shadow">
      {/* Quick Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-5 mb-6 border-b border-outline-variant/60">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
            Quick Examples:
          </span>
          {PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => applyPreset(p)}
              className="px-3 py-1 rounded-full text-xs font-semibold bg-surface-container hover:bg-primary/10 hover:text-primary text-on-surface transition-colors cursor-pointer"
            >
              {p.name}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handleCopySummary}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline cursor-pointer"
        >
          <span className="material-symbols-outlined text-[15px]">
            {copied ? 'check' : 'content_copy'}
          </span>
          {copied ? 'Copied Summary!' : 'Copy Breakdown'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg">
        {/* Left: Inputs */}
        <div className="lg:col-span-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant block mb-1.5">
                Selling Price ($)
              </span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={price}
                onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-3.5 py-2.5 text-base font-bold text-on-surface focus:outline-none focus:border-primary"
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant block mb-1.5">
                Product Cost / COGS ($)
              </span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={cogs}
                onChange={(e) => setCogs(parseFloat(e.target.value) || 0)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-3.5 py-2.5 text-base font-bold text-on-surface focus:outline-none focus:border-primary"
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant block mb-1.5">
                Shipping &amp; Packaging ($)
              </span>
              <input
                type="number"
                min="0"
                step="0.25"
                value={shipping}
                onChange={(e) => setShipping(parseFloat(e.target.value) || 0)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-3.5 py-2.5 text-base font-bold text-on-surface focus:outline-none focus:border-primary"
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant block mb-1.5">
                Ad Spend / CPA per Order ($)
              </span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={adCost}
                onChange={(e) => setAdCost(parseFloat(e.target.value) || 0)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-3.5 py-2.5 text-base font-bold text-on-surface focus:outline-none focus:border-primary"
              />
            </label>
          </div>

          {/* Shopify Plan Selector */}
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant block mb-1.5">
              Shopify Payment Processing Plan
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(Object.keys(SHOPIFY_PLANS) as ShopifyPlanKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handlePlanChange(key)}
                  className={`text-left px-3 py-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                    plan === key
                      ? 'bg-primary/10 border-primary text-primary'
                      : 'bg-surface-container-low border-outline-variant text-on-surface-variant hover:border-on-surface/30'
                  }`}
                >
                  {SHOPIFY_PLANS[key].label}
                </button>
              ))}
            </div>
          </div>

          {plan === 'custom' && (
            <div className="grid grid-cols-2 gap-4 pt-1">
              <label className="block">
                <span className="text-xs font-bold text-on-surface-variant block mb-1">
                  Fee Rate (%)
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={feeRate}
                  onChange={(e) => setFeeRate(parseFloat(e.target.value) || 0)}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm font-bold text-on-surface"
                />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-on-surface-variant block mb-1">
                  Fixed Fee ($)
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.05"
                  value={feeFixed}
                  onChange={(e) => setFeeFixed(parseFloat(e.target.value) || 0)}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm font-bold text-on-surface"
                />
              </label>
            </div>
          )}

          {/* Monthly Volume Projection */}
          <label className="block pt-1">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Estimated Monthly Orders
              </span>
              <span className="text-xs font-extrabold text-primary tabular-nums">
                {safeOrders.toLocaleString()} orders/mo
              </span>
            </div>
            <input
              type="range"
              min="10"
              max="2000"
              step="10"
              value={Math.min(2000, safeOrders)}
              onChange={(e) => setMonthlyOrders(parseInt(e.target.value, 10) || 0)}
              className="w-full accent-primary cursor-pointer"
            />
          </label>
        </div>

        {/* Right: Real-Time Results */}
        <div className="lg:col-span-6 flex flex-col justify-between gap-4 bg-surface-container-low border border-outline-variant rounded-2xl p-md md:p-lg">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Unit Economics Result
              </span>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${marginStatus.color}`}>
                {marginStatus.label}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4">
                <div className="text-xs font-semibold text-on-surface-variant">Net Profit / Order</div>
                <div
                  className={`text-3xl font-extrabold tabular-nums mt-1 ${
                    netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                >
                  {netProfit >= 0 ? `$${netProfit.toFixed(2)}` : `-$${Math.abs(netProfit).toFixed(2)}`}
                </div>
                <div className="text-xs font-semibold text-on-surface-variant mt-1 tabular-nums">
                  Net Margin: <strong className="text-on-surface">{netMarginPct.toFixed(1)}%</strong>
                </div>
              </div>

              <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4">
                <div className="text-xs font-semibold text-on-surface-variant">Break-Even ROAS</div>
                <div
                  className="text-3xl font-extrabold text-on-surface tabular-nums mt-1"
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                >
                  {breakEvenRoas ? `${breakEvenRoas.toFixed(2)}x` : 'N/A'}
                </div>
                <div className="text-xs font-semibold text-on-surface-variant mt-1 tabular-nums">
                  Max Ad CPA: <strong className="text-on-surface">${breakEvenCpa.toFixed(2)}</strong>
                </div>
              </div>
            </div>

            {/* Stacked Cost Breakdown Bar */}
            <div className="mb-4">
              <div className="flex items-center justify-between text-xs font-semibold text-on-surface-variant mb-1.5">
                <span>Cost Breakdown per Order</span>
                <span className="tabular-nums">Gross Margin (before ads): {grossMarginPct.toFixed(1)}%</span>
              </div>
              <div className="w-full h-3.5 rounded-full overflow-hidden flex bg-surface-container-high">
                <div style={{ width: `${pctCogs}%` }} className="bg-slate-700" title="COGS" />
                <div style={{ width: `${pctShip}%` }} className="bg-sky-500" title="Shipping" />
                <div style={{ width: `${pctFee}%` }} className="bg-amber-500" title="Payment Fee" />
                <div style={{ width: `${pctAd}%` }} className="bg-violet-500" title="Ad Spend" />
                <div style={{ width: `${pctNet}%` }} className="bg-emerald-500" title="Net Profit" />
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-medium text-on-surface-variant mt-2 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-slate-700" /> COGS ${safeCogs.toFixed(2)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-sky-500" /> Shipping ${safeShipping.toFixed(2)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500" /> Fee ${paymentFee.toFixed(2)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-violet-500" /> Ads ${safeAdCost.toFixed(2)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" /> Profit ${Math.max(0, netProfit).toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Monthly Projection Strip */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-on-surface-variant">
                Projected Monthly Net Profit ({safeOrders.toLocaleString()} orders)
              </div>
              <div className="text-xs text-on-surface-variant/80 mt-0.5 tabular-nums">
                Est. Monthly Revenue: ${monthlyRevenue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
            </div>
            <div
              className={`text-xl font-extrabold tabular-nums shrink-0 ${
                monthlyNetProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              {monthlyNetProfit >= 0
                ? `+$${monthlyNetProfit.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
                : `-$${Math.abs(monthlyNetProfit).toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
