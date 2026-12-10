'use client';

import React, { useState } from 'react';

export interface HealthCheckResult {
  id: string;
  title: string;
  url: string;
  status: 'ok' | 'protected' | 'down';
  httpStatus: number | null;
  error?: string;
  severity?: 'likely_dead' | 'check_manually';
  reasonKo?: string;
  hasBadge: boolean;
}

export interface AdminInsightsData {
  humanVsBot: {
    allTimeHumanViews?: number;
    allTimeHumanUniques?: number;
    allTimeGooglebotViews?: number;
    allTimeBotViews?: number;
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
    totalRevenue?: number;
    thisMonthRevenue?: number;
    dailyRevenueHistory?: { date: string; rawDate: number; amount: number; count: number }[];
    dailyRevenue14d?: number[];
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
  dailySubmissionsHistory?: {
    date: string;
    rawDate: number;
    count: number;
  }[];
  dailyHumanUniques14d?: number[];
  dailyHumanViews14d?: number[];
  dailyGooglebotViews14d?: number[];
  dailyWebsiteClicks14d?: number[];
  totalCardViews?: number;
  totalWebsiteClicks?: number;
  todayWebsiteClicks?: number;
  last7dWebsiteClicks?: number;
  bouncedEmails: Record<string, string>;
  resendHealth?: {
    status: 'ok' | 'missing_key' | 'error';
    message?: string;
  };
  seoCrawlStats?: {
    botViews30d: number;
    botViews7d: number;
    todayBotViews: number;
    googleFamilyViews30d: number;
    newSeoPageBotViews30d: number;
    newSeoPagesCrawled: number;
    newSeoPagesTotal: number;
    searchEngineHumanVisits30d: number;
    botBreakdown: { bot: string; count: number }[];
    recentBotCrawls: { timeKst: string; bot: string; path: string; isNewSeo: boolean }[];
  };
}

export interface AdminAnalyticsSummary {
  totalViews: number;
  totalUniques: number;
  todayViews: number;
  todayUniques: number;
  dailyStats: { date: string; rawDate?: number; views: number; uniques: number }[];
  dailyStatsHuman?: { date: string; rawDate?: number; views: number; uniques: number }[];
  topPages: { path: string; count: number }[];
  topUserAgents?: { agent: string; count: number }[];
}

interface AdminInsightsHubProps {
  insights: AdminInsightsData;
  analytics?: AdminAnalyticsSummary | null;
  secretKey?: string | null;
  healthResults: Record<string, HealthCheckResult>;
  onHealthResultsChange: (results: Record<string, HealthCheckResult>) => void;
}

/** Crisp burnt-orange SVG sparkline with subtle vertical gradient */
function MiniSparkline({
  values,
  id,
  accent = '#f06a35',
}: {
  values: number[];
  id: string;
  accent?: string;
}) {
  const safeValues =
    values && values.length >= 2 ? values : [0, 0, 0, 0, 0, 0, 0, 0];
  const width = 140;
  const height = 42;
  const padY = 4;
  const max = Math.max(...safeValues, 1);
  const min = Math.min(...safeValues, 0);
  const range = Math.max(max - min, 1);
  const allZero = safeValues.every((v) => v === 0);

  const points = safeValues.map((v, i) => {
    const x = (i / (safeValues.length - 1)) * width;
    const y = allZero
      ? height - 6
      : height - padY - ((v - min) / range) * (height - padY * 2);
    return { x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L${width},${height} L0,${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-[108px] sm:w-[124px] h-[38px] shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.32" />
          <stop offset="100%" stopColor={accent} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#spark-${id})`} />
      <path
        d={linePath}
        fill="none"
        stroke={accent}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Monochrome + ember ring chart for category distribution */
function CategoryDonut({
  categories,
  total,
}: {
  categories: { category: string; count: number; percent: number }[];
  total: number;
}) {
  const palette = ['#ffffff', '#b4b4bd', '#7c7c88', '#f06a35', '#52525b'];
  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;
  const segments = categories.map((cat, idx) => {
    const fraction = total > 0 ? cat.count / total : 0;
    const length = fraction * circumference;
    const offset = -cumulative;
    cumulative += length;
    return {
      ...cat,
      color: palette[idx % palette.length],
      dashArray: `${Math.max(length - 2, 0)} ${circumference}`,
      dashOffset: offset,
    };
  });

  const shortName = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes('visual')) return 'Visual & Design';
    if (n.includes('automation')) return 'Automation';
    if (n.includes('store')) return 'Store Opt.';
    if (n.includes('copywriting') || n.includes('marketing')) return 'Marketing';
    return name;
  };

  return (
    <div className="flex items-center justify-between gap-5 pt-2">
      <div className="relative w-[124px] h-[124px] shrink-0">
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="#222228"
            strokeWidth="15"
          />
          {segments.map((seg) => (
            <circle
              key={seg.category}
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth="15"
              strokeDasharray={seg.dashArray}
              strokeDashoffset={seg.dashOffset}
              className="transition-all duration-500"
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-white tabular-nums leading-none">
            {total}
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400 mt-1">
            TOOLS
          </span>
        </div>
      </div>

      <div className="flex-1 min-w-0 space-y-2.5">
        {segments.map((seg) => (
          <div key={seg.category} className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-[1px] shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="text-[12.5px] font-medium text-zinc-100 truncate">
                {shortName(seg.category)}
              </span>
            </div>
            <span className="text-[12.5px] font-semibold text-zinc-200 tabular-nums shrink-0">
              {seg.count} <span className="text-zinc-400 font-normal">({seg.percent}%)</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminInsightsHub({
  insights,
  analytics = null,
  secretKey = null,
  healthResults,
  onHealthResultsChange,
}: AdminInsightsHubProps) {
  const [chartMode, setChartMode] = useState<'traffic' | 'submissions' | 'revenue'>('traffic');
  const [includeBots, setIncludeBots] = useState(false);
  const [trafficRange, setTrafficRange] = useState<7 | 30 | 90 | 180 | 365 | 'all'>(7);
  const [activeRankTab, setActiveRankTab] = useState<'tools' | 'referrers' | 'seo' | 'agents' | 'health'>('tools');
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
    dailySubmissionsHistory = [],
    dailyHumanUniques14d = [],
    dailyHumanViews14d = [],
    dailyWebsiteClicks14d = [],
    totalCardViews = 0,
    totalWebsiteClicks = 0,
    todayWebsiteClicks = 0,
    last7dWebsiteClicks = 0,
    bouncedEmails,
    resendHealth,
    seoCrawlStats,
  } = insights;

  const isResendError = Boolean(resendHealth && resendHealth.status !== 'ok');

  const progressPct = Math.min(
    100,
    Math.round((revenueStats.totalApproved / revenueStats.earlyBirdLimit) * 100)
  );

  const outboundCtr =
    totalCardViews > 0
      ? ((totalWebsiteClicks / totalCardViews) * 100).toFixed(1)
      : '0.0';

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
      setActiveRankTab('health');
    } catch (err: any) {
      setScanError(err.message || '점검 중 오류가 발생했습니다.');
    } finally {
      setScanning(false);
    }
  };

  // Build sparkline series
  const submissionsSpark = dailySubmissions.map((d) => d.count);
  const cumulativeEarlyBirdSpark = (() => {
    const subSum = submissionsSpark.reduce((a, b) => a + b, 0);
    let running = Math.max(0, revenueStats.totalApproved - subSum);
    return submissionsSpark.map((c) => {
      running += c;
      return running;
    });
  })();
  const totalRevenueVal = revenueStats.totalRevenue ?? revenueStats.oneTimeRevenue;
  const thisMonthRevenueVal = revenueStats.thisMonthRevenue ?? 0;
  const rawRevenueHistory = revenueStats.dailyRevenueHistory || [];
  const revenueSpark =
    revenueStats.dailyRevenue14d && revenueStats.dailyRevenue14d.length >= 2
      ? revenueStats.dailyRevenue14d
      : [0, 0, 0, 0, 0, 0, 0, 0];

  const isDailyRange = trafficRange === 7 || trafficRange === 30;

  // Auto-switch `ALL` from Monthly to Yearly once span exceeds 24 months (no quarterly)
  const shouldGroupByYear = (items: { rawDate?: number }[]) => {
    if (trafficRange !== 'all' || items.length === 0) return false;
    const months = new Set<string>();
    for (const it of items) {
      if (!it.rawDate) continue;
      const d = new Date(it.rawDate + 9 * 3600 * 1000);
      months.add(`${d.getUTCFullYear()}-${d.getUTCMonth() + 1}`);
      if (months.size > 24) return true;
    }
    return false;
  };

  // Aggregate Traffic Bar Chart Data (7D/30D = daily, 3M/6M/1Y = monthly, ALL = monthly <=24m else yearly)
  const rawTrafficSource =
    !includeBots && analytics?.dailyStatsHuman && analytics.dailyStatsHuman.length > 0
      ? analytics.dailyStatsHuman
      : analytics?.dailyStats || [];
  const trafficIsYearly = shouldGroupByYear(rawTrafficSource);

  const displayedTrafficStats = (() => {
    if (isDailyRange) {
      return rawTrafficSource.slice(-trafficRange);
    }

    const bucketMap: Record<string, { views: number; uniquesSum: number; maxUniques: number }> = {};
    const bucketOrder: string[] = [];
    rawTrafficSource.forEach((item) => {
      const d = item.rawDate ? new Date(item.rawDate + 9 * 3600 * 1000) : new Date();
      const label = trafficIsYearly
        ? `${d.getUTCFullYear()}년`
        : `${d.getUTCFullYear()}.${d.getUTCMonth() + 1}월`;
      if (!bucketMap[label]) {
        bucketMap[label] = { views: 0, uniquesSum: 0, maxUniques: 0 };
        bucketOrder.push(label);
      }
      bucketMap[label].views += item.views;
      bucketMap[label].uniquesSum += item.uniques;
      bucketMap[label].maxUniques = Math.max(bucketMap[label].maxUniques, item.uniques);
    });

    const allBuckets = bucketOrder.map((label) => {
      const data = bucketMap[label];
      const aggUniques = Math.max(Math.round(data.uniquesSum * 0.65), data.maxUniques);
      return {
        date: label,
        views: data.views,
        uniques: Math.min(aggUniques, data.views),
      };
    });

    if (trafficRange === 90) return allBuckets.slice(-3);
    if (trafficRange === 180) return allBuckets.slice(-6);
    if (trafficRange === 365) return allBuckets.slice(-12);
    return allBuckets;
  })();

  // Aggregate Submissions Bar Chart Data (7D/30D = daily, 3M/6M/1Y = monthly, ALL = monthly <=24m else yearly)
  const rawSubsSource =
    dailySubmissionsHistory.length > 0
      ? dailySubmissionsHistory
      : dailySubmissions.map((d, i) => ({
          date: d.date,
          rawDate: Date.now() - (dailySubmissions.length - 1 - i) * 86400000,
          count: d.count,
        }));
  const subsIsYearly = shouldGroupByYear(rawSubsSource);

  const displayedSubmissionsStats = (() => {
    if (isDailyRange) {
      return rawSubsSource.slice(-trafficRange);
    }

    const bucketMap: Record<string, number> = {};
    const bucketOrder: string[] = [];
    rawSubsSource.forEach((item) => {
      const d = new Date(item.rawDate + 9 * 3600 * 1000);
      const label = subsIsYearly
        ? `${d.getUTCFullYear()}년`
        : `${d.getUTCFullYear()}.${d.getUTCMonth() + 1}월`;
      if (!(label in bucketMap)) {
        bucketMap[label] = 0;
        bucketOrder.push(label);
      }
      bucketMap[label] += item.count;
    });

    const allBuckets = bucketOrder.map((label) => ({ date: label, count: bucketMap[label] }));
    if (trafficRange === 90) return allBuckets.slice(-3);
    if (trafficRange === 180) return allBuckets.slice(-6);
    if (trafficRange === 365) return allBuckets.slice(-12);
    return allBuckets;
  })();

  // Aggregate Revenue Bar Chart Data (7D/30D = daily, 3M/6M/1Y = monthly, ALL = monthly <=24m else yearly)
  const revIsYearly = shouldGroupByYear(rawRevenueHistory);

  const displayedRevenueStats = (() => {
    if (isDailyRange) {
      return rawRevenueHistory.slice(-trafficRange);
    }

    const bucketMap: Record<string, { amount: number; count: number }> = {};
    const bucketOrder: string[] = [];
    rawRevenueHistory.forEach((item) => {
      const d = new Date(item.rawDate + 9 * 3600 * 1000);
      const label = revIsYearly
        ? `${d.getUTCFullYear()}년`
        : `${d.getUTCFullYear()}.${d.getUTCMonth() + 1}월`;
      if (!bucketMap[label]) {
        bucketMap[label] = { amount: 0, count: 0 };
        bucketOrder.push(label);
      }
      bucketMap[label].amount += item.amount;
      bucketMap[label].count += item.count;
    });

    const allBuckets = bucketOrder.map((label) => ({
      date: label,
      amount: Number(bucketMap[label].amount.toFixed(2)),
      count: bucketMap[label].count,
    }));
    if (trafficRange === 90) return allBuckets.slice(-3);
    if (trafficRange === 180) return allBuckets.slice(-6);
    if (trafficRange === 365) return allBuckets.slice(-12);
    return allBuckets;
  })();

  const activeIsYearly =
    chartMode === 'traffic'
      ? trafficIsYearly
      : chartMode === 'submissions'
        ? subsIsYearly
        : revIsYearly;
  const activeUnitLabel = isDailyRange ? '일별' : activeIsYearly ? '연별' : '월별';

  const maxTrafficViews = Math.max(...displayedTrafficStats.map((s) => s.views), 10);
  const maxDisplayedSub = Math.max(...displayedSubmissionsStats.map((d) => d.count), 1);
  const maxDisplayedRev = Math.max(...displayedRevenueStats.map((r) => r.amount), 10);
  const periodTrafficViews = displayedTrafficStats.reduce((s, d) => s + d.views, 0);
  const periodTrafficUniquesSum = displayedTrafficStats.reduce((s, d) => s + d.uniques, 0);
  const periodSubsTotal = displayedSubmissionsStats.reduce((s, d) => s + d.count, 0);
  const periodRevenueTotal = displayedRevenueStats.reduce((s, d) => s + d.amount, 0);
  const periodRevenueCount = displayedRevenueStats.reduce((s, d) => s + d.count, 0);

  const maxToolMetric = Math.max(
    ...topPerformingTools.map((t) => Math.max(t.websiteClicks, t.cardViews)),
    1
  );
  const maxRefCount = Math.max(...topReferrers.map((r) => r.count), 1);
  const topAgents = analytics?.topUserAgents || [];
  const maxAgentCount = Math.max(...topAgents.map((a) => a.count), 1);

  const rankBarShades = [
    '#ffffff',
    '#e4e4e7',
    '#d4d4d8',
    '#b4b4bd',
    '#9a9aa6',
    '#82828e',
    '#6e6e7a',
    '#5e5e69',
    '#52525b',
    '#46464f',
  ];

  const allTimeHumanUniques = humanVsBot.allTimeHumanUniques ?? humanVsBot.humanUniques30d;
  const allTimeHumanViews = humanVsBot.allTimeHumanViews ?? humanVsBot.humanViews30d;

  return (
    <section className="space-y-4 mb-6">
      {/* Top Console Command Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.12]">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-[16px] font-extrabold tracking-[0.12em] uppercase text-white">
            OVERVIEW
          </h2>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded-[2px]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            순수 사람 기준 (봇 제외 · 한국시간)
          </span>
          {resendHealth && (
            isResendError ? (
              <span
                title={resendHealth.message || 'Resend API 연결 오류'}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-rose-200 bg-rose-500/20 border border-rose-500/45 px-2.5 py-0.5 rounded-[2px]"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
                메일 API 오류
              </span>
            ) : (
              <span
                title="Resend 이메일 발송 API 정상 연결됨"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 rounded-[2px]"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                메일 API 정상
              </span>
            )
          )}
        </div>

        <button
          type="button"
          onClick={handleRunHealthScan}
          disabled={scanning}
          className="inline-flex items-center justify-center gap-1.5 bg-white text-black hover:bg-zinc-200 disabled:opacity-50 px-4 py-2 rounded-[3px] text-[12.5px] font-bold transition-all active:scale-[0.98] cursor-pointer shrink-0 shadow-sm"
        >
          {scanning ? (
            <>
              <svg className="animate-spin h-4 w-4 text-black" fill="none" viewBox="0 0 24 24">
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

      {isResendError && (
        <div
          role="alert"
          className="bg-rose-950/70 border border-rose-500/50 rounded-[3px] px-4 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3 min-w-0">
            <span className="material-symbols-outlined text-rose-400 text-[22px] shrink-0 mt-0.5">
              error
            </span>
            <div className="min-w-0">
              <div className="text-[13.5px] font-bold text-rose-100">
                Resend 메일 API 연결 오류 — 신규 툴 알림·승인 메일이 발송되지 않을 수 있습니다.
              </div>
              <p className="text-[12.5px] text-rose-200/90 mt-1 break-words">
                원인: <span className="font-semibold text-white">{resendHealth?.message || '알 수 없는 오류'}</span>
                <span className="text-rose-300/80 ml-2">
                  (Resend에서 새 API 키 발급 후 Vercel 환경변수 <code className="px-1 py-0.5 rounded bg-black/40 text-rose-100">RESEND_API_KEY</code>를 갱신하고 재배포하세요)
                </span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href="https://resend.com/api-keys"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 bg-rose-500 hover:bg-rose-400 text-white text-[12px] font-bold px-3 py-1.5 rounded-[3px] transition-colors"
            >
              Resend API 키 확인
              <span className="material-symbols-outlined text-[14px]">open_in_new</span>
            </a>
            <a
              href="https://vercel.com/dashboard"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 bg-white/10 hover:bg-white/20 text-rose-100 border border-rose-400/35 text-[12px] font-semibold px-3 py-1.5 rounded-[3px] transition-colors"
            >
              Vercel 설정
              <span className="material-symbols-outlined text-[14px]">open_in_new</span>
            </a>
          </div>
        </div>
      )}

      {scanError && (
        <div className="bg-rose-500/15 border border-rose-500/35 text-rose-200 text-[13px] font-medium px-3.5 py-2.5 rounded-[3px]">
          {scanError}
        </div>
      )}

      {/* 6-Cell Clean KPI Grid (1 Main Metric + Cumulative Badge + 1 Clean Line) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[1px] bg-white/[0.12] border border-white/[0.12] rounded-[3px] overflow-hidden">
        {/* Card 1: Early Bird Countdown */}
        <div className="bg-[#0e0e11] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-zinc-200">
              얼리버드 유료화
            </span>
            <span className="text-[11px] font-bold text-[#ff7a45] bg-[#e85d2a]/15 border border-[#e85d2a]/35 px-2 py-0.5 rounded-[2px] tabular-nums">
              {progressPct}%
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold text-[#ff6f3c] tabular-nums tracking-tight">
                  {revenueStats.totalApproved}
                </span>
                <span className="text-sm font-semibold text-zinc-400 tabular-nums">
                  / {revenueStats.earlyBirdLimit}개
                </span>
              </div>
              <p className="text-[12.5px] font-medium text-emerald-400 mt-1.5">
                {revenueStats.earlyBirdRemaining > 0
                  ? `$9.99 유료화까지 ${revenueStats.earlyBirdRemaining}자리 남음`
                  : '100개 돌파 · Standard $9.99 활성'}
              </p>
            </div>
            <MiniSparkline values={cumulativeEarlyBirdSpark} id="earlybird" />
          </div>
        </div>

        {/* Card 2: Total Cumulative Revenue + This Month + MRR Badge */}
        <div className="bg-[#0e0e11] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-zinc-200">
              누적 매출
            </span>
            <span className="text-[11px] font-semibold text-zinc-200 bg-white/[0.06] border border-white/[0.12] px-2 py-0.5 rounded-[2px] tabular-nums">
              월 구독(MRR) ${revenueStats.mrr.toFixed(0)}
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-extrabold text-white tabular-nums tracking-tight">
                  ${totalRevenueVal.toFixed(2)}
                </span>
              </div>
              <p className="text-[12.5px] text-zinc-300 mt-1.5 tabular-nums">
                이번 달 <strong className="text-emerald-400">+${thisMonthRevenueVal.toFixed(2)}</strong>
                <span className="text-zinc-500 mx-1.5">·</span>
                구독 {revenueStats.activeFeaturedSubs + revenueStats.activePremiumSubs}건 · 단건 {revenueStats.paidStandardCount}건
              </p>
            </div>
            <MiniSparkline values={revenueSpark} id="mrr" />
          </div>
        </div>

        {/* Card 3: Total Cumulative Pure Human Visitors + Today */}
        <div className="bg-[#0e0e11] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-zinc-200">
              누적 방문자
            </span>
            <span className="text-[11px] font-medium text-zinc-300 bg-white/[0.06] border border-white/[0.12] px-2 py-0.5 rounded-[2px]">
              봇 제외
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold text-white tabular-nums tracking-tight">
                  {allTimeHumanUniques.toLocaleString()}
                </span>
                <span className="text-sm font-medium text-zinc-300">명</span>
              </div>
              <p className="text-[12.5px] text-zinc-300 mt-1.5 tabular-nums">
                오늘 <strong className="text-emerald-400">+{humanVsBot.todayHumanUniques.toLocaleString()}명</strong>
              </p>
            </div>
            <MiniSparkline
              values={dailyHumanUniques14d.length >= 2 ? dailyHumanUniques14d : dailyHumanViews14d}
              id="humans-uniques"
            />
          </div>
        </div>

        {/* Card 4: Total Cumulative Pure Human Pageviews + Today */}
        <div className="bg-[#0e0e11] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-zinc-200">
              누적 조회수
            </span>
            <span className="text-[11px] font-medium text-zinc-300 bg-white/[0.06] border border-white/[0.12] px-2 py-0.5 rounded-[2px] tabular-nums">
              툴 상세 {totalCardViews.toLocaleString()}회
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold text-white tabular-nums tracking-tight">
                  {allTimeHumanViews.toLocaleString()}
                </span>
                <span className="text-sm font-medium text-zinc-300">회</span>
              </div>
              <p className="text-[12.5px] text-zinc-300 mt-1.5 tabular-nums">
                오늘 <strong className="text-emerald-400">+{humanVsBot.todayHumanViews.toLocaleString()}회</strong>
              </p>
            </div>
            <MiniSparkline values={dailyHumanViews14d} id="humans-views" />
          </div>
        </div>

        {/* Card 5: Total Cumulative Outbound Clicks & CTR + Today / 7D */}
        <div className="bg-[#0e0e11] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-zinc-200">
              누적 외부 클릭
            </span>
            <span className="text-[11.5px] font-semibold text-[#ff8b5e] bg-[#e85d2a]/15 border border-[#e85d2a]/30 px-2 py-0.5 rounded-[2px] tabular-nums">
              클릭률 {outboundCtr}%
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold text-white tabular-nums tracking-tight">
                  {totalWebsiteClicks.toLocaleString()}
                </span>
                <span className="text-sm font-medium text-zinc-300">회</span>
              </div>
              <p className="text-[12.5px] text-zinc-300 mt-1.5 tabular-nums">
                오늘 <strong className="text-emerald-400">+{todayWebsiteClicks.toLocaleString()}회</strong>
                <span className="text-zinc-500 mx-1.5">·</span>
                최근 7일 {last7dWebsiteClicks.toLocaleString()}회
              </p>
            </div>
            <MiniSparkline values={dailyWebsiteClicks14d} id="outbound-clicks" />
          </div>
        </div>

        {/* Card 6: Site Health, Badges & Bounces */}
        <div className="bg-[#0e0e11] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-zinc-200">
              사이트 점검 · 메일 반송
            </span>
            <button
              type="button"
              onClick={() => setActiveRankTab('health')}
              className="text-[12px] font-semibold text-zinc-200 hover:text-[#ff7a45] underline underline-offset-2 cursor-pointer"
            >
              상세보기
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-[#16161b] border border-white/[0.1] rounded-[2px] py-2 text-center">
              <span
                className={`block text-lg font-extrabold tabular-nums ${
                  downSites.length > 0 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {healthList.length > 0 ? downSites.length : '—'}
              </span>
              <span className="text-[11px] font-medium text-zinc-300">접속불가</span>
            </div>
            <div className="bg-[#16161b] border border-white/[0.1] rounded-[2px] py-2 text-center">
              <span className="block text-lg font-extrabold tabular-nums text-amber-400">
                {healthList.length > 0 ? badgeSites.length : '—'}
              </span>
              <span className="text-[11px] font-medium text-zinc-300">배지</span>
            </div>
            <div className="bg-[#16161b] border border-white/[0.1] rounded-[2px] py-2 text-center">
              <span
                className={`block text-lg font-extrabold tabular-nums ${
                  isResendError
                    ? 'text-rose-400'
                    : bouncedEntries.length > 0
                      ? 'text-[#ff6f3c]'
                      : 'text-zinc-300'
                }`}
              >
                {isResendError ? '오류' : bouncedEntries.length}
              </span>
              <span className="text-[11px] font-medium text-zinc-300">메일반송</span>
            </div>
          </div>
          <p className="text-[11.5px] text-zinc-400 truncate">
            {lastCheckedAt
              ? `최근 점검: 정상 ${okSites.length} · 방화벽 ${protectedSites.length}`
              : '우측 상단 버튼으로 전체 사이트 즉시 점검'}
          </p>
        </div>
      </div>

      {/* Middle 2-Column Visualization Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Monochrome Bar Chart (100% synced to Pure Human by default) */}
        <div className="lg:col-span-8 bg-[#0e0e11] border border-white/[0.12] rounded-[3px] p-5 flex flex-col justify-between min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="text-[13.5px] font-bold uppercase tracking-[0.06em] text-white">
                  {chartMode === 'traffic'
                    ? `${activeUnitLabel} 트래픽 추이`
                    : chartMode === 'submissions'
                      ? `${activeUnitLabel} 신규 툴 등록`
                      : `${activeUnitLabel} 매출 추이`}
                </h3>
                <div className="inline-flex border border-white/[0.14] rounded-[2px] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setChartMode('traffic')}
                    className={`px-2.5 py-1 text-[11.5px] font-semibold cursor-pointer transition-colors ${
                      chartMode === 'traffic'
                        ? 'bg-white text-black font-bold'
                        : 'bg-transparent text-zinc-300 hover:text-white'
                    }`}
                  >
                    트래픽
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMode('submissions')}
                    className={`px-2.5 py-1 text-[11.5px] font-semibold cursor-pointer transition-colors ${
                      chartMode === 'submissions'
                        ? 'bg-white text-black font-bold'
                        : 'bg-transparent text-zinc-300 hover:text-white'
                    }`}
                  >
                    신규등록
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMode('revenue')}
                    className={`px-2.5 py-1 text-[11.5px] font-semibold cursor-pointer transition-colors ${
                      chartMode === 'revenue'
                        ? 'bg-white text-black font-bold'
                        : 'bg-transparent text-zinc-300 hover:text-white'
                    }`}
                  >
                    매출
                  </button>
                </div>

                {chartMode === 'traffic' && (
                  <button
                    type="button"
                    onClick={() => setIncludeBots((prev) => !prev)}
                    className={`px-2 py-1 text-[11px] font-semibold rounded-[2px] border transition-colors cursor-pointer ${
                      includeBots
                        ? 'bg-sky-500/20 text-sky-200 border-sky-500/40'
                        : 'bg-white/[0.04] text-zinc-400 border-white/[0.12] hover:text-zinc-200'
                    }`}
                    title="기본값은 위 카드와 동일한 순수 사람 기준입니다. 클릭하면 봇 포함 전체 기록을 볼 수 있습니다."
                  >
                    {includeBots ? '봇 포함 중' : '봇 제외 (기본)'}
                  </button>
                )}
              </div>
              <p className="text-[12.5px] text-zinc-300 mt-1 tabular-nums">
                {chartMode === 'traffic'
                  ? `기간 합계 조회수 ${periodTrafficViews.toLocaleString()}회 · ${activeUnitLabel} 방문자 합 ${periodTrafficUniquesSum.toLocaleString()}명`
                  : chartMode === 'submissions'
                    ? `기간 합계 ${periodSubsTotal.toLocaleString()}개 신규 등록`
                    : `기간 합계 $${periodRevenueTotal.toFixed(2)} (${periodRevenueCount}건 결제)`}
              </p>
            </div>

            <div className="inline-flex items-center border border-white/[0.14] bg-[#070709] p-0.5 rounded-[2px] shrink-0 overflow-x-auto">
              {([
                { label: '7D', val: 7 },
                { label: '30D', val: 30 },
                { label: '3M', val: 90 },
                { label: '6M', val: 180 },
                { label: '1Y', val: 365 },
                { label: 'ALL', val: 'all' },
              ] as const).map(({ label, val }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setTrafficRange(val)}
                  className={`px-2.5 py-1 font-mono text-[11px] font-bold tracking-wider rounded-[2px] transition-colors cursor-pointer ${
                    trafficRange === val
                      ? 'bg-white text-black'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Chart Canvas with Dashed Horizontal Gridlines */}
          {chartMode === 'traffic' ? (
            <div className="relative h-52 pt-6 pb-1 flex items-end gap-1 border-b border-white/[0.14]">
              <div className="pointer-events-none absolute inset-x-0 top-6 bottom-6 flex flex-col justify-between">
                <div className="border-t border-dashed border-white/[0.1]" />
                <div className="border-t border-dashed border-white/[0.1]" />
                <div className="border-t border-dashed border-white/[0.1]" />
              </div>

              {displayedTrafficStats.map((stat, idx) => {
                const viewHeight = stat.views > 0 ? Math.max((stat.views / maxTrafficViews) * 100, 6) : 0;
                const uniquePct = stat.views > 0 ? Math.round((stat.uniques / stat.views) * 100) : 0;

                return (
                  <div key={idx} className="relative z-10 flex-1 min-w-0 flex flex-col items-center h-full justify-end group">
                    <div className="absolute bottom-full mb-1.5 bg-[#18181d] border border-white/20 text-white text-[11.5px] font-medium rounded-[3px] px-2.5 py-1.5 shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-30 tabular-nums">
                      <div className="text-[#ff7a45] font-bold">{stat.date}</div>
                      <div>조회수 {stat.views}회 · 방문자 {stat.uniques}명</div>
                    </div>

                    <div className="w-full flex justify-center items-end flex-1 px-[1px]">
                      {stat.views > 0 ? (
                        <div
                          className="w-full max-w-[44px] bg-zinc-100 group-hover:bg-white transition-all relative overflow-hidden"
                          style={{ height: `${viewHeight}%` }}
                        >
                          <div
                            className="absolute bottom-0 inset-x-0 bg-[#f06a35]"
                            style={{ height: `${uniquePct}%` }}
                          />
                        </div>
                      ) : (
                        <div className="w-full max-w-[44px] h-[2px] bg-white/[0.1]" />
                      )}
                    </div>

                    <span
                      className={`font-mono text-[10.5px] text-zinc-400 mt-1.5 h-4 leading-none ${
                        trafficRange === 30 ? 'whitespace-nowrap' : 'truncate max-w-full'
                      }`}
                    >
                      {trafficRange === 30
                        ? idx % 5 === 0
                          ? stat.date.replace('월 ', '/').replace('일', '')
                          : '\u00a0'
                        : stat.date.replace('월 ', '/').replace('일', '')}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : chartMode === 'submissions' ? (
            <div className="relative h-52 pt-6 pb-1 flex items-end gap-1 border-b border-white/[0.14]">
              <div className="pointer-events-none absolute inset-x-0 top-6 bottom-6 flex flex-col justify-between">
                <div className="border-t border-dashed border-white/[0.1]" />
                <div className="border-t border-dashed border-white/[0.1]" />
                <div className="border-t border-dashed border-white/[0.1]" />
              </div>

              {displayedSubmissionsStats.map((d, idx) => {
                const heightPct = d.count > 0 ? Math.max(10, Math.round((d.count / maxDisplayedSub) * 100)) : 2;
                const shortLabel = d.date.replace('월 ', '/').replace('일', '');
                return (
                  <div key={idx} className="relative z-10 flex-1 min-w-0 flex flex-col items-center h-full justify-end group">
                    <div className="absolute bottom-full mb-1.5 bg-[#18181d] border border-white/20 text-white text-[11.5px] font-medium rounded-[3px] px-2.5 py-1.5 shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-30 tabular-nums">
                      <div className="text-[#ff7a45] font-bold">{d.date}</div>
                      <div>신규 등록 {d.count}개</div>
                    </div>

                    <span className="text-[10px] font-bold text-zinc-200 tabular-nums mb-1 h-4 leading-none whitespace-nowrap">
                      {d.count > 0 ? d.count : ''}
                    </span>
                    <div className="w-full flex justify-center items-end flex-1 px-[1px]">
                      <div
                        className={`w-full max-w-[44px] transition-all ${
                          d.count > 0 ? 'bg-zinc-100 group-hover:bg-[#f06a35]' : 'bg-white/[0.1]'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span
                      className={`font-mono text-[10.5px] text-zinc-400 mt-1.5 h-4 leading-none ${
                        trafficRange === 30 ? 'whitespace-nowrap' : 'truncate max-w-full'
                      }`}
                    >
                      {trafficRange === 30 ? (idx % 5 === 0 ? shortLabel : '\u00a0') : shortLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="relative h-52 pt-6 pb-1 flex items-end gap-1 border-b border-white/[0.14]">
              <div className="pointer-events-none absolute inset-x-0 top-6 bottom-6 flex flex-col justify-between">
                <div className="border-t border-dashed border-white/[0.1]" />
                <div className="border-t border-dashed border-white/[0.1]" />
                <div className="border-t border-dashed border-white/[0.1]" />
              </div>

              {displayedRevenueStats.map((m, idx) => {
                const heightPct = m.amount > 0 ? Math.max(10, Math.round((m.amount / maxDisplayedRev) * 100)) : 2;
                const shortLabel = m.date.replace('월 ', '/').replace('일', '');
                return (
                  <div key={idx} className="relative z-10 flex-1 min-w-0 flex flex-col items-center h-full justify-end group">
                    <div className="absolute bottom-full mb-1.5 bg-[#18181d] border border-white/20 text-white text-[11.5px] font-medium rounded-[3px] px-2.5 py-1.5 shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-30 tabular-nums">
                      <div className="text-[#ff7a45] font-bold">{m.date}</div>
                      <div>매출 ${m.amount.toFixed(2)} · {m.count}건</div>
                    </div>

                    <span className="text-[10px] font-bold text-emerald-400 tabular-nums mb-1 h-4 leading-none whitespace-nowrap">
                      {m.amount > 0 ? `$${m.amount.toFixed(0)}` : ''}
                    </span>
                    <div className="w-full flex justify-center items-end flex-1 px-[1px]">
                      <div
                        className={`w-full max-w-[44px] transition-all ${
                          m.amount > 0 ? 'bg-emerald-400 group-hover:bg-emerald-300' : 'bg-white/[0.1]'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span
                      className={`font-mono text-[10.5px] text-zinc-400 mt-1.5 h-4 leading-none ${
                        trafficRange === 30 ? 'whitespace-nowrap' : 'truncate max-w-full'
                      }`}
                    >
                      {trafficRange === 30 ? (idx % 5 === 0 ? shortLabel : '\u00a0') : shortLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {chartMode === 'traffic' && (
            <div className="flex items-center justify-end gap-5 mt-3 text-[12px] font-medium text-zinc-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-zinc-100 inline-block" />
                조회수 (회)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[#f06a35] inline-block" />
                방문자 (명)
              </span>
            </div>
          )}
        </div>

        {/* Right: Category Distribution Donut Ring Chart */}
        <div className="lg:col-span-4 bg-[#0e0e11] border border-white/[0.12] rounded-[3px] p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-[13.5px] font-bold uppercase tracking-[0.06em] text-white">
              카테고리 분포
            </h3>
            <p className="text-[12.5px] text-zinc-300 mt-1">
              승인된 툴 총 {revenueStats.totalApproved}개
            </p>
          </div>
          <CategoryDonut
            categories={categoryBreakdown}
            total={revenueStats.totalApproved}
          />
          <div className="pt-3 mt-3 border-t border-white/[0.1] flex items-center justify-between text-[12px] font-medium text-zinc-300 tabular-nums">
            <span>Featured 슬롯: <strong className="text-white">{revenueStats.featuredTotalSlots}</strong></span>
            <span>Premium: <strong className="text-white">{revenueStats.premiumTotalSlots}</strong></span>
          </div>
        </div>
      </div>

      {/* Bottom Panel: Ranking Horizontal Bars & Health Inspector */}
      <div className="bg-[#0e0e11] border border-white/[0.12] rounded-[3px] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-white/[0.1]">
          <div>
            <h3 className="text-[14px] font-bold text-white">
              {activeRankTab === 'tools' && '인기 툴 TOP 10 (조회수 · 외부 클릭)'}
              {activeRankTab === 'referrers' && '유입 경로 순위 (최근 30일 순수 사람)'}
              {activeRankTab === 'seo' && '검색 봇 수집 & SEO 색인 신호 (최근 30일)'}
              {activeRankTab === 'agents' && '방문자 기기 / 브라우저'}
              {activeRankTab === 'health' && '사이트 점검 · 배지 · 메일 반송'}
            </h3>
            <p className="text-[12.5px] text-zinc-300 mt-1">
              {activeRankTab === 'tools' && '업셀링 타깃 후보 · 상세 조회 대비 툴 공식 홈페이지 외부 클릭 비율'}
              {activeRankTab === 'referrers' && '최근 30일 순수 사람 기준 외부 유입 도메인 순위'}
              {activeRankTab === 'seo' && '구글·검색엔진 봇의 신규 SEO 페이지(/best · /tools) 수집 현황 및 검색 유입'}
              {activeRankTab === 'agents' && '최근 30일 접속 브라우저 및 크롤러 분포'}
              {activeRankTab === 'health' && '죽은 링크 감지, 공식 배지 설치 툴, Resend 반송 이메일'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {([
              { id: 'tools', label: '인기 툴 TOP 10' },
              { id: 'referrers', label: '유입 경로' },
              {
                id: 'seo',
                label: 'SEO 수집',
                seoBadge: seoCrawlStats?.newSeoPageBotViews30d || 0,
              },
              { id: 'agents', label: '기기/브라우저' },
              {
                id: 'health',
                label: '점검 · 배지 · 반송',
                badge: downSites.length + bouncedEntries.length,
              },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveRankTab(t.id)}
                className={`px-3 py-1.5 rounded-[2px] text-[12px] font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 border ${
                  activeRankTab === t.id
                    ? 'bg-white text-black border-white'
                    : 'bg-[#16161b] text-zinc-200 border-white/[0.12] hover:text-white hover:border-white/30'
                }`}
              >
                <span>{t.label}</span>
                {'seoBadge' in t && t.seoBadge > 0 && (
                  <span
                    className={`text-[10.5px] px-1.5 py-0.2 rounded-[2px] font-bold tabular-nums ${
                      activeRankTab === t.id
                        ? 'bg-emerald-600 text-white'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    }`}
                  >
                    {t.seoBadge}
                  </span>
                )}
                {'badge' in t && t.badge > 0 && (
                  <span
                    className={`text-[10.5px] px-1.5 py-0.2 rounded-[2px] font-bold tabular-nums ${
                      activeRankTab === t.id
                        ? 'bg-[#e85d2a] text-white'
                        : 'bg-rose-500/25 text-rose-200 border border-rose-500/40'
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Sub-tab 1: Tool Ranking Horizontal Bars */}
        {activeRankTab === 'tools' && (
          topPerformingTools.length === 0 ? (
            <p className="text-[13px] text-zinc-400 py-6 text-center">
              아직 집계된 툴 클릭 데이터가 없습니다.
            </p>
          ) : (
            <div className="space-y-3">
              {topPerformingTools.map((tool, idx) => {
                const metricVal = Math.max(tool.websiteClicks, tool.cardViews);
                const widthPct = Math.max(6, Math.round((metricVal / maxToolMetric) * 100));
                const barColor = rankBarShades[idx % rankBarShades.length];

                return (
                  <div
                    key={tool.id}
                    className="grid grid-cols-12 items-center gap-3 group"
                  >
                    <div className="col-span-5 sm:col-span-3 flex items-center gap-2.5 min-w-0">
                      <span className="font-mono text-[11.5px] font-semibold text-zinc-400 w-5 shrink-0 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <a
                        href={`/items/${tool.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[13px] font-semibold text-zinc-100 hover:text-[#ff7a45] truncate transition-colors"
                        title={tool.title}
                      >
                        {tool.title}
                      </a>
                    </div>

                    <div className="col-span-4 sm:col-span-6 h-3.5 bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full transition-all duration-500 group-hover:brightness-110"
                        style={{ width: `${widthPct}%`, backgroundColor: barColor }}
                      />
                    </div>

                    <div className="col-span-3 text-right text-[12.5px] tabular-nums whitespace-nowrap font-semibold">
                      <span className="text-zinc-300">{tool.cardViews}</span>
                      <span className="text-zinc-500 mx-1">/</span>
                      <span className="text-emerald-400">{tool.websiteClicks}</span>
                      <span className="hidden sm:inline text-[#ff7a45] ml-2">
                        {tool.ctr.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                );
              })}
              <p className="text-[11.5px] text-zinc-400 pt-2 text-right">
                * 표기 순서: 상세 조회 / 외부 클릭 · 클릭률(CTR)
              </p>
            </div>
          )
        )}

        {/* Sub-tab 2: Top Referrers Horizontal Bars */}
        {activeRankTab === 'referrers' && (
          topReferrers.length === 0 ? (
            <p className="text-[13px] text-zinc-400 py-6 text-center">
              아직 수집된 유입 경로 데이터가 없습니다.
            </p>
          ) : (
            <div className="space-y-3">
              {topReferrers.map((ref, idx) => {
                const widthPct = Math.max(5, Math.round((ref.count / maxRefCount) * 100));
                const barColor = ref.isExternal ? '#f06a35' : rankBarShades[Math.min(idx + 2, 9)];
                return (
                  <div key={idx} className="grid grid-cols-12 items-center gap-3">
                    <div className="col-span-5 sm:col-span-4 flex items-center gap-2 min-w-0">
                      <span
                        className={`text-[10.5px] font-bold px-1.5 py-0.5 rounded-[2px] border shrink-0 ${
                          ref.isExternal
                            ? 'bg-[#e85d2a]/20 text-[#ff8b5e] border-[#e85d2a]/40'
                            : 'bg-white/[0.08] text-zinc-300 border-white/[0.14]'
                        }`}
                      >
                        {ref.isExternal ? '외부' : '직접'}
                      </span>
                      <span className="text-[13px] font-medium text-zinc-100 truncate" title={ref.source}>
                        {ref.source}
                      </span>
                    </div>
                    <div className="col-span-5 sm:col-span-6 h-3.5 bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full transition-all duration-500"
                        style={{ width: `${widthPct}%`, backgroundColor: barColor }}
                      />
                    </div>
                    <div className="col-span-2 text-right text-[12.5px] font-bold text-zinc-100 tabular-nums">
                      {ref.count.toLocaleString()}회
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}

        {/* Sub-tab 2b: SEO Crawl & Indexing Signals */}
        {activeRankTab === 'seo' && (
          <div className="space-y-4">
            {/* 3 Summary Metric Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="bg-[#151519] border border-white/[0.12] rounded-[3px] p-4">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[12px] font-semibold text-zinc-300">검색·AI 봇 수집 (30일)</span>
                  <span className="text-[11px] font-bold text-sky-300 bg-sky-500/15 border border-sky-500/30 px-2 py-0.5 rounded-[2px] tabular-nums">
                    구글 계열 {seoCrawlStats?.googleFamilyViews30d || 0}회
                  </span>
                </div>
                <div className="text-2xl font-extrabold text-white tabular-nums">
                  {(seoCrawlStats?.botViews30d || 0).toLocaleString()}
                  <span className="text-sm font-medium text-zinc-400 ml-1">회</span>
                </div>
                <p className="text-[12px] text-zinc-300 mt-1 tabular-nums">
                  최근 7일 <strong className="text-white">{seoCrawlStats?.botViews7d || 0}회</strong>
                  <span className="text-zinc-500 mx-1.5">·</span>
                  오늘 <strong className="text-emerald-400">+{seoCrawlStats?.todayBotViews || 0}회</strong>
                </p>
              </div>

              <div className="bg-[#151519] border border-white/[0.12] rounded-[3px] p-4">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[12px] font-semibold text-zinc-300">신규 SEO 페이지 (/best·/tools)</span>
                  <span className="text-[11px] font-bold text-[#ff8b5e] bg-[#e85d2a]/15 border border-[#e85d2a]/35 px-2 py-0.5 rounded-[2px] tabular-nums">
                    {seoCrawlStats?.newSeoPagesCrawled || 0} / {seoCrawlStats?.newSeoPagesTotal || 12}개 수집
                  </span>
                </div>
                <div className="text-2xl font-extrabold text-white tabular-nums">
                  {(seoCrawlStats?.newSeoPageBotViews30d || 0).toLocaleString()}
                  <span className="text-sm font-medium text-zinc-400 ml-1">회</span>
                </div>
                <p className="text-[12px] mt-1">
                  {(seoCrawlStats?.newSeoPageBotViews30d || 0) > 0 ? (
                    <span className="text-emerald-300 font-medium">
                      신규 비교 가이드·계산기가 정상 수집 중입니다.
                    </span>
                  ) : (
                    <span className="text-zinc-400">
                      아직 검색 봇의 신규 페이지 수집 대기 중입니다.
                    </span>
                  )}
                </p>
              </div>

              <div className="bg-[#151519] border border-white/[0.12] rounded-[3px] p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[12px] font-semibold text-zinc-300">검색엔진 사람 유입 (30일)</span>
                    <a
                      href="https://search.google.com/search-console"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-[11px] font-bold text-zinc-200 hover:text-white underline underline-offset-2"
                    >
                      Search Console
                      <span className="material-symbols-outlined text-[12px]">open_in_new</span>
                    </a>
                  </div>
                  <div className="text-2xl font-extrabold text-white tabular-nums">
                    {(seoCrawlStats?.searchEngineHumanVisits30d || 0).toLocaleString()}
                    <span className="text-sm font-medium text-zinc-400 ml-1">회</span>
                  </div>
                </div>
                <p className="text-[11.5px] text-zinc-400 mt-1">
                  구글·빙·AI 검색 링크를 타고 실제 사람이 들어온 횟수
                </p>
              </div>
            </div>

            {/* 2-Column Detail: Recent Crawl Log & Bot Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 bg-[#151519] border border-white/[0.12] rounded-[3px] p-4">
                <h4 className="text-[13px] font-bold text-white mb-3 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-[#ff8b5e]">travel_explore</span>
                  최근 검색 봇 수집 기록 (최신 15건 · 한국시간)
                </h4>
                {!seoCrawlStats || seoCrawlStats.recentBotCrawls.length === 0 ? (
                  <p className="text-[12.5px] text-zinc-400 py-4">최근 30일간 감지된 봇 수집 기록이 없습니다.</p>
                ) : (
                  <ul className="space-y-1.5 max-h-[250px] overflow-y-auto text-[12px]">
                    {seoCrawlStats.recentBotCrawls.map((row, idx) => (
                      <li
                        key={idx}
                        className="px-2.5 py-1.5 rounded-[2px] bg-white/[0.04] border border-white/[0.08] flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[11px] text-zinc-400 shrink-0 tabular-nums">
                            {row.timeKst}
                          </span>
                          <span
                            className={`text-[10.5px] font-bold px-1.5 py-0.5 rounded-[2px] shrink-0 ${
                              /google/i.test(row.bot)
                                ? 'bg-sky-500/20 text-sky-200 border border-sky-500/35'
                                : 'bg-white/[0.08] text-zinc-200 border border-white/[0.12]'
                            }`}
                          >
                            {row.bot}
                          </span>
                          {row.isNewSeo && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-[2px] bg-[#e85d2a]/25 text-[#ff9c73] border border-[#e85d2a]/40 shrink-0">
                              신규 SEO
                            </span>
                          )}
                          <span className="text-zinc-200 truncate" title={row.path}>
                            {row.path}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="lg:col-span-5 bg-[#151519] border border-white/[0.12] rounded-[3px] p-4 flex flex-col justify-between">
                <div>
                  <h4 className="text-[13px] font-bold text-white mb-3 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px] text-sky-400">smart_toy</span>
                    검색엔진·봇별 수집 횟수 (30일)
                  </h4>
                  {!seoCrawlStats || seoCrawlStats.botBreakdown.length === 0 ? (
                    <p className="text-[12.5px] text-zinc-400 py-4">수집 데이터가 없습니다.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {seoCrawlStats.botBreakdown.map((b, idx) => {
                        const maxBot = Math.max(seoCrawlStats.botBreakdown[0]?.count || 1, 1);
                        const w = Math.max(6, Math.round((b.count / maxBot) * 100));
                        return (
                          <div key={b.bot} className="grid grid-cols-12 items-center gap-2 text-[12px]">
                            <span className="col-span-5 text-zinc-200 font-medium truncate" title={b.bot}>
                              {b.bot}
                            </span>
                            <div className="col-span-5 h-3 bg-white/[0.06] overflow-hidden">
                              <div
                                className="h-full"
                                style={{
                                  width: `${w}%`,
                                  backgroundColor: /google/i.test(b.bot) ? '#38bdf8' : rankBarShades[Math.min(idx + 1, 9)],
                                }}
                              />
                            </div>
                            <span className="col-span-2 text-right font-bold text-zinc-100 tabular-nums">
                              {b.count}회
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <p className="text-[11.5px] text-zinc-400 mt-4 pt-3 border-t border-white/[0.08] leading-relaxed">
                  ※ JS 렌더링까지 실행한 검색 봇만 집계되며, 일반 HTML 수집은 이보다 훨씬 많습니다. 정확한 색인 수는 Google Search Console에서 확인하세요.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Sub-tab 3: User-Agents Horizontal Bars */}
        {activeRankTab === 'agents' && (
          topAgents.length === 0 ? (
            <p className="text-[13px] text-zinc-400 py-6 text-center">
              아직 수집된 User-Agent 데이터가 없습니다.
            </p>
          ) : (
            <div className="space-y-3">
              {topAgents.map((ua, idx) => {
                const widthPct = Math.max(5, Math.round((ua.count / maxAgentCount) * 100));
                const barColor = rankBarShades[idx % rankBarShades.length];
                return (
                  <div key={idx} className="grid grid-cols-12 items-center gap-3">
                    <div className="col-span-5 sm:col-span-4 text-[13px] font-medium text-zinc-100 truncate">
                      {ua.agent}
                    </div>
                    <div className="col-span-5 sm:col-span-6 h-3.5 bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full transition-all duration-500"
                        style={{ width: `${widthPct}%`, backgroundColor: barColor }}
                      />
                    </div>
                    <div className="col-span-2 text-right text-[12.5px] font-bold text-zinc-100 tabular-nums">
                      {ua.count.toLocaleString()}회
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}

        {/* Sub-tab 4: Site Health, Badges & Resend Bounces */}
        {activeRankTab === 'health' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Broken / Needs-Check Links */}
            <div className="border border-white/[0.12] rounded-[3px] p-4 bg-[#151519]">
              <h4 className="text-[13px] font-bold text-rose-300 mb-3 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]">link_off</span>
                접속 불가 · 확인 필요 ({downSites.length})
              </h4>
              {healthList.length === 0 ? (
                <p className="text-[12.5px] text-zinc-300 leading-relaxed py-2">
                  상단 <strong className="text-white">[전체 사이트 접속 &amp; 배지 점검]</strong> 버튼을 누르면 즉시 검사합니다.
                </p>
              ) : downSites.length === 0 ? (
                <p className="text-[12.5px] text-emerald-300 font-semibold py-2">
                  접속 불가(죽은 링크) 사이트가 없습니다.
                </p>
              ) : (
                <ul className="space-y-2.5 max-h-[260px] overflow-y-auto text-[12.5px]">
                  {downSites.map((s) => {
                    const isLikelyDead = s.severity === 'likely_dead';
                    return (
                      <li
                        key={s.id}
                        className={`p-2.5 rounded-[3px] border ${
                          isLikelyDead
                            ? 'bg-rose-500/15 border-rose-500/40'
                            : 'bg-amber-500/10 border-amber-500/35'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded-[2px] shrink-0 ${
                                isLikelyDead
                                  ? 'bg-rose-500/30 text-rose-100 border border-rose-400/40'
                                  : 'bg-amber-500/25 text-amber-100 border border-amber-400/40'
                              }`}
                            >
                              {isLikelyDead ? '폐쇄 의심' : '직접 확인'}
                            </span>
                            <span className="font-bold text-white truncate">{s.title}</span>
                          </div>
                          <a
                            href={s.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 text-[11px] font-bold text-zinc-100 bg-white/10 hover:bg-white/20 px-2 py-0.5 rounded-[2px] shrink-0 transition-colors"
                          >
                            직접 열기
                            <span className="material-symbols-outlined text-[12px]">open_in_new</span>
                          </a>
                        </div>
                        <div className="text-[11px] text-zinc-400 truncate mt-1">{s.url}</div>
                        <div className="text-[11.5px] text-zinc-200 mt-1.5 leading-snug">
                          {s.reasonKo || s.error}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              {protectedSites.length > 0 && (
                <p className="text-[11.5px] text-zinc-400 mt-3 leading-relaxed">
                  ※ 방화벽 차단(HTTP 403/429/520 등) <strong className="text-zinc-200">{protectedSites.length}개</strong>는 봇 차단일 뿐 정상 운영 중일 가능성이 높아 자동 제외했습니다.
                </p>
              )}
            </div>

            {/* Official Backlink Badges */}
            <div className="border border-white/[0.12] rounded-[3px] p-4 bg-[#151519]">
              <h4 className="text-[13px] font-bold text-amber-300 mb-3 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]">workspace_premium</span>
                공식 배지 / 역백링크 설치 툴 ({badgeSites.length})
              </h4>
              {healthList.length === 0 ? (
                <p className="text-[12.5px] text-zinc-300 leading-relaxed py-2">
                  점검 실행 시 ecomstacksdirectory.com 배지·역백링크를 자동 감지합니다.
                </p>
              ) : badgeSites.length === 0 ? (
                <p className="text-[12.5px] text-zinc-300 leading-relaxed py-2">
                  아직 홈페이지에 EcomStacks 공식 배지를 설치한 툴이 감지되지 않았습니다.
                </p>
              ) : (
                <ul className="space-y-2 max-h-[220px] overflow-y-auto text-[12.5px]">
                  {badgeSites.map((s) => (
                    <li
                      key={s.id}
                      className="p-2.5 rounded-[3px] bg-amber-500/15 border border-amber-500/35 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-amber-100 truncate">{s.title}</div>
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[12px] text-amber-200 hover:underline truncate block"
                        >
                          {s.url}
                        </a>
                      </div>
                      <span className="text-[11px] font-bold bg-amber-400 text-black px-2 py-0.5 rounded-[2px] shrink-0">
                        배지
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Resend Bounced Emails */}
            <div className="border border-white/[0.12] rounded-[3px] p-4 bg-[#151519]">
              <h4 className="text-[13px] font-bold text-[#ff8b5e] mb-3 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]">unsubscribe</span>
                Resend 반송 / 차단 이메일 ({isResendError ? '오류' : bouncedEntries.length})
              </h4>
              {isResendError ? (
                <p className="text-[12.5px] text-rose-300 font-semibold py-2 leading-relaxed">
                  Resend API 연결 실패로 반송 내역을 불러오지 못했습니다.
                  <span className="block text-[11.5px] text-rose-200/80 font-normal mt-1">
                    {resendHealth?.message}
                  </span>
                </p>
              ) : bouncedEntries.length === 0 ? (
                <p className="text-[12.5px] text-emerald-300 font-semibold py-2">
                  최근 100건 발송 중 반송·차단 이메일이 없습니다.
                </p>
              ) : (
                <ul className="space-y-2 max-h-[220px] overflow-y-auto text-[12.5px]">
                  {bouncedEntries.map(([email, event]) => (
                    <li
                      key={email}
                      className="p-2.5 rounded-[3px] bg-white/[0.05] border border-white/[0.12] flex items-center justify-between gap-2"
                    >
                      <span className="text-[12.5px] font-medium text-zinc-100 truncate" title={email}>
                        {email}
                      </span>
                      <span className="font-mono text-[10.5px] font-bold uppercase bg-rose-500/25 text-rose-200 border border-rose-500/40 px-2 py-0.5 rounded-[2px] shrink-0">
                        {event}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
