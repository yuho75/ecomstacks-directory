'use client';

import React, { useState } from 'react';

export interface HealthCheckResult {
  id: string;
  title: string;
  url: string;
  status: 'ok' | 'protected' | 'down';
  httpStatus: number | null;
  error?: string;
  hasBadge: boolean;
}

export interface AdminInsightsData {
  humanVsBot: {
    humanViews30d: number;
    humanUniques30d: number;
    todayHumanViews: number;
    todayHumanUniques: number;
    botViews30d: number;
    googlebotViews30d: number;
    todayGooglebotViews: number;
  };
  topReferrers: { source: string; count: number; isExternal: boolean }[];
  revenueStats: {
    totalApproved: number;
    earlyBirdLimit: number;
    earlyBirdRemaining: number;
    activeFeaturedSubs: number;
    activePremiumSubs: number;
    paidStandardCount: number;
    featuredTotalSlots: number;
    premiumTotalSlots: number;
    mrr: number;
    arr: number;
    oneTimeRevenue: number;
  };
  topPerformingTools: {
    id: string;
    title: string;
    category: string;
    tier: string;
    cardViews: number;
    websiteClicks: number;
    ctr: number;
  }[];
  categoryBreakdown: {
    category: string;
    count: number;
    percent: number;
  }[];
  dailySubmissions: {
    date: string;
    count: number;
  }[];
  bouncedEmails: Record<string, string>;
}

interface AdminInsightsHubProps {
  insights: AdminInsightsData;
  secretKey?: string | null;
  healthResults: Record<string, HealthCheckResult>;
  onHealthResultsChange: (results: Record<string, HealthCheckResult>) => void;
}

export default function AdminInsightsHub({
  insights,
  secretKey = null,
  healthResults,
  onHealthResultsChange,
}: AdminInsightsHubProps) {
  const [activeSubTab, setActiveSubTab] = useState<'traffic' | 'growth' | 'health'>('traffic');
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);

  const {
    humanVsBot,
    topReferrers,
    revenueStats,
    topPerformingTools,
    categoryBreakdown,
    dailySubmissions,
    bouncedEmails,
  } = insights;

  const progressPct = Math.min(
    100,
    Math.round((revenueStats.totalApproved / revenueStats.earlyBirdLimit) * 100)
  );

  const healthList = Object.values(healthResults);
  const downSites = healthList.filter((r) => r.status === 'down');
  const protectedSites = healthList.filter((r) => r.status === 'protected');
  const badgeSites = healthList.filter((r) => r.hasBadge);
  const okSites = healthList.filter((r) => r.status === 'ok');
  const bouncedEntries = Object.entries(bouncedEmails || {});

  const handleRunHealthScan = async () => {
    setScanning(true);
    setScanError(null);
    try {
      const res = await fetch('/api/admin/health-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secretKey }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Health scan failed');
      onHealthResultsChange(data.results || {});
      setLastCheckedAt(data.checkedAt || new Date().toISOString());
      setActiveSubTab('health');
    } catch (err: any) {
      setScanError(err.message || '점검 중 오류가 발생했습니다.');
    } finally {
      setScanning(false);
    }
  };

  const maxDailySub = Math.max(...dailySubmissions.map((d) => d.count), 1);

  const getCategoryBarColor = (cat: string) => {
    const c = cat.toLowerCase();
    if (c.includes('visual')) return 'bg-rose-500';
    if (c.includes('automation')) return 'bg-sky-500';
    if (c.includes('store')) return 'bg-emerald-500';
    if (c.includes('copywriting') || c.includes('marketing')) return 'bg-amber-500';
    return 'bg-neutral-500';
  };

  return (
    <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-md md:p-lg mb-lg shadow-sm space-y-md">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-sm pb-sm border-b border-outline-variant/50">
        <div>
          <h2
            className="text-lg font-extrabold text-on-surface flex items-center gap-xs"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            <span className="material-symbols-outlined text-primary text-[22px]">insights</span>
            비즈니스 인텔리전스 &amp; 운영 점검 (Executive Hub)
          </h2>
          <p className="text-[12px] text-on-surface-variant mt-0.5">
            수익(MRR), 얼리버드 유료화 진행률, 순수 인간 vs 구글봇 분리, 유입 경로, 사이트 건강·배지·메일 반송 통합 모니터
          </p>
        </div>

        <button
          type="button"
          onClick={handleRunHealthScan}
          disabled={scanning}
          className="inline-flex items-center justify-center gap-1.5 bg-on-surface text-surface hover:opacity-90 disabled:opacity-50 px-4 py-2 rounded-lg text-[12px] font-bold transition-all active:scale-95 shadow-sm cursor-pointer shrink-0"
        >
          {scanning ? (
            <>
              <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <span>전체 사이트 점검 중...</span>
            </>
          ) : (
            <>
              <span className="material-symbols-outlined text-[16px]">health_and_safety</span>
              <span>전체 사이트 접속 &amp; 배지 점검</span>
            </>
          )}
        </button>
      </div>

      {scanError && (
        <div className="bg-error/10 border border-error/20 text-error text-xs font-semibold px-3 py-2 rounded-lg">
          {scanError}
        </div>
      )}

      {/* Top 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-sm">
        {/* Card 1: Early Bird Countdown */}
        <div className="bg-surface-container-low/50 border border-outline-variant/80 rounded-xl p-md flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
              Early Bird → $9.99 유료화
            </span>
            <span className="text-[11px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
              {progressPct}%
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold text-on-surface tabular-nums">
              {revenueStats.totalApproved}
            </span>
            <span className="text-xs font-bold text-neutral-400">/ {revenueStats.earlyBirdLimit} 툴</span>
          </div>
          <div className="w-full h-2 bg-neutral-200 rounded-full overflow-hidden mt-2">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-primary rounded-full transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="text-[11px] text-neutral-500 mt-1.5 font-medium">
            {revenueStats.earlyBirdRemaining > 0
              ? `자동 유료화까지 ${revenueStats.earlyBirdRemaining}자리 남음`
              : '🎉 100개 돌파 · Standard $9.99 자동 유료화 활성'}
          </p>
        </div>

        {/* Card 2: MRR & Subscriptions */}
        <div className="bg-surface-container-low/50 border border-outline-variant/80 rounded-xl p-md flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
              월 반복 수익 (MRR)
            </span>
            <span className="material-symbols-outlined text-[16px] text-primary">payments</span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-on-surface tabular-nums">
              ${revenueStats.mrr.toFixed(0)}
            </span>
            <span className="text-xs font-bold text-neutral-500">/ mo</span>
            <span className="text-[11px] font-semibold text-primary ml-auto">
              ARR ${revenueStats.arr.toFixed(0)}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-semibold">
            <span className="bg-primary/10 text-primary px-1.5 py-0.5 rounded">
              Featured 구독 {revenueStats.activeFeaturedSubs}
            </span>
            <span className="bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded">
              Premium 연간 {revenueStats.activePremiumSubs}
            </span>
          </div>
          <p className="text-[11px] text-neutral-500 mt-1.5">
            단건 매출: ${revenueStats.oneTimeRevenue.toFixed(2)} ({revenueStats.paidStandardCount}건)
          </p>
        </div>

        {/* Card 3: Human vs Bot Traffic (30d) */}
        <div className="bg-surface-container-low/50 border border-outline-variant/80 rounded-xl p-md flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
              순수 사람 vs 구글봇 (30일)
            </span>
            <span className="material-symbols-outlined text-[16px] text-emerald-600">person_check</span>
          </div>
          <div className="mt-2 flex items-baseline gap-3">
            <div>
              <span className="text-2xl font-extrabold text-emerald-700 tabular-nums">
                {humanVsBot.humanUniques30d.toLocaleString()}
              </span>
              <span className="text-[11px] text-neutral-500 ml-1 font-semibold">순수 방문자</span>
            </div>
            <div className="ml-auto text-right">
              <span className="text-sm font-extrabold text-sky-700 tabular-nums">
                {humanVsBot.googlebotViews30d.toLocaleString()}
              </span>
              <span className="block text-[10px] text-neutral-400">Googlebot</span>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-neutral-500 pt-1.5 border-t border-outline-variant/40">
            <span>오늘 사람: <strong className="text-emerald-700">{humanVsBot.todayHumanUniques}명</strong> ({humanVsBot.todayHumanViews}뷰)</span>
            <span>오늘 구글봇: <strong className="text-sky-700">{humanVsBot.todayGooglebotViews}</strong></span>
          </div>
        </div>

        {/* Card 4: Health, Badges & Bounces Summary */}
        <div className="bg-surface-container-low/50 border border-outline-variant/80 rounded-xl p-md flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
              품질 · 배지 · 메일 반송
            </span>
            <span className="material-symbols-outlined text-[16px] text-amber-600">verified</span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
            <div className="bg-white border border-outline-variant/60 rounded-lg py-1.5">
              <span className={`block text-base font-extrabold tabular-nums ${downSites.length > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                {healthList.length > 0 ? downSites.length : '—'}
              </span>
              <span className="text-[10px] font-bold text-neutral-500">접속불가</span>
            </div>
            <div className="bg-white border border-outline-variant/60 rounded-lg py-1.5">
              <span className="block text-base font-extrabold tabular-nums text-amber-600">
                {healthList.length > 0 ? badgeSites.length : '—'}
              </span>
              <span className="text-[10px] font-bold text-neutral-500">배지 🏅</span>
            </div>
            <div className="bg-white border border-outline-variant/60 rounded-lg py-1.5">
              <span className={`block text-base font-extrabold tabular-nums ${bouncedEntries.length > 0 ? 'text-rose-600' : 'text-neutral-500'}`}>
                {bouncedEntries.length}
              </span>
              <span className="text-[10px] font-bold text-neutral-500">메일반송</span>
            </div>
          </div>
          <p className="text-[10.5px] text-neutral-400 mt-1.5 truncate">
            {lastCheckedAt
              ? `최근 점검: 정상 ${okSites.length} · 방화벽 ${protectedSites.length}`
              : '우측 상단 버튼으로 75개 사이트 즉시 점검'}
          </p>
        </div>
      </div>

      {/* Sub-Tabs Selector */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => setActiveSubTab('traffic')}
          className={`px-3 py-1.5 rounded-lg text-[12px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
            activeSubTab === 'traffic'
              ? 'bg-primary text-white shadow-sm'
              : 'bg-surface-container-low text-neutral-600 hover:bg-surface-container'
          }`}
        >
          <span className="material-symbols-outlined text-[15px]">public</span>
          유입 경로 &amp; 인기 툴 TOP 10
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('growth')}
          className={`px-3 py-1.5 rounded-lg text-[12px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
            activeSubTab === 'growth'
              ? 'bg-primary text-white shadow-sm'
              : 'bg-surface-container-low text-neutral-600 hover:bg-surface-container'
          }`}
        >
          <span className="material-symbols-outlined text-[15px]">donut_small</span>
          카테고리 분포 &amp; 신규 등록 추이
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('health')}
          className={`px-3 py-1.5 rounded-lg text-[12px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
            activeSubTab === 'health'
              ? 'bg-primary text-white shadow-sm'
              : 'bg-surface-container-low text-neutral-600 hover:bg-surface-container'
          }`}
        >
          <span className="material-symbols-outlined text-[15px]">shield</span>
          사이트 점검 · 배지 · 메일 반송
          {(downSites.length > 0 || bouncedEntries.length > 0) && (
            <span className="bg-rose-500 text-white text-[10px] font-extrabold px-1.5 py-0.2 rounded-full">
              {downSites.length + bouncedEntries.length}
            </span>
          )}
        </button>
      </div>

      {/* Tab 1: Top Referrers & Top Performing Tools (CTR) */}
      {activeSubTab === 'traffic' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-md animate-in fade-in duration-200">
          {/* Top Referrers */}
          <div className="border border-outline-variant/70 rounded-xl p-md bg-white">
            <h3 className="text-[13.5px] font-extrabold text-on-surface mb-2 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[17px] text-primary">travel_explore</span>
              유입 경로 순위 (Top Referrers · 최근 30일 순수 사람)
            </h3>
            {topReferrers.length === 0 ? (
              <p className="text-xs text-neutral-400 py-6 text-center">아직 수집된 유입 경로 데이터가 없습니다.</p>
            ) : (
              <div className="overflow-x-auto max-h-[260px] overflow-y-auto">
                <table className="w-full text-left text-[12px] border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant/60 text-[11px] text-neutral-500">
                      <th className="py-1.5 pr-2 font-bold">유입 도메인 / 출처</th>
                      <th className="py-1.5 px-2 font-bold text-center">유형</th>
                      <th className="py-1.5 pl-2 font-bold text-right">방문수</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/30">
                    {topReferrers.map((ref, idx) => (
                      <tr key={idx} className="hover:bg-surface-container-low/50">
                        <td className="py-2 pr-2 font-semibold text-on-surface truncate max-w-[220px]" title={ref.source}>
                          {ref.source}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              ref.isExternal
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-neutral-100 text-neutral-500'
                            }`}
                          >
                            {ref.isExternal ? '외부 유입' : '직접/기타'}
                          </span>
                        </td>
                        <td className="py-2 pl-2 text-right font-bold tabular-nums text-on-surface">
                          {ref.count.toLocaleString()}회
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Top 10 Performing Tools by Clicks & CTR */}
          <div className="border border-outline-variant/70 rounded-xl p-md bg-white">
            <h3 className="text-[13.5px] font-extrabold text-on-surface mb-2 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[17px] text-emerald-600">trending_up</span>
              인기 툴 TOP 10 &amp; 클릭 전환율 (업셀링 타깃 후보)
            </h3>
            {topPerformingTools.length === 0 ? (
              <p className="text-xs text-neutral-400 py-6 text-center">아직 클릭 데이터가 충분하지 않습니다.</p>
            ) : (
              <div className="overflow-x-auto max-h-[260px] overflow-y-auto">
                <table className="w-full text-left text-[12px] border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant/60 text-[11px] text-neutral-500">
                      <th className="py-1.5 pr-2 font-bold">툴</th>
                      <th className="py-1.5 px-2 font-bold text-right">조회</th>
                      <th className="py-1.5 px-2 font-bold text-right">방문</th>
                      <th className="py-1.5 pl-2 font-bold text-right">CTR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/30 tabular-nums">
                    {topPerformingTools.map((tool) => (
                      <tr key={tool.id} className="hover:bg-surface-container-low/50">
                        <td className="py-2 pr-2 font-semibold text-on-surface truncate max-w-[180px]">
                          <a
                            href={`/items/${tool.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-primary hover:underline"
                          >
                            {tool.title}
                          </a>
                          {tool.tier === 'featured' && (
                            <span className="ml-1.5 text-[9.5px] bg-primary/10 text-primary px-1 py-0.5 rounded font-bold">
                              F
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-2 text-right text-indigo-700 font-bold">
                          {tool.cardViews.toLocaleString()}
                        </td>
                        <td className="py-2 px-2 text-right text-emerald-700 font-bold">
                          {tool.websiteClicks.toLocaleString()}
                        </td>
                        <td className="py-2 pl-2 text-right font-extrabold text-on-surface">
                          {tool.ctr.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Category Distribution & Daily Submissions Trend */}
      {activeSubTab === 'growth' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-md animate-in fade-in duration-200">
          {/* Category Breakdown */}
          <div className="border border-outline-variant/70 rounded-xl p-md bg-white space-y-3">
            <h3 className="text-[13.5px] font-extrabold text-on-surface flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[17px] text-rose-500">category</span>
              승인 툴 카테고리 분포 ({revenueStats.totalApproved}개)
            </h3>
            <div className="space-y-3">
              {categoryBreakdown.map((c) => (
                <div key={c.category}>
                  <div className="flex justify-between text-[12px] font-bold mb-1">
                    <span className="text-on-surface">{c.category}</span>
                    <span className="text-neutral-500 tabular-nums">
                      {c.count}개 ({c.percent}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-neutral-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${getCategoryBarColor(c.category)}`}
                      style={{ width: `${c.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Last 14 Days New Tool Submissions */}
          <div className="border border-outline-variant/70 rounded-xl p-md bg-white flex flex-col justify-between">
            <h3 className="text-[13.5px] font-extrabold text-on-surface mb-3 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[17px] text-sky-600">calendar_month</span>
              최근 14일 신규 툴 등록 추이
            </h3>
            <div className="flex items-end gap-1.5 h-36 pt-4">
              {dailySubmissions.map((d, idx) => {
                const heightPct = d.count > 0 ? Math.max(14, Math.round((d.count / maxDailySub) * 100)) : 4;
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end group">
                    <span className="text-[10px] font-bold text-on-surface tabular-nums">
                      {d.count > 0 ? d.count : ''}
                    </span>
                    <div
                      className={`w-full rounded-t-md transition-all ${
                        d.count > 0 ? 'bg-primary group-hover:brightness-110' : 'bg-neutral-200'
                      }`}
                      style={{ height: `${heightPct}%` }}
                      title={`${d.date}: ${d.count}개 등록`}
                    />
                    <span className="text-[9.5px] text-neutral-400 font-medium truncate max-w-full">
                      {d.date}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Site Health, Badge Detection & Resend Bounces */}
      {activeSubTab === 'health' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-md animate-in fade-in duration-200">
          {/* Broken Links */}
          <div className="border border-outline-variant/70 rounded-xl p-md bg-white">
            <h3 className="text-[13px] font-extrabold text-rose-600 mb-2 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[17px]">link_off</span>
              접속 불가 사이트 ({downSites.length})
            </h3>
            {healthList.length === 0 ? (
              <p className="text-xs text-neutral-400 py-4">
                상단 <strong>[전체 사이트 접속 &amp; 배지 점검]</strong> 버튼을 누르면 즉시 검사합니다.
              </p>
            ) : downSites.length === 0 ? (
              <p className="text-xs text-emerald-600 font-semibold py-4">
                🎉 접속 불가(죽은 링크) 사이트가 없습니다!
              </p>
            ) : (
              <ul className="space-y-2 max-h-[220px] overflow-y-auto text-xs">
                {downSites.map((s) => (
                  <li key={s.id} className="p-2 rounded-lg bg-rose-50 border border-rose-200">
                    <div className="font-bold text-rose-800">{s.title}</div>
                    <div className="text-[11px] text-rose-600 truncate">{s.url}</div>
                    <div className="text-[10.5px] text-rose-500 mt-0.5 font-mono">{s.error}</div>
                  </li>
                ))}
              </ul>
            )}
            {protectedSites.length > 0 && (
              <p className="text-[11px] text-neutral-400 mt-2">
                ※ 봇 방화벽(HTTP 403/429) 사이트 {protectedSites.length}개는 정상 운영 중일 가능성이 높습니다.
              </p>
            )}
          </div>

          {/* Backlink Badges Installed */}
          <div className="border border-outline-variant/70 rounded-xl p-md bg-white">
            <h3 className="text-[13px] font-extrabold text-amber-700 mb-2 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[17px]">workspace_premium</span>
              공식 배지 / 역백링크 설치 툴 ({badgeSites.length})
            </h3>
            {healthList.length === 0 ? (
              <p className="text-xs text-neutral-400 py-4">
                점검을 실행하면 우리 사이트(`ecomstacksdirectory.com`) 배지·링크를 달아준 툴을 자동 감지합니다.
              </p>
            ) : badgeSites.length === 0 ? (
              <p className="text-xs text-neutral-500 py-4">
                아직 홈페이지에 EcomStacks 배지를 설치한 툴이 감지되지 않았습니다.
              </p>
            ) : (
              <ul className="space-y-2 max-h-[220px] overflow-y-auto text-xs">
                {badgeSites.map((s) => (
                  <li key={s.id} className="p-2 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-amber-900 truncate">{s.title}</div>
                      <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-[11px] text-amber-700 hover:underline truncate block">
                        {s.url}
                      </a>
                    </div>
                    <span className="text-[10px] font-extrabold bg-amber-500 text-amber-950 px-1.5 py-0.5 rounded shrink-0">
                      배지 🏅
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Resend Bounced / Suppressed Emails */}
          <div className="border border-outline-variant/70 rounded-xl p-md bg-white">
            <h3 className="text-[13px] font-extrabold text-rose-700 mb-2 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[17px]">unsubscribe</span>
              Resend 반송 / 차단 이메일 ({bouncedEntries.length})
            </h3>
            {bouncedEntries.length === 0 ? (
              <p className="text-xs text-emerald-600 font-semibold py-4">
                최근 100건 발송 중 반송·차단된 이메일이 없습니다.
              </p>
            ) : (
              <ul className="space-y-1.5 max-h-[220px] overflow-y-auto text-xs">
                {bouncedEntries.map(([email, event]) => (
                  <li key={email} className="p-2 rounded-lg bg-rose-50/70 border border-rose-200 flex items-center justify-between gap-2">
                    <span className="font-semibold text-on-surface truncate" title={email}>
                      {email}
                    </span>
                    <span className="text-[10px] font-bold uppercase bg-rose-600 text-white px-1.5 py-0.5 rounded shrink-0">
                      {event}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
