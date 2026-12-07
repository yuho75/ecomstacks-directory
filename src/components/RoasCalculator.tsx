'use client';

import React, { useState } from 'react';

const AD_PRESETS = [
  { name: 'Meta Ads Starter', aov: 65, unitCost: 22, adSpend: 3000, roas: 2.8 },
  { name: 'TikTok UGC Scale', aov: 48, unitCost: 16, adSpend: 8000, roas: 2.3 },
  { name: 'High-AOV DTC', aov: 145, unitCost: 48, adSpend: 10000, roas: 3.4 },
];

const SCENARIO_ROAS = [1.5, 2.0, 2.5, 3.0, 4.0, 5.0];

export default function RoasCalculator() {
  const [aov, setAov] = useState<number>(65);
  const [unitCost, setUnitCost] = useState<number>(22);
  const [feeRate, setFeeRate] = useState<number>(2.9);
  const [adSpend, setAdSpend] = useState<number>(3000);
  const [targetRoas, setTargetRoas] = useState<number>(2.8);

  const safeAov = Math.max(0, Number.isFinite(aov) ? aov : 0);
  const safeUnitCost = Math.max(0, Number.isFinite(unitCost) ? unitCost : 0);
  const safeFeeRate = Math.max(0, Number.isFinite(feeRate) ? feeRate : 0);
  const safeAdSpend = Math.max(0, Number.isFinite(adSpend) ? adSpend : 0);
  const safeRoas = Math.max(0.1, Number.isFinite(targetRoas) ? targetRoas : 0.1);

  const feePerOrder = safeAov > 0 ? safeAov * (safeFeeRate / 100) + 0.3 : 0;
  const contributionPerOrder = safeAov - safeUnitCost - feePerOrder;
  const contributionMarginPct = safeAov > 0 ? (contributionPerOrder / safeAov) * 100 : 0;

  const breakEvenRoas =
    contributionPerOrder > 0 && safeAov > 0 ? safeAov / contributionPerOrder : null;
  const breakEvenCpa = Math.max(0, contributionPerOrder);

  const adRevenue = safeAdSpend * safeRoas;
  const estOrders = safeAov > 0 ? adRevenue / safeAov : 0;
  const totalProductAndFees = estOrders * (safeUnitCost + feePerOrder);
  const netProfitAfterAds = adRevenue - totalProductAndFees - safeAdSpend;
  const actualCpa = estOrders > 0 ? safeAdSpend / estOrders : 0;
  const isProfitable = breakEvenRoas !== null && safeRoas >= breakEvenRoas;

  const calcScenarioProfit = (r: number) => {
    const rev = safeAdSpend * r;
    const ord = safeAov > 0 ? rev / safeAov : 0;
    return rev - ord * (safeUnitCost + feePerOrder) - safeAdSpend;
  };

  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-md md:p-xl tool-card-shadow space-y-6">
      {/* Quick Presets */}
      <div className="flex flex-wrap items-center gap-2 pb-5 border-b border-outline-variant/60">
        <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
          Ad Benchmarks:
        </span>
        {AD_PRESETS.map((p) => (
          <button
            key={p.name}
            type="button"
            onClick={() => {
              setAov(p.aov);
              setUnitCost(p.unitCost);
              setAdSpend(p.adSpend);
              setTargetRoas(p.roas);
            }}
            className="px-3 py-1 rounded-full text-xs font-semibold bg-surface-container hover:bg-primary/10 hover:text-primary text-on-surface transition-colors cursor-pointer"
          >
            {p.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg">
        {/* Left Inputs */}
        <div className="lg:col-span-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant block mb-1.5">
                Average Order Value / AOV ($)
              </span>
              <input
                type="number"
                min="0"
                step="1"
                value={aov}
                onChange={(e) => setAov(parseFloat(e.target.value) || 0)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-3.5 py-2.5 text-base font-bold text-on-surface focus:outline-none focus:border-primary"
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant block mb-1.5">
                COGS + Shipping / Order ($)
              </span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={unitCost}
                onChange={(e) => setUnitCost(parseFloat(e.target.value) || 0)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-3.5 py-2.5 text-base font-bold text-on-surface focus:outline-none focus:border-primary"
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant block mb-1.5">
                Monthly Ad Spend ($)
              </span>
              <input
                type="number"
                min="0"
                step="100"
                value={adSpend}
                onChange={(e) => setAdSpend(parseFloat(e.target.value) || 0)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-3.5 py-2.5 text-base font-bold text-on-surface focus:outline-none focus:border-primary"
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant block mb-1.5">
                Payment Fee Rate (%)
              </span>
              <input
                type="number"
                min="0"
                step="0.1"
                value={feeRate}
                onChange={(e) => setFeeRate(parseFloat(e.target.value) || 0)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-3.5 py-2.5 text-base font-bold text-on-surface focus:outline-none focus:border-primary"
              />
            </label>
          </div>

          {/* Target ROAS Slider */}
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Current / Target ROAS
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0.5"
                  max="15"
                  step="0.1"
                  value={targetRoas}
                  onChange={(e) => setTargetRoas(parseFloat(e.target.value) || 0.5)}
                  className="w-20 bg-surface-container-lowest border border-outline-variant rounded-lg px-2.5 py-1 text-sm font-extrabold text-primary text-right tabular-nums"
                />
                <span className="text-sm font-bold text-on-surface-variant">x</span>
              </div>
            </div>
            <input
              type="range"
              min="0.8"
              max="8"
              step="0.1"
              value={Math.min(8, Math.max(0.8, safeRoas))}
              onChange={(e) => setTargetRoas(parseFloat(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-on-surface-variant mt-1 tabular-nums">
              <span>0.8x</span>
              <span>Break-Even: {breakEvenRoas ? `${breakEvenRoas.toFixed(2)}x` : 'N/A'}</span>
              <span>8.0x</span>
            </div>
          </div>
        </div>

        {/* Right Output */}
        <div className="lg:col-span-6 flex flex-col justify-between gap-4 bg-surface-container-low border border-outline-variant rounded-2xl p-md md:p-lg">
          <div
            className={`rounded-xl px-4 py-3 border text-sm font-bold flex items-center gap-2 ${
              isProfitable
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">
              {isProfitable ? 'check_circle' : 'warning'}
            </span>
            <span>
              {isProfitable
                ? `Profitable at ${safeRoas.toFixed(1)}x ROAS (+$${netProfitAfterAds.toLocaleString(undefined, { maximumFractionDigits: 0 })}/mo net)`
                : breakEvenRoas
                  ? `Below break-even (${breakEvenRoas.toFixed(2)}x needed to cover product & fee costs)`
                  : 'Unit cost exceeds AOV — raise price or lower COGS'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4">
              <div className="text-xs font-semibold text-on-surface-variant">Break-Even ROAS</div>
              <div
                className="text-3xl font-extrabold text-primary tabular-nums mt-1"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                {breakEvenRoas ? `${breakEvenRoas.toFixed(2)}x` : 'N/A'}
              </div>
              <div className="text-xs text-on-surface-variant mt-1 tabular-nums">
                Contribution Margin: <strong className="text-on-surface">{contributionMarginPct.toFixed(1)}%</strong>
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4">
              <div className="text-xs font-semibold text-on-surface-variant">Break-Even CPA</div>
              <div
                className="text-3xl font-extrabold text-on-surface tabular-nums mt-1"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                ${breakEvenCpa.toFixed(2)}
              </div>
              <div className="text-xs text-on-surface-variant mt-1 tabular-nums">
                Your CPA at {safeRoas.toFixed(1)}x: <strong className="text-on-surface">${actualCpa.toFixed(2)}</strong>
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4">
              <div className="text-xs font-semibold text-on-surface-variant">Ad-Driven Revenue</div>
              <div className="text-xl font-extrabold text-on-surface tabular-nums mt-1">
                ${adRevenue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
              <div className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                ~{Math.round(estOrders).toLocaleString()} orders/mo
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4">
              <div className="text-xs font-semibold text-on-surface-variant">Monthly Net Profit</div>
              <div
                className={`text-xl font-extrabold tabular-nums mt-1 ${
                  netProfitAfterAds >= 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {netProfitAfterAds >= 0
                  ? `+$${netProfitAfterAds.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
                  : `-$${Math.abs(netProfitAfterAds).toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
              </div>
              <div className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                After COGS, fees &amp; ads
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ROAS Scenario Comparison Strip */}
      <div className="pt-4 border-t border-outline-variant/60">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-on-surface-variant mb-3">
          Profitability Matrix by ROAS Level (at ${safeAdSpend.toLocaleString()} Monthly Ad Spend)
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {SCENARIO_ROAS.map((r) => {
            const p = calcScenarioProfit(r);
            const active = Math.abs(r - safeRoas) < 0.15;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setTargetRoas(r)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-primary/10 border-primary'
                    : 'bg-surface-container-low border-outline-variant hover:border-primary/40'
                }`}
              >
                <div className="text-xs font-extrabold text-on-surface tabular-nums">{r.toFixed(1)}x ROAS</div>
                <div
                  className={`text-sm font-extrabold tabular-nums mt-1 ${
                    p >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {p >= 0
                    ? `+$${p.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
                    : `-$${Math.abs(p).toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
