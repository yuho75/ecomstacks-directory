'use client';

import React, { useState } from 'react';
import { approveItem, rejectItem, updateItemAdmin, approveReview, rejectReview, deleteReview } from '@/app/actions';
import { getOptimizedCloudinaryUrl, formatDate } from '@/lib/utils';
import AdminEditModal from '@/components/AdminEditModal';
import AdminInsightsHub, { AdminInsightsData, HealthCheckResult } from '@/components/AdminInsightsHub';

interface Item {
  id: string;
  title: string;
  url: string;
  description: string;
  image_url: string;
  category: string;
  email: string;
  status: string;
  created_at: string;
  tier?: string;

  // Copywriting, reviews, rating, and documentation fields
  detailed_overview?: string;
  key_features?: string[];
  key_features_descriptions?: string[];
  rating?: number;
  rating_count?: number;
  customer_review?: string;
  customer_review_author?: string;
  customer_review_2?: string;
  customer_review_2_author?: string;
  integration_guide_1_label?: string;
  integration_guide_1_url?: string;
  integration_guide_2_label?: string;
  integration_guide_2_url?: string;
}

export interface Review {
  id: string;
  item_id: string;
  author: string;
  rating: number;
  content: string;
  status: string;
  created_at: string;
}

interface Subscriber {
  id: string;
  email: string;
  created_at: string;
  last_newsletter_month?: string | null;
}

interface AdminPanelProps {
  initialPending: Item[];
  initialApproved: Item[];
  initialRejected: Item[];
  initialPendingReviews?: Review[];
  initialLiveReviews?: Review[];
  secretKey?: string | null;
  analytics?: {
    totalViews: number;
    totalUniques: number;
    todayViews: number;
    todayUniques: number;
    dailyStats: { date: string; rawDate?: number; views: number; uniques: number }[];
    topPages: { path: string; count: number }[];
    topUserAgents?: { agent: string; count: number }[];
  } | null;
  subscribers?: Subscriber[];
  itemClickStats?: Record<string, { cardViews: number; websiteClicks: number }>;
  insights?: AdminInsightsData | null;
}

export default function AdminPanel({ 
  initialPending, 
  initialApproved, 
  initialRejected, 
  initialPendingReviews = [],
  initialLiveReviews = [],
  secretKey = null,
  analytics = null,
  insights = null,
  subscribers = [],
  itemClickStats = {}
}: AdminPanelProps) {
  const [pendingItems, setPendingItems] = useState<Item[]>(initialPending);
  const [approvedItems, setApprovedItems] = useState<Item[]>(initialApproved);
  const [rejectedItems, setRejectedItems] = useState<Item[]>(initialRejected);
  const [pendingReviewsState, setPendingReviewsState] = useState<Review[]>(initialPendingReviews);
  const [liveReviewsState, setLiveReviewsState] = useState<Review[]>(initialLiveReviews);
  const [activeTab, setActiveTab] = useState<'pending' | 'approved' | 'rejected' | 'subscribers' | 'pending_reviews' | 'live_reviews'>('pending');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [healthResults, setHealthResults] = useState<Record<string, HealthCheckResult>>({});

  // Search, Filter, Sort, View & Pagination States
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [tierFilter, setTierFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'created_at' | 'title' | 'category' | 'tier' | 'cardViews' | 'websiteClicks'>('created_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'table' | 'card'>('table');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(20);

  // Time range selector state for analytics chart (7d, 30d, 90d, 180d, 365d, all)
  const [timeRange, setTimeRange] = useState<7 | 30 | 90 | 180 | 365 | 'all'>(7);

  // Subscriber-specific filtering & pagination
  const filteredSubscribers = (subscribers || []).filter(sub => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return true;
    return sub.email.toLowerCase().includes(term);
  });

  const totalSubscribers = filteredSubscribers.length;
  const totalSubscribersPages = Math.ceil(totalSubscribers / itemsPerPage) || 1;
  const paginatedSubscribers = filteredSubscribers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleApprove = async (id: string) => {
    setProcessingId(id);
    setError(null);
    setSuccess(null);
    try {
      const result: any = await approveItem(id, secretKey);
      if (result?.aiEnriched) {
        setSuccess(
          result.reviewsInserted > 0
            ? `Approved! AI overview, In-Depth Review & ${result.reviewsInserted} reviews auto-generated!`
            : 'Approved! AI overview & In-Depth Review auto-generated!'
        );
      } else {
        setSuccess(activeTab === 'rejected' ? 'Item successfully restored and published!' : 'Item successfully approved and published!');
      }
      
      const itemToApprove = pendingItems.find(item => item.id === id) || rejectedItems.find(item => item.id === id);
      
      // Move to approved list with a slight delay for smooth visual transition
      setTimeout(() => {
        setPendingItems(prev => prev.filter(item => item.id !== id));
        setRejectedItems(prev => prev.filter(item => item.id !== id));
        if (itemToApprove) {
          const approvedCopy = { ...itemToApprove, status: 'approved' };
          setApprovedItems(prev => [approvedCopy, ...prev]);
        }
        setSuccess(null);
      }, 2500);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to approve item.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id: string) => {
    setProcessingId(id);
    setError(null);
    setSuccess(null);
    try {
      await rejectItem(id, secretKey);
      setSuccess(activeTab === 'approved' ? 'Item successfully unpublished.' : 'Item successfully rejected.');
      
      const itemToReject = pendingItems.find(item => item.id === id) || approvedItems.find(item => item.id === id);
      
      // Move to rejected list with a slight delay for smooth visual transition
      setTimeout(() => {
        setPendingItems(prev => prev.filter(item => item.id !== id));
        setApprovedItems(prev => prev.filter(item => item.id !== id));
        if (itemToReject) {
          const rejectedCopy = { ...itemToReject, status: 'rejected' };
          setRejectedItems(prev => [rejectedCopy, ...prev]);
        }
        setSuccess(null);
      }, 1000);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to reject/unpublish item.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleApproveReview = async (id: string) => {
    setProcessingId(id);
    setError(null);
    setSuccess(null);
    try {
      await approveReview(id, secretKey);
      setSuccess('Review successfully approved!');
      setTimeout(() => {
        setPendingReviewsState(prev => prev.filter(r => r.id !== id));
        setSuccess(null);
      }, 1000);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to approve review.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleRejectReview = async (id: string) => {
    setProcessingId(id);
    setError(null);
    setSuccess(null);
    try {
      await rejectReview(id, secretKey);
      setSuccess('Review successfully rejected!');
      setTimeout(() => {
        setPendingReviewsState(prev => prev.filter(r => r.id !== id));
        setSuccess(null);
      }, 1000);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to reject review.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleDeleteReview = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this live review? This action cannot be undone.')) return;
    
    setProcessingId(id);
    setError(null);
    setSuccess(null);
    try {
      await deleteReview(id, secretKey);
      setSuccess('Review successfully deleted!');
      setTimeout(() => {
        setLiveReviewsState(prev => prev.filter(r => r.id !== id));
        setSuccess(null);
      }, 1000);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to delete review.');
    } finally {
      setProcessingId(null);
    }
  };

  const activeItems = activeTab === 'pending' 
    ? pendingItems 
    : activeTab === 'approved' 
      ? approvedItems 
      : rejectedItems;

  // Map live review counts by item ID for table status indicator
  const reviewCountMap: Record<string, number> = {};
  liveReviewsState.forEach(r => {
    reviewCountMap[r.item_id] = (reviewCountMap[r.item_id] || 0) + 1;
  });

  const hasFullAiContent = (item: Item): boolean => {
    const raw = (item.detailed_overview || '').trim();
    if (!raw.startsWith('{')) return false;
    try {
      const parsed = JSON.parse(raw);
      return Boolean(
        parsed.overview &&
        parsed.target_audience &&
        Array.isArray(parsed.pros) && parsed.pros.length > 0 &&
        Array.isArray(parsed.deep_dive) && parsed.deep_dive.length > 0
      );
    } catch {
      return false;
    }
  };

  const getCategoryBadgeClass = (category: string) => {
    const cat = (category || '').toLowerCase();
    if (cat.includes('visual')) return 'bg-rose-50 text-rose-700 border-rose-200';
    if (cat.includes('automation')) return 'bg-sky-50 text-sky-700 border-sky-200';
    if (cat.includes('store')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (cat.includes('copywriting') || cat.includes('marketing')) return 'bg-amber-50 text-amber-800 border-amber-300';
    return 'bg-neutral-100 text-neutral-700 border-neutral-200';
  };

  const getCategoryShortLabel = (category: string) => {
    const cat = (category || '').toLowerCase();
    if (cat.includes('visual')) return 'Visual & Design';
    if (cat.includes('automation')) return 'Automation';
    if (cat.includes('store')) return 'Store Opt.';
    if (cat.includes('copywriting') || cat.includes('marketing')) return 'Marketing';
    return category || 'Other';
  };

  const handleSortToggle = (field: 'created_at' | 'title' | 'category' | 'tier' | 'cardViews' | 'websiteClicks') => {
    if (sortBy === field) {
      setSortDir(prev => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir(field === 'title' || field === 'category' ? 'asc' : 'desc');
    }
    setCurrentPage(1);
  };

  // Live breakdown counts for Category & Plan filters
  const categoryCounts: Record<string, number> = {};
  const tierCounts: Record<string, number> = { standard: 0, featured: 0, premium: 0 };
  activeItems.forEach(it => {
    const c = (it.category || '').trim();
    categoryCounts[c] = (categoryCounts[c] || 0) + 1;
    const t = (it.tier || 'standard').toLowerCase();
    tierCounts[t] = (tierCounts[t] || 0) + 1;
  });

  const isToolTab = activeTab === 'pending' || activeTab === 'approved' || activeTab === 'rejected';

  const filteredActiveItems = activeItems.filter(item => {
    // Category filter
    if (categoryFilter !== 'all') {
      if ((item.category || '').toLowerCase().trim() !== categoryFilter.toLowerCase().trim()) {
        return false;
      }
    }
    // Tier filter
    if (tierFilter !== 'all') {
      const normalizedTier = (item.tier || 'standard').toLowerCase();
      if (normalizedTier !== tierFilter) return false;
    }
    // Search term
    const term = searchTerm.toLowerCase().trim();
    if (!term) return true;
    return (
      item.title.toLowerCase().includes(term) ||
      item.url.toLowerCase().includes(term) ||
      item.email.toLowerCase().includes(term) ||
      item.category.toLowerCase().includes(term)
    );
  });

  const tierRank = (tier?: string) => {
    const t = (tier || 'standard').toLowerCase();
    if (t === 'premium') return 3;
    if (t === 'featured') return 2;
    return 1;
  };

  const sortedActiveItems = [...filteredActiveItems].sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1;
    if (sortBy === 'title') {
      return a.title.localeCompare(b.title) * dir;
    }
    if (sortBy === 'category') {
      const cmp = (a.category || '').localeCompare(b.category || '');
      return cmp !== 0 ? cmp * dir : a.title.localeCompare(b.title);
    }
    if (sortBy === 'tier') {
      const cmp = tierRank(a.tier) - tierRank(b.tier);
      return cmp !== 0 ? cmp * dir : new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
    if (sortBy === 'cardViews') {
      const aVal = itemClickStats[a.id]?.cardViews || 0;
      const bVal = itemClickStats[b.id]?.cardViews || 0;
      return (aVal - bVal) * dir;
    }
    if (sortBy === 'websiteClicks') {
      const aVal = itemClickStats[a.id]?.websiteClicks || 0;
      const bVal = itemClickStats[b.id]?.websiteClicks || 0;
      return (aVal - bVal) * dir;
    }
    return (new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) * dir;
  });

  const totalItems = sortedActiveItems.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const paginatedItems = sortedActiveItems.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalLiveReviews = liveReviewsState.length;
  const totalLiveReviewsPages = Math.ceil(totalLiveReviews / itemsPerPage) || 1;
  const paginatedLiveReviews = liveReviewsState.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-md">
      {/* Toast notifications */}
      {success && (
        <div className="fixed bottom-5 right-5 bg-green-500 text-white px-md py-sm rounded-lg shadow-xl font-label-md flex items-center gap-xs z-50 animate-bounce">
          <span className="material-symbols-outlined">check_circle</span>
          {success}
        </div>
      )}

      {error && (
        <div className="fixed bottom-5 right-5 bg-error text-white px-md py-sm rounded-lg shadow-xl font-label-md flex items-center gap-xs z-50 animate-shake">
          <span className="material-symbols-outlined">error</span>
          {error}
        </div>
      )}

      {/* Analytics Dashboard */}
      {analytics && (
        <div className="bg-gradient-to-br from-inverse-surface/5 to-primary/5 border border-outline-variant rounded-2xl p-md md:p-lg mb-lg shadow-sm">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-sm mb-md pb-sm border-b border-outline-variant/50">
            <div>
              <h2 className="text-xl font-extrabold text-on-surface flex items-center gap-xs" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                <span className="material-symbols-outlined text-primary text-[24px]">query_stats</span>
                실시간 방문 분석 (Real-Time Visitor Analytics)
              </h2>
              <p className="text-body-sm text-on-surface-variant mt-0.5">데이터베이스에 자동 집계되는 실시간 트래픽 대시보드입니다.</p>
            </div>
            <span className="bg-green-500/10 text-green-600 px-sm py-xs rounded-full font-label-sm text-[11px] uppercase tracking-wider font-semibold border border-green-500/20 flex items-center gap-1.5 animate-pulse">
              <span className="w-2 h-2 rounded-full bg-green-500"></span>
              Live Tracking Active
            </span>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-sm mb-md">
            <div className="bg-surface-container-lowest border border-outline-variant p-md rounded-xl hover:shadow-md transition-shadow duration-300">
              <p className="text-[12px] font-bold text-neutral-500 uppercase tracking-wider">누적 페이지뷰</p>
              <h3 className="text-2xl font-extrabold text-on-surface mt-1">{analytics.totalViews.toLocaleString()}</h3>
              <p className="text-[11px] text-primary font-semibold mt-1 flex items-center gap-0.5">
                <span className="material-symbols-outlined text-[14px]">visibility</span>
                Total Pageviews
              </p>
            </div>
            <div className="bg-surface-container-lowest border border-outline-variant p-md rounded-xl hover:shadow-md transition-shadow duration-300">
              <p className="text-[12px] font-bold text-neutral-500 uppercase tracking-wider">누적 고유 방문자</p>
              <h3 className="text-2xl font-extrabold text-on-surface mt-1">{analytics.totalUniques.toLocaleString()}</h3>
              <p className="text-[11px] text-primary font-semibold mt-1 flex items-center gap-0.5">
                <span className="material-symbols-outlined text-[14px]">group</span>
                Unique Sessions
              </p>
            </div>
            <div className="bg-surface-container-lowest border border-outline-variant p-md rounded-xl hover:shadow-md transition-shadow duration-300">
              <p className="text-[12px] font-bold text-neutral-500 uppercase tracking-wider">오늘 페이지뷰</p>
              <h3 className="text-2xl font-extrabold text-on-surface mt-1">{analytics.todayViews.toLocaleString()}</h3>
              <p className="text-[11px] text-green-600 font-semibold mt-1 flex items-center gap-0.5">
                <span className="material-symbols-outlined text-[14px]">trending_up</span>
                Today Pageviews
              </p>
            </div>
            <div className="bg-surface-container-lowest border border-outline-variant p-md rounded-xl hover:shadow-md transition-shadow duration-300">
              <p className="text-[12px] font-bold text-neutral-500 uppercase tracking-wider">오늘 고유 방문자</p>
              <h3 className="text-2xl font-extrabold text-on-surface mt-1">{analytics.todayUniques.toLocaleString()}</h3>
              <p className="text-[11px] text-green-600 font-semibold mt-1 flex items-center gap-0.5">
                <span className="material-symbols-outlined text-[14px]">person</span>
                Today Uniques
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-md">
            {/* Visual Analytics Chart */}
            <div className="lg:col-span-2 bg-surface-container-lowest border border-outline-variant p-md rounded-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-sm mb-md pb-xs border-b border-outline-variant/30">
                <h4 className="font-bold text-on-surface text-label-md flex items-center gap-xs" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                  <span className="material-symbols-outlined text-primary text-[20px]">leaderboard</span>
                  트래픽 추이 ({
                    timeRange === 7 || timeRange === 30 ? `최근 ${timeRange}일` :
                    timeRange === 90 ? '최근 3개월' :
                    timeRange === 180 ? '최근 6개월' :
                    timeRange === 365 ? '최근 1년' : '전체 보기'
                  })
                </h4>
                
                {/* Time range selector tabs (capsule buttons) */}
                <div className="flex bg-surface-container-low border border-outline-variant p-0.5 rounded-lg shrink-0 overflow-x-auto max-w-full whitespace-nowrap select-none scrollbar-none gap-[1px]">
                  {([
                    { label: '7일', val: 7 },
                    { label: '30일', val: 30 },
                    { label: '3개월', val: 90 },
                    { label: '6개월', val: 180 },
                    { label: '1년', val: 365 },
                    { label: '전체', val: 'all' }
                  ] as const).map(({ label, val }) => (
                    <button
                      key={label}
                      onClick={() => setTimeRange(val)}
                      className={`px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md text-[10px] sm:text-[11px] font-bold transition-all cursor-pointer ${
                        timeRange === val
                          ? 'bg-primary text-white shadow-sm'
                          : 'text-on-surface-variant hover:text-primary bg-transparent'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              
              {/* Prepare and aggregate data based on active range */}
              {(() => {
                const rawStats = analytics.dailyStats || [];
                let displayedDailyStats: { date: string; views: number; uniques: number }[] = [];

                if (timeRange === 7 || timeRange === 30) {
                  displayedDailyStats = rawStats.slice(-timeRange);
                } else if (timeRange === 90 || timeRange === 180) {
                  const itemsToGroup = timeRange === 180 ? rawStats.slice(-180) : rawStats.slice(-90);
                  const weeklyStats: { date: string; views: number; uniques: number }[] = [];
                  for (let i = 0; i < itemsToGroup.length; i += 7) {
                    const chunk = itemsToGroup.slice(i, i + 7);
                    if (chunk.length === 0) continue;
                    const views = chunk.reduce((sum, item) => sum + item.views, 0);
                    const maxUniques = Math.max(...chunk.map(item => item.uniques), 0);
                    const uniquesSum = chunk.reduce((sum, item) => sum + item.uniques, 0);
                    const weeklyUniques = Math.max(Math.round(uniquesSum * 0.75), maxUniques);
                    const startDate = chunk[0].date;
                    const endDate = chunk[chunk.length - 1].date;
                    const endLabel = endDate.includes('일') ? endDate.split(' ').pop() || '' : endDate;
                    weeklyStats.push({
                      date: `${startDate}~${endLabel}`,
                      views,
                      uniques: Math.min(weeklyUniques, views)
                    });
                  }
                  displayedDailyStats = weeklyStats;
                } else {
                  const itemsToGroup = timeRange === 365 ? rawStats.slice(-365) : rawStats;
                  const monthlyStatsMap: Record<string, { views: number; uniquesSum: number; maxUniques: number }> = {};
                  const monthOrder: string[] = [];

                  itemsToGroup.forEach(item => {
                    const d = item.rawDate ? new Date(item.rawDate) : new Date();
                    const monthLabel = `${d.getMonth() + 1}월`;
                    if (!monthlyStatsMap[monthLabel]) {
                      monthlyStatsMap[monthLabel] = { views: 0, uniquesSum: 0, maxUniques: 0 };
                      monthOrder.push(monthLabel);
                    }
                    monthlyStatsMap[monthLabel].views += item.views;
                    monthlyStatsMap[monthLabel].uniquesSum += item.uniques;
                    monthlyStatsMap[monthLabel].maxUniques = Math.max(monthlyStatsMap[monthLabel].maxUniques, item.uniques);
                  });

                  displayedDailyStats = monthOrder.map(month => {
                    const data = monthlyStatsMap[month];
                    const monthlyUniques = Math.max(Math.round(data.uniquesSum * 0.65), data.maxUniques);
                    return {
                      date: month,
                      views: data.views,
                      uniques: Math.min(monthlyUniques, data.views)
                    };
                  });
                }

                // Dynamic dimensions to prevent clutter and overflow (optimized for 1 bar per day)
                const barWidthClass = (timeRange === 365 || timeRange === 'all')
                  ? 'w-5 md:w-8'
                  : (timeRange === 90 || timeRange === 180)
                    ? 'w-3.5 md:w-5.5'
                    : timeRange === 30
                      ? 'w-2 sm:w-2.5 md:w-3.5'
                      : 'w-6 md:w-9';

                const dayGapClass = timeRange === 30
                  ? 'gap-[1px] md:gap-[2px]'
                  : (timeRange === 90 || timeRange === 180)
                    ? 'gap-[2px] md:gap-xs'
                    : 'gap-xs md:gap-sm';

                const maxViews = Math.max(...displayedDailyStats.map(s => s.views), 10);

                return (
                  <div className={`h-52 flex items-end pt-xl border-b border-outline-variant px-xs relative ${dayGapClass}`}>
                    {displayedDailyStats.map((stat, idx) => {
                      const viewHeight = (stat.views / maxViews) * 100;

                      return (
                        <div key={idx} className="flex-1 flex flex-col items-center h-full group relative">
                          {/* Tooltip on Hover - Absolutely positioned high z-index tooltip */}
                          <div className="absolute bottom-full mb-xs bg-inverse-surface text-inverse-on-surface text-[11px] rounded px-xs py-1 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-50 pointer-events-none whitespace-nowrap text-center">
                            <p className="font-bold text-primary-fixed">{stat.date}</p>
                            <p>뷰: {stat.views}회</p>
                            <p>방문자: {stat.uniques}명</p>
                          </div>
                          
                          {/* Stacked Single Bar representation (1 Bar Per Day) */}
                          <div className="w-full flex justify-center items-end h-full">
                            {stat.views > 0 ? (
                              <div 
                                className={`${barWidthClass} bg-indigo-400 hover:bg-indigo-500 rounded-t-sm transition-all duration-300 shadow-sm relative group-hover:scale-y-105 overflow-hidden`}
                                style={{ height: `${Math.max(viewHeight, 6)}%` }}
                              >
                                {/* Unique Visitors stacked at the bottom of the Pageviews bar */}
                                <div 
                                  className="absolute bottom-0 inset-x-0 bg-blue-600 transition-all duration-300"
                                  style={{ height: `${(stat.uniques / Math.max(stat.views, 1)) * 100}%` }}
                                />
                              </div>
                            ) : (
                              // Micro placeholder for 0-views columns to maintain proper spacing
                              <div className="w-2 h-1 bg-transparent" />
                            )}
                          </div>
                          <span className="text-[9px] sm:text-[10px] text-neutral-500 mt-2 truncate max-w-full font-semibold select-none h-4 flex items-center justify-center">
                            {timeRange === 30 
                              ? (idx % 5 === 0 ? stat.date : '\u00a0') 
                              : (timeRange === 90 || timeRange === 180)
                                ? (idx % 3 === 0 ? stat.date.replace('월 ', '/').replace('일', '') : '\u00a0')
                                : stat.date
                            }
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
              <div className="flex gap-md justify-center mt-sm text-[11px] font-semibold text-neutral-500">
                <span className="flex items-center gap-xs">
                  <span className="w-2.5 h-2.5 bg-indigo-400 rounded-sm"></span>
                  페이지뷰 (Pageviews)
                </span>
                <span className="flex items-center gap-xs">
                  <span className="w-2.5 h-2.5 bg-blue-600 rounded-sm"></span>
                  고유 방문자 (Uniques)
                </span>
              </div>
            </div>

            {/* Popular Pages Panel */}
            <div className="bg-surface-container-lowest border border-outline-variant p-md rounded-xl flex flex-col justify-between animate-in fade-in duration-300">
              <div>
                <h4 className="font-bold text-on-surface mb-md text-[14px]">
                  인기 도구 순위 (상위 5개)
                </h4>
                <div className="overflow-x-auto">
                  {(() => {
                    // 도구 상세 페이지만 필터링 (메인홈, 내부 페이지 모두 제외)
                    const toolPages = analytics.topPages
                      .filter(p =>
                        p.path.startsWith('도구:') || p.path.startsWith('/items/')
                      )
                      .slice(0, 5); // 상위 5개만

                    if (toolPages.length === 0) {
                      return (
                        <p className="text-[12px] text-neutral-400 text-center py-md">
                          아직 도구 방문 데이터가 없습니다.
                        </p>
                      );
                    }

                    return (
                      <table className="w-full text-left text-[12px] border-collapse">
                        <thead>
                          <tr className="border-b border-outline-variant text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
                            <th className="py-2 pr-2 text-center w-8">순위</th>
                            <th className="py-2 px-2">도구명</th>
                            <th className="py-2 px-2 text-right">상세조회</th>
                            <th className="py-2 pl-2 text-right">사이트방문</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-outline-variant/30">
                          {toolPages.map((page, index) => {
                            const rank = index + 1;
                            const label = page.path.startsWith('도구:')
                              ? page.path.replace('도구:', '').trim()
                              : '도구 상세';

                            const matchedItem = approvedItems.find(item => item.title.trim() === label);
                            const websiteClicks = matchedItem && itemClickStats[matchedItem.id] 
                              ? itemClickStats[matchedItem.id].websiteClicks 
                              : 0;

                            return (
                              <tr key={index} className="hover:bg-neutral-50/50">
                                <td className="py-2.5 pr-2 text-center font-bold text-neutral-400">{rank}</td>
                                <td className="py-2.5 px-2 font-bold text-on-surface truncate max-w-[120px]" title={label}>{label}</td>
                                <td className="py-2.5 px-2 text-right font-medium text-neutral-600">{page.count.toLocaleString()}회</td>
                                <td className="py-2.5 pl-2 text-right font-medium text-neutral-600">{websiteClicks.toLocaleString()}회</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    );
                  })()}
                </div>
              </div>

              <div className="border-t border-outline-variant/50 pt-sm mt-md">
                <p className="text-[11px] text-neutral-400 leading-relaxed">
                  * 상세조회: 상세페이지 뷰 수 / 사이트방문: 아웃링크 클릭수
                </p>
              </div>
            </div>

          </div>

          {/* Top User Agents Panel */}
          {analytics.topUserAgents && analytics.topUserAgents.length > 0 && (
            <div className="bg-surface-container-lowest border border-outline-variant p-md rounded-xl mt-md animate-in fade-in duration-300">
              <h4 className="font-bold text-on-surface mb-md text-[14px]">
                방문자 기기/브라우저 (User-Agents)
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[12px] border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
                      <th className="py-2 pr-2 text-center w-8">순위</th>
                      <th className="py-2 px-2">환경 정보</th>
                      <th className="py-2 px-2 text-right">접속 횟수</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/30">
                    {analytics.topUserAgents.map((ua, index) => (
                      <tr key={index} className="hover:bg-neutral-50/50">
                        <td className="py-2.5 pr-2 text-center font-bold text-neutral-400">{index + 1}</td>
                        <td className="py-2.5 px-2 font-bold text-on-surface">{ua.agent}</td>
                        <td className="py-2.5 px-2 text-right font-medium text-neutral-600">{ua.count.toLocaleString()}회</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Executive Insights Hub (Early Bird, MRR, Human vs Bot, Referrers, CTR Top 10, Category/Trends, Health & Bounces) */}
      {insights && (
        <AdminInsightsHub
          insights={insights}
          secretKey={secretKey}
          healthResults={healthResults}
          onHealthResultsChange={setHealthResults}
        />
      )}

      {/* Search, Filter & View Controls Bar */}
      <div className="flex flex-col lg:flex-row gap-sm items-stretch lg:items-center justify-between bg-surface-container-lowest border border-outline-variant rounded-xl p-sm mb-sm shadow-sm">
        <div className="relative flex-grow">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline text-[20px] select-none">search</span>
          <input
            type="text"
            placeholder={activeTab === 'subscribers' ? "구독자 이메일 검색..." : "도구 이름, URL, 카테고리 또는 이메일 검색..."}
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-9 py-sm font-body-sm text-body-sm text-on-surface placeholder:text-neutral-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
          />
          {searchTerm && (
            <button
              onClick={() => {
                setSearchTerm('');
                setCurrentPage(1);
              }}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black transition-colors"
              title="검색어 지우기"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          )}
        </div>

        {/* Full-option Controls for Tool Tabs */}
        {isToolTab && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-[12px] font-semibold text-on-surface focus:outline-none focus:border-primary cursor-pointer"
              aria-label="카테고리 필터"
            >
              <option value="all">전체 카테고리 ({activeItems.length})</option>
              <option value="Visual & Design">Visual &amp; Design ({categoryCounts['Visual & Design'] || 0})</option>
              <option value="Copywriting & Marketing">Copywriting &amp; Marketing ({categoryCounts['Copywriting & Marketing'] || 0})</option>
              <option value="Store Optimization">Store Optimization ({categoryCounts['Store Optimization'] || 0})</option>
              <option value="Automation">Automation ({categoryCounts['Automation'] || 0})</option>
            </select>

            {/* Tier Filter */}
            <select
              value={tierFilter}
              onChange={(e) => {
                setTierFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-[12px] font-semibold text-on-surface focus:outline-none focus:border-primary cursor-pointer"
              aria-label="플랜 필터"
            >
              <option value="all">전체 플랜 ({activeItems.length})</option>
              <option value="standard">Standard ({tierCounts.standard || 0})</option>
              <option value="featured">Featured ({tierCounts.featured || 0})</option>
              <option value="premium">Premium ({tierCounts.premium || 0})</option>
            </select>

            {/* Items Per Page */}
            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-surface-container-low border border-outline-variant rounded-lg px-2.5 py-2 text-[12px] font-semibold text-on-surface focus:outline-none focus:border-primary cursor-pointer"
              aria-label="페이지당 표시 개수"
            >
              <option value={12}>12개씩</option>
              <option value={20}>20개씩</option>
              <option value={50}>50개씩</option>
            </select>

            {/* View Mode Toggle (Table / Card) */}
            <div className="inline-flex rounded-lg border border-outline-variant bg-surface-container-low p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1.5 rounded-md text-[12px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-neutral-500 hover:text-neutral-800'
                }`}
                title="표 보기"
              >
                <span className="material-symbols-outlined text-[16px]">table_rows</span>
                <span className="hidden sm:inline">표</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('card')}
                className={`px-2.5 py-1.5 rounded-md text-[12px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  viewMode === 'card'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-neutral-500 hover:text-neutral-800'
                }`}
                title="카드 보기"
              >
                <span className="material-symbols-outlined text-[16px]">view_agenda</span>
                <span className="hidden sm:inline">카드</span>
              </button>
            </div>

            {(searchTerm || categoryFilter !== 'all' || tierFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setCategoryFilter('all');
                  setTierFilter('all');
                  setCurrentPage(1);
                }}
                className="text-[12px] font-bold text-primary bg-primary/10 hover:bg-primary/20 px-2.5 py-2 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[14px]">restart_alt</span>
                초기화 ({totalItems})
              </button>
            )}
          </div>
        )}

        {!isToolTab && searchTerm && (
          <div className="text-[13px] font-bold text-neutral-500 bg-primary/5 px-md py-sm rounded-lg border border-primary/10 text-center sm:text-right shrink-0 flex items-center justify-center gap-xs">
            <span className="material-symbols-outlined text-[16px] text-primary">filter_list</span>
            <span>
              {activeTab === 'subscribers' 
                ? `${totalSubscribers}명의 일치하는 구독자 찾음`
                : `${totalItems}개의 일치하는 도구 찾음`}
            </span>
          </div>
        )}
      </div>

      {/* Tab Navigation */}
      <div className="flex overflow-x-auto no-scrollbar gap-2 mb-md bg-surface-container-lowest p-1.5 rounded-xl border border-outline-variant w-full shadow-sm">
        <button
          onClick={() => { setActiveTab('pending'); setCurrentPage(1); setSearchTerm(''); }}
          className={`px-3 py-2 text-[13px] font-semibold transition-all duration-200 select-none flex items-center gap-2 whitespace-nowrap cursor-pointer rounded-lg ${
            activeTab === 'pending'
              ? 'bg-primary/5 text-primary ring-1 ring-primary/20 shadow-sm'
              : 'text-neutral-500 hover:text-neutral-800 hover:bg-black/5'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]">pending_actions</span>
          <span>Pending Submissions</span>
          <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold transition-colors duration-200 ${
            activeTab === 'pending' ? 'bg-primary text-white' : 'bg-neutral-200 text-neutral-600'
          }`}>
            {pendingItems.length}
          </span>
        </button>
        <button
          onClick={() => { setActiveTab('approved'); setCurrentPage(1); setSearchTerm(''); }}
          className={`px-3 py-2 text-[13px] font-semibold transition-all duration-200 select-none flex items-center gap-2 whitespace-nowrap cursor-pointer rounded-lg ${
            activeTab === 'approved'
              ? 'bg-primary/5 text-primary ring-1 ring-primary/20 shadow-sm'
              : 'text-neutral-500 hover:text-neutral-800 hover:bg-black/5'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]">verified</span>
          <span>Live Directory</span>
          <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold transition-colors duration-200 ${
            activeTab === 'approved' ? 'bg-primary text-white' : 'bg-neutral-200 text-neutral-600'
          }`}>
            {approvedItems.length}
          </span>
        </button>
        <button
          onClick={() => { setActiveTab('rejected'); setCurrentPage(1); setSearchTerm(''); }}
          className={`px-3 py-2 text-[13px] font-semibold transition-all duration-200 select-none flex items-center gap-2 whitespace-nowrap cursor-pointer rounded-lg ${
            activeTab === 'rejected'
              ? 'bg-primary/5 text-primary ring-1 ring-primary/20 shadow-sm'
              : 'text-neutral-500 hover:text-neutral-800 hover:bg-black/5'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]">cancel</span>
          <span>Rejected / Hidden</span>
          <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold transition-colors duration-200 ${
            activeTab === 'rejected' ? 'bg-primary text-white' : 'bg-neutral-200 text-neutral-600'
          }`}>
            {rejectedItems.length}
          </span>
        </button>
        <button
          onClick={() => { setActiveTab('subscribers'); setCurrentPage(1); setSearchTerm(''); }}
          className={`px-3 py-2 text-[13px] font-semibold transition-all duration-200 select-none flex items-center gap-2 whitespace-nowrap cursor-pointer rounded-lg ${
            activeTab === 'subscribers'
              ? 'bg-primary/5 text-primary ring-1 ring-primary/20 shadow-sm'
              : 'text-neutral-500 hover:text-neutral-800 hover:bg-black/5'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">mail</span>
          <span>Subscribers</span>
          <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold transition-colors duration-200 ${
            activeTab === 'subscribers' ? 'bg-primary text-white' : 'bg-neutral-200 text-neutral-600'
          }`}>
            {subscribers.length}
          </span>
        </button>
        <button
          onClick={() => { setActiveTab('pending_reviews'); setCurrentPage(1); setSearchTerm(''); }}
          className={`px-3 py-2 text-[13px] font-semibold transition-all duration-200 select-none flex items-center gap-2 whitespace-nowrap cursor-pointer rounded-lg ${
            activeTab === 'pending_reviews'
              ? 'bg-primary/5 text-primary ring-1 ring-primary/20 shadow-sm'
              : 'text-neutral-500 hover:text-neutral-800 hover:bg-black/5'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">rate_review</span>
          <span>Pending Reviews</span>
          <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold transition-colors duration-200 ${
            activeTab === 'pending_reviews' ? 'bg-primary text-white' : 'bg-neutral-200 text-neutral-600'
          }`}>
            {pendingReviewsState.length}
          </span>
        </button>
        <button
          onClick={() => { setActiveTab('live_reviews'); setCurrentPage(1); setSearchTerm(''); }}
          className={`px-3 py-2 text-[13px] font-semibold transition-all duration-200 select-none flex items-center gap-2 whitespace-nowrap cursor-pointer rounded-lg ${
            activeTab === 'live_reviews'
              ? 'bg-primary/5 text-primary ring-1 ring-primary/20 shadow-sm'
              : 'text-neutral-500 hover:text-neutral-800 hover:bg-black/5'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">reviews</span>
          <span>Live Reviews</span>
          <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold transition-colors duration-200 ${
            activeTab === 'live_reviews' ? 'bg-primary text-white' : 'bg-neutral-200 text-neutral-600'
          }`}>
            {liveReviewsState.length}
          </span>
        </button>
      </div>

      {activeTab === 'pending_reviews' ? (
        pendingReviewsState.length === 0 ? (
          <div className="text-center py-xl border-2 border-dashed border-outline-variant rounded-xl bg-surface-container-lowest animate-in fade-in duration-300">
            <span className="material-symbols-outlined text-[64px] text-primary/40 mb-xs">rate_review</span>
            <h2 className="font-headline-md text-headline-md text-on-surface">No Pending Reviews</h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant max-w-sm mx-auto mt-xs">
              There are no pending user reviews waiting for approval.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-base animate-in fade-in duration-300">
            {pendingReviewsState.map(review => (
              <div key={review.id} className="bg-surface-container-lowest border border-outline-variant hover:border-primary/20 rounded-xl p-md flex flex-col justify-between tool-card-shadow transition-all duration-300">
                <div>
                  <div className="flex items-center justify-between mb-sm">
                    <span className="font-label-sm text-[12px] bg-surface-container-high px-2 py-1 rounded text-on-surface-variant">Tool ID: {review.item_id.substring(0,8)}...</span>
                    <span className="font-label-sm text-[12px] text-neutral-500">{formatDate(review.created_at)}</span>
                  </div>
                  <div className="flex gap-1 mb-sm">
                    {[1, 2, 3, 4, 5].map(star => (
                      <span key={star} className={`material-symbols-outlined text-[18px] ${review.rating >= star ? 'text-tertiary-container' : 'text-outline-variant'}`} style={{ fontVariationSettings: review.rating >= star ? "'FILL' 1" : "'FILL' 0" }}>star</span>
                    ))}
                  </div>
                  <p className="font-body-md text-on-surface-variant italic mb-md">"{review.content}"</p>
                  <p className="font-label-md font-bold text-on-surface mb-md">- {review.author}</p>
                </div>
                <div className="flex gap-sm mt-auto pt-sm border-t border-outline-variant/50">
                  <button 
                    onClick={() => handleApproveReview(review.id)}
                    disabled={processingId === review.id}
                    className="flex-1 bg-primary text-white py-2 rounded-lg font-label-md text-sm hover:brightness-110 transition-all disabled:opacity-50 flex items-center justify-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[16px]">check</span> Approve
                  </button>
                  <button 
                    onClick={() => handleRejectReview(review.id)}
                    disabled={processingId === review.id}
                    className="flex-1 bg-surface-container-high text-on-surface hover:bg-error/10 hover:text-error py-2 rounded-lg font-label-md text-sm transition-all disabled:opacity-50 flex items-center justify-center gap-1 border border-outline-variant/30"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : activeTab === 'live_reviews' ? (
        liveReviewsState.length === 0 ? (
          <div className="text-center py-xl border-2 border-dashed border-outline-variant rounded-xl bg-surface-container-lowest animate-in fade-in duration-300">
            <span className="material-symbols-outlined text-[64px] text-primary/40 mb-xs">reviews</span>
            <h2 className="font-headline-md text-headline-md text-on-surface">No Live Reviews</h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant max-w-sm mx-auto mt-xs">
              There are no approved reviews currently live on the site.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 animate-in fade-in duration-300">
              {paginatedLiveReviews.map(review => {
                const toolTitle = initialApproved.find(t => t.id === review.item_id)?.title || 'Unknown Tool';
                return (
                <div key={review.id} className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col shadow-sm hover:border-primary/20 transition-all duration-200">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="text-[13px] text-on-surface font-bold">{review.author}</h4>
                      <p className="text-[11px] text-neutral-400">{formatDate(review.created_at)}</p>
                    </div>
                    <div className="flex text-tertiary-container gap-[2px]">
                      {[1, 2, 3, 4, 5].map(star => (
                        <span key={star} className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: star <= review.rating ? "'FILL' 1" : "'FILL' 0" }}>
                          star
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="text-[12px] leading-snug text-on-surface-variant mb-3 italic flex-1 line-clamp-4">&quot;{review.content}&quot;</p>
                  
                  <div className="text-[11px] font-semibold text-on-surface mb-3 bg-surface-container-high/50 p-2 rounded-lg flex items-center gap-1.5 border border-outline-variant/30">
                    <span className="material-symbols-outlined text-[14px] text-primary">build</span>
                    <span className="truncate">{toolTitle}</span>
                  </div>
                  
                  <div className="flex mt-auto pt-3 border-t border-outline-variant/50">
                    <button 
                      onClick={() => handleDeleteReview(review.id)}
                      disabled={processingId === review.id}
                      className="flex-1 bg-surface-container-high text-on-surface hover:bg-error/10 hover:text-error py-1.5 rounded-lg text-[12px] font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-1 border border-outline-variant/30"
                    >
                      <span className="material-symbols-outlined text-[14px]">delete</span> Delete
                    </button>
                  </div>
                </div>
              )})}
            </div>

            {/* Pagination Controls */}
            {totalLiveReviewsPages > 1 && (
              <div className="flex flex-wrap justify-between items-center bg-surface-container-lowest border border-outline-variant rounded-xl px-md py-sm mt-md gap-sm shadow-sm">
                <span className="text-[13px] font-bold text-neutral-500 flex items-center gap-xs">
                  <span className="material-symbols-outlined text-[16px] text-primary">reviews</span>
                  <span>총 {totalLiveReviews}개 중 {(currentPage - 1) * itemsPerPage + 1}~{Math.min(currentPage * itemsPerPage, totalLiveReviews)}개 표시</span>
                </span>
                
                <div className="flex items-center gap-xs">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(1)}
                    className="w-8 h-8 rounded-lg border border-outline-variant flex items-center justify-center text-on-surface hover:bg-primary hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-on-surface transition-all duration-200 cursor-pointer"
                    title="처음 페이지"
                  >
                    <span className="material-symbols-outlined text-[18px]">keyboard_double_arrow_left</span>
                  </button>
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    className="w-8 h-8 rounded-lg border border-outline-variant flex items-center justify-center text-on-surface hover:bg-primary hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-on-surface transition-all duration-200 cursor-pointer"
                    title="이전 페이지"
                  >
                    <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                  </button>

                  <span className="text-[13px] font-bold text-on-surface px-md select-none">
                    {currentPage} / {totalLiveReviewsPages}
                  </span>

                  <button
                    disabled={currentPage === totalLiveReviewsPages}
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalLiveReviewsPages))}
                    className="w-8 h-8 rounded-lg border border-outline-variant flex items-center justify-center text-on-surface hover:bg-primary hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-on-surface transition-all duration-200 cursor-pointer"
                    title="다음 페이지"
                  >
                    <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                  </button>
                  <button
                    disabled={currentPage === totalLiveReviewsPages}
                    onClick={() => setCurrentPage(totalLiveReviewsPages)}
                    className="w-8 h-8 rounded-lg border border-outline-variant flex items-center justify-center text-on-surface hover:bg-primary hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-on-surface transition-all duration-200 cursor-pointer"
                    title="마지막 페이지"
                  >
                    <span className="material-symbols-outlined text-[18px]">keyboard_double_arrow_right</span>
                  </button>
                </div>
              </div>
            )}
          </>
        )
      ) : activeTab === 'subscribers' ? (
        subscribers.length === 0 ? (
          <div className="text-center py-xl border-2 border-dashed border-outline-variant rounded-xl bg-surface-container-lowest animate-in fade-in duration-300">
            <span className="material-symbols-outlined text-[64px] text-primary/40 mb-xs">mail</span>
            <h2 className="font-headline-md text-headline-md text-on-surface">No Subscribers Yet</h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant max-w-sm mx-auto mt-xs">
              No users have subscribed to the newsletter yet. Subscriptions via the header announcement bar or footer will appear here!
            </p>
          </div>
        ) : filteredSubscribers.length === 0 ? (
          <div className="text-center py-xl border-2 border-dashed border-outline-variant rounded-xl bg-surface-container-lowest animate-in fade-in duration-300">
            <span className="material-symbols-outlined text-[64px] text-primary/40 mb-xs">search_off</span>
            <h2 className="font-headline-md text-headline-md text-on-surface">일치하는 결과 없음</h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant max-w-sm mx-auto mt-xs">
              &quot;{searchTerm}&quot;에 매칭되는 구독자를 찾을 수 없습니다. 철자를 확인하거나 다른 검색어를 입력해 보세요.
            </p>
          </div>
        ) : (
          <>
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-sm animate-in fade-in duration-300">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-surface-container-low border-b border-outline-variant text-[13px] font-bold text-neutral-600">
                      <th className="py-base px-md">구독자 이메일</th>
                      <th className="py-base px-md">구독 신청일</th>
                      <th className="py-base px-md text-center">MailerLite 연동</th>
                      <th className="py-base px-md text-center">Last Sent (최근 발송)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/50">
                    {paginatedSubscribers.map(sub => {
                      const now = new Date();
                      const currentMonthLabel = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
                      const isUnsubscribed = sub.last_newsletter_month === 'unsubscribed';
                      const isSentThisMonth = sub.last_newsletter_month === currentMonthLabel;

                      return (
                        <tr key={sub.id} className="hover:bg-primary/5 transition-colors">
                          <td className="py-sm px-md font-bold text-on-surface text-[14px]">
                            {sub.email}
                          </td>
                          <td className="py-sm px-md text-neutral-500 text-[13px] font-medium">
                            {formatDate(sub.created_at)}
                          </td>
                          <td className="py-sm px-md text-center">
                            {isUnsubscribed ? (
                              <span className="inline-flex items-center gap-1 bg-neutral-100 text-neutral-500 px-sm py-xs rounded-full font-label-sm text-[11px] font-semibold border border-neutral-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-neutral-400"></span>
                                연동 중단됨
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 bg-green-500/10 text-green-600 px-sm py-xs rounded-full font-label-sm text-[11px] font-semibold border border-green-500/20">
                                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                                메일러라이트 연동됨
                              </span>
                            )}
                          </td>
                          <td className="py-sm px-md text-center">
                            {isUnsubscribed ? (
                              <span className="inline-flex items-center gap-1 bg-error/10 text-error px-sm py-xs rounded-full font-label-sm text-[11px] font-semibold border border-error/20">
                                <span className="material-symbols-outlined text-[14px]">unsubscribe</span>
                                구독 취소됨 (Unsubscribed)
                              </span>
                            ) : isSentThisMonth ? (
                              <span className="inline-flex items-center gap-1 bg-indigo-500/10 text-indigo-600 px-sm py-xs rounded-full font-label-sm text-[11px] font-semibold border border-indigo-500/20">
                                <span className="material-symbols-outlined text-[14px]">mark_email_read</span>
                                발송 완료 ({sub.last_newsletter_month?.split('-')[1]}월)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 bg-neutral-500/10 text-neutral-500 px-sm py-xs rounded-full font-label-sm text-[11px] font-semibold border border-neutral-500/20">
                                <span className="material-symbols-outlined text-[14px]">schedule</span>
                                발송 대기 (Pending)
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination Controls */}
            {totalSubscribersPages > 1 && (
              <div className="flex flex-wrap justify-between items-center bg-surface-container-lowest border border-outline-variant rounded-xl px-md py-sm mt-md gap-sm shadow-sm">
                <span className="text-[13px] font-bold text-neutral-500 flex items-center gap-xs">
                  <span className="material-symbols-outlined text-[16px] text-primary">analytics</span>
                  <span>총 {totalSubscribers}명 중 {(currentPage - 1) * itemsPerPage + 1}~{Math.min(currentPage * itemsPerPage, totalSubscribers)}명 표시</span>
                </span>
                
                <div className="flex items-center gap-xs">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(1)}
                    className="w-8 h-8 rounded-lg border border-outline-variant flex items-center justify-center text-on-surface hover:bg-primary hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-on-surface transition-all duration-200 cursor-pointer"
                    title="첫 페이지"
                  >
                    <span className="material-symbols-outlined text-[18px]">keyboard_double_arrow_left</span>
                  </button>
                  
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    className="w-8 h-8 rounded-lg border border-outline-variant flex items-center justify-center text-on-surface hover:bg-primary hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-on-surface transition-all duration-200 cursor-pointer"
                    title="이전 페이지"
                  >
                    <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                  </button>

                  <span className="text-[13px] font-bold text-on-surface px-md select-none">
                    {currentPage} / {totalSubscribersPages}
                  </span>

                  <button
                    disabled={currentPage === totalSubscribersPages}
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalSubscribersPages))}
                    className="w-8 h-8 rounded-lg border border-outline-variant flex items-center justify-center text-on-surface hover:bg-primary hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-on-surface transition-all duration-200 cursor-pointer"
                    title="다음 페이지"
                  >
                    <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                  </button>

                  <button
                    disabled={currentPage === totalSubscribersPages}
                    onClick={() => setCurrentPage(totalSubscribersPages)}
                    className="w-8 h-8 rounded-lg border border-outline-variant flex items-center justify-center text-on-surface hover:bg-primary hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-on-surface transition-all duration-200 cursor-pointer"
                    title="마지막 페이지"
                  >
                    <span className="material-symbols-outlined text-[18px]">keyboard_double_arrow_right</span>
                  </button>
                </div>
              </div>
            )}
          </>
        )
      ) : activeItems.length === 0 ? (
        <div className="text-center py-xl border-2 border-dashed border-outline-variant rounded-xl bg-surface-container-lowest animate-in fade-in duration-300">
          <span className="material-symbols-outlined text-[64px] text-primary/40 mb-xs">
            {activeTab === 'pending' ? 'verified_user' : activeTab === 'approved' ? 'grid_view' : 'delete_sweep'}
          </span>
          <h2 className="font-headline-md text-headline-md text-on-surface">
            {activeTab === 'pending' ? 'Queue is Empty' : activeTab === 'approved' ? 'No Live Tools' : 'No Rejected Tools'}
          </h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant max-w-sm mx-auto mt-xs">
            {activeTab === 'pending' 
              ? 'There are no pending submissions requiring administrator verification at the moment. All caught up!'
              : activeTab === 'approved'
                ? 'There are no active tools inside the database yet. Go to the Pending tab to approve submitted tools!'
                : 'There are no rejected or hidden tools in the database yet.'}
          </p>
        </div>
      ) : filteredActiveItems.length === 0 ? (
        <div className="text-center py-xl border-2 border-dashed border-outline-variant rounded-xl bg-surface-container-lowest animate-in fade-in duration-300">
          <span className="material-symbols-outlined text-[64px] text-primary/40 mb-xs">search_off</span>
          <h2 className="font-headline-md text-headline-md text-on-surface">일치하는 결과 없음</h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant max-w-sm mx-auto mt-xs">
            &quot;{searchTerm}&quot;에 매칭되는 도구를 찾을 수 없습니다. 철자를 확인하거나 다른 검색어를 입력해 보세요.
          </p>
        </div>
      ) : (
        <>
          {viewMode === 'table' ? (
            /* ── SaaS Data Table View (Full Option) ── */
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-sm animate-in fade-in duration-300">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-surface-container-low border-b border-outline-variant text-[11.5px] font-bold uppercase tracking-wider text-neutral-500 select-none">
                      <th className="py-3 pl-4 pr-3">
                        <button
                          type="button"
                          onClick={() => handleSortToggle('title')}
                          className="inline-flex items-center gap-1 hover:text-primary transition-colors cursor-pointer"
                        >
                          <span>툴 (Tool)</span>
                          <span className="material-symbols-outlined text-[14px]">
                            {sortBy === 'title' ? (sortDir === 'asc' ? 'arrow_upward' : 'arrow_downward') : 'unfold_more'}
                          </span>
                        </button>
                      </th>
                      <th className="py-3 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleSortToggle('category')}
                          className={`inline-flex items-center gap-1 hover:text-primary transition-colors cursor-pointer ${sortBy === 'category' ? 'text-primary' : ''}`}
                          title="카테고리별 정렬"
                        >
                          <span>카테고리</span>
                          <span className="material-symbols-outlined text-[14px]">
                            {sortBy === 'category' ? (sortDir === 'asc' ? 'arrow_upward' : 'arrow_downward') : 'unfold_more'}
                          </span>
                        </button>
                      </th>
                      <th className="py-3 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleSortToggle('tier')}
                          className={`inline-flex items-center gap-1 hover:text-primary transition-colors cursor-pointer ${sortBy === 'tier' ? 'text-primary' : ''}`}
                          title="플랜별 정렬"
                        >
                          <span>플랜</span>
                          <span className="material-symbols-outlined text-[14px]">
                            {sortBy === 'tier' ? (sortDir === 'asc' ? 'arrow_upward' : 'arrow_downward') : 'unfold_more'}
                          </span>
                        </button>
                      </th>
                      <th className="py-3 px-3 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSortToggle('cardViews')}
                            className={`inline-flex items-center gap-0.5 hover:text-primary transition-colors cursor-pointer ${sortBy === 'cardViews' ? 'text-primary' : ''}`}
                            title="카드 조회수순 정렬"
                          >
                            <span>조회</span>
                            <span className="material-symbols-outlined text-[13px]">
                              {sortBy === 'cardViews' ? (sortDir === 'asc' ? 'arrow_upward' : 'arrow_downward') : 'unfold_more'}
                            </span>
                          </button>
                          <span className="text-neutral-300">/</span>
                          <button
                            type="button"
                            onClick={() => handleSortToggle('websiteClicks')}
                            className={`inline-flex items-center gap-0.5 hover:text-primary transition-colors cursor-pointer ${sortBy === 'websiteClicks' ? 'text-primary' : ''}`}
                            title="외부 사이트 방문순 정렬"
                          >
                            <span>방문</span>
                            <span className="material-symbols-outlined text-[13px]">
                              {sortBy === 'websiteClicks' ? (sortDir === 'asc' ? 'arrow_upward' : 'arrow_downward') : 'unfold_more'}
                            </span>
                          </button>
                        </div>
                      </th>
                      <th className="py-3 px-3 whitespace-nowrap">AI / 리뷰</th>
                      <th className="py-3 px-3 whitespace-nowrap">등록자</th>
                      <th className="py-3 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleSortToggle('created_at')}
                          className={`inline-flex items-center gap-1 hover:text-primary transition-colors cursor-pointer ${sortBy === 'created_at' ? 'text-primary' : ''}`}
                        >
                          <span>등록일</span>
                          <span className="material-symbols-outlined text-[14px]">
                            {sortBy === 'created_at' ? (sortDir === 'asc' ? 'arrow_upward' : 'arrow_downward') : 'unfold_more'}
                          </span>
                        </button>
                      </th>
                      <th className="py-3 pl-3 pr-4 whitespace-nowrap text-right">관리</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/50 text-[13px]">
                    {paginatedItems.map(item => {
                      const isProcessing = processingId === item.id;
                      const views = itemClickStats[item.id]?.cardViews || 0;
                      const clicks = itemClickStats[item.id]?.websiteClicks || 0;
                      const revCount = reviewCountMap[item.id] || 0;
                      const aiReady = hasFullAiContent(item);
                      const cleanDomain = item.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
                      const siteHealth = healthResults[item.id];
                      const emailBounceEvent = insights?.bouncedEmails?.[(item.email || '').toLowerCase().trim()];

                      return (
                        <tr
                          key={item.id}
                          className={`hover:bg-primary/[0.03] transition-colors ${isProcessing ? 'opacity-50' : ''}`}
                        >
                          {/* 1. Tool Thumbnail + Title + Domain */}
                          <td className="py-2.5 pl-4 pr-3 max-w-[300px]">
                            <div className="flex items-center gap-2.5">
                              <a
                                href={`/items/${item.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-12 h-8 rounded border border-outline-variant bg-surface-container-low overflow-hidden shrink-0 block"
                                title="라이브 상세 페이지 열기"
                              >
                                <img
                                  src={getOptimizedCloudinaryUrl(item.image_url)}
                                  alt={item.title}
                                  className="w-full h-full object-cover"
                                  loading="lazy"
                                />
                              </a>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <a
                                    href={`/items/${item.id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-bold text-on-surface hover:text-primary transition-colors truncate"
                                    title={item.title}
                                  >
                                    {item.title}
                                  </a>
                                  {siteHealth?.status === 'down' && (
                                    <span
                                      className="inline-flex items-center px-1.5 py-0.5 rounded text-[9.5px] font-extrabold bg-rose-100 text-rose-700 border border-rose-200 shrink-0"
                                      title={siteHealth.error || '접속 불가'}
                                    >
                                      접속불가
                                    </span>
                                  )}
                                  {siteHealth?.hasBadge && (
                                    <span
                                      className="inline-flex items-center px-1.5 py-0.5 rounded text-[9.5px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300 shrink-0"
                                      title="홈페이지에 EcomStacks 공식 배지/역백링크 설치 확인됨"
                                    >
                                      배지 🏅
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 text-[11px] text-neutral-500">
                                  <a
                                    href={item.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:text-primary hover:underline truncate max-w-[200px]"
                                    title={item.url}
                                  >
                                    {cleanDomain}
                                  </a>
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* 2. Category Pill (Click to filter by category) */}
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setCategoryFilter(prev => prev === item.category ? 'all' : item.category);
                                setCurrentPage(1);
                              }}
                              title={categoryFilter === item.category ? '클릭하면 전체 보기' : `'${item.category}'만 모아보기`}
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold border transition-all cursor-pointer hover:brightness-95 ${getCategoryBadgeClass(item.category)} ${
                                categoryFilter === item.category ? 'ring-2 ring-offset-1 ring-primary' : ''
                              }`}
                            >
                              {getCategoryShortLabel(item.category)}
                            </button>
                          </td>

                          {/* 3. Plan Tier (Click to filter by tier) */}
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            {(() => {
                              const t = (item.tier || 'standard').toLowerCase();
                              const isSelected = tierFilter === t;
                              const toggleTier = () => {
                                setTierFilter(prev => (prev === t ? 'all' : t));
                                setCurrentPage(1);
                              };
                              if (t === 'premium') {
                                return (
                                  <button
                                    type="button"
                                    onClick={toggleTier}
                                    title={isSelected ? '클릭하면 전체 플랜 보기' : 'Premium 플랜만 모아보기'}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 cursor-pointer hover:brightness-95 transition-all ${isSelected ? 'ring-2 ring-offset-1 ring-amber-500' : ''}`}
                                  >
                                    <span className="material-symbols-outlined text-[12px]">diamond</span>
                                    Premium
                                  </button>
                                );
                              }
                              if (t === 'featured') {
                                return (
                                  <button
                                    type="button"
                                    onClick={toggleTier}
                                    title={isSelected ? '클릭하면 전체 플랜 보기' : 'Featured 플랜만 모아보기'}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 cursor-pointer hover:brightness-95 transition-all ${isSelected ? 'ring-2 ring-offset-1 ring-indigo-500' : ''}`}
                                  >
                                    <span className="material-symbols-outlined text-[12px]">workspace_premium</span>
                                    Featured
                                  </button>
                                );
                              }
                              return (
                                <button
                                  type="button"
                                  onClick={toggleTier}
                                  title={isSelected ? '클릭하면 전체 플랜 보기' : 'Standard 플랜만 모아보기'}
                                  className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-neutral-100 text-neutral-600 border border-neutral-200/80 cursor-pointer hover:bg-neutral-200/70 transition-all ${isSelected ? 'ring-2 ring-offset-1 ring-neutral-500' : ''}`}
                                >
                                  Standard
                                </button>
                              );
                            })()}
                          </td>

                          {/* 4. Views / Clicks (Aligned tabular numbers) */}
                          <td className="py-2.5 px-3 whitespace-nowrap text-right tabular-nums">
                            <div className="inline-flex items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[11px] font-bold ${
                                  views > 0
                                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/70'
                                    : 'bg-neutral-50 text-neutral-400 border border-neutral-200/60'
                                }`}
                                title={`카드 조회 ${views}회`}
                              >
                                <span className="material-symbols-outlined text-[12px]">visibility</span>
                                {views.toLocaleString()}
                              </span>
                              <span
                                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[11px] font-bold ${
                                  clicks > 0
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                                    : 'bg-neutral-50 text-neutral-400 border border-neutral-200/60'
                                }`}
                                title={`외부 사이트 방문 ${clicks}회`}
                              >
                                <span className="material-symbols-outlined text-[12px]">north_east</span>
                                {clicks.toLocaleString()}
                              </span>
                            </div>
                          </td>

                          {/* 5. AI Content + Review Count Status */}
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10.5px] font-bold border ${
                                  aiReady
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                                }`}
                                title={aiReady ? '상세 개요·장단점·심층 리뷰 작성 완료' : '상세 콘텐츠 미작성'}
                              >
                                <span className="material-symbols-outlined text-[12px]">
                                  {aiReady ? 'check_circle' : 'pending'}
                                </span>
                                {aiReady ? 'AI' : '대기'}
                              </span>
                              <span
                                className={`inline-flex items-center gap-0.5 text-[11px] font-bold tabular-nums ${
                                  revCount > 0 ? 'text-amber-600' : 'text-neutral-400'
                                }`}
                                title={`승인된 고객 리뷰 ${revCount}건`}
                              >
                                <span className="material-symbols-outlined text-[13px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                                {revCount}
                              </span>
                            </div>
                          </td>

                          {/* 6. Submitter Email */}
                          <td className="py-2.5 px-3 max-w-[180px]">
                            <div className="flex items-center gap-1">
                              <span
                                className={`block truncate text-[12px] ${
                                  emailBounceEvent ? 'text-rose-600 font-semibold' : 'text-neutral-500'
                                }`}
                                title={emailBounceEvent ? `${item.email} (Resend: ${emailBounceEvent})` : item.email}
                              >
                                {item.email}
                              </span>
                              {emailBounceEvent && (
                                <span
                                  className="inline-flex items-center px-1 py-0.5 rounded text-[9px] font-extrabold bg-rose-100 text-rose-700 border border-rose-200 shrink-0 uppercase"
                                  title={`이메일 발송 반송/차단됨 (${emailBounceEvent})`}
                                >
                                  반송
                                </span>
                              )}
                            </div>
                          </td>

                          {/* 7. Created Date */}
                          <td className="py-2.5 px-3 whitespace-nowrap text-[12px] text-neutral-500 font-medium tabular-nums">
                            {formatDate(item.created_at)}
                          </td>

                          {/* 8. Compact Actions */}
                          <td className="py-2.5 pl-3 pr-4 whitespace-nowrap text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                disabled={isProcessing}
                                onClick={() => setEditingItem(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[12px] font-semibold bg-neutral-100 hover:bg-neutral-200 text-neutral-700 border border-outline-variant/80 transition-colors cursor-pointer"
                                title="상세 수정"
                              >
                                <span className="material-symbols-outlined text-[14px]">edit</span>
                                <span>수정</span>
                              </button>
                              {activeTab === 'pending' ? (
                                <>
                                  <button
                                    disabled={isProcessing}
                                    onClick={() => handleApprove(item.id)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[12px] font-bold bg-green-600 hover:bg-green-700 text-white transition-colors cursor-pointer"
                                  >
                                    {isProcessing ? (
                                      <>
                                        <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                        </svg>
                                        <span>AI 작성중</span>
                                      </>
                                    ) : (
                                      <>
                                        <span className="material-symbols-outlined text-[14px]">check</span>
                                        <span>승인</span>
                                      </>
                                    )}
                                  </button>
                                  <button
                                    disabled={isProcessing}
                                    onClick={() => handleReject(item.id)}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[12px] font-semibold bg-error/10 hover:bg-error text-error hover:text-white border border-error/20 transition-colors cursor-pointer"
                                    title="거절"
                                  >
                                    <span className="material-symbols-outlined text-[14px]">block</span>
                                  </button>
                                </>
                              ) : activeTab === 'approved' ? (
                                <button
                                  disabled={isProcessing}
                                  onClick={() => handleReject(item.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[12px] font-semibold bg-error/10 hover:bg-error text-error hover:text-white border border-error/20 transition-colors cursor-pointer"
                                  title="비공개 / 거절로 이동"
                                >
                                  <span className="material-symbols-outlined text-[14px]">unpublished</span>
                                  <span>숨김</span>
                                </button>
                              ) : (
                                <button
                                  disabled={isProcessing}
                                  onClick={() => handleApprove(item.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[12px] font-bold bg-green-600 hover:bg-green-700 text-white transition-colors cursor-pointer"
                                  title="다시 승인 및 공개"
                                >
                                  <span className="material-symbols-outlined text-[14px]">publish</span>
                                  <span>복구</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* ── Card View (Legacy Toggle) ── */
            <div className="grid grid-cols-1 gap-base animate-in fade-in duration-300">
          {paginatedItems.map(item => {
            const isProcessing = processingId === item.id;
            return (
              <div 
                key={item.id} 
                className={`bg-surface-container-lowest border border-outline-variant hover:border-primary/20 rounded-xl p-sm md:py-base md:px-md flex flex-col sm:flex-row gap-sm items-center justify-between tool-card-shadow transition-all duration-300 ${
                  isProcessing ? 'opacity-50 scale-98' : ''
                }`}
              >
                {/* Left Side: Thumbnail + Info */}
                <div className="flex flex-col sm:flex-row items-center gap-sm flex-1 min-w-0 w-full">
                  {/* Visual Thumbnail */}
                  <div className="w-14 h-14 md:w-20 md:h-12 aspect-video bg-surface-container-low border border-outline-variant rounded overflow-hidden shrink-0">
                    <img 
                      src={getOptimizedCloudinaryUrl(item.image_url)} 
                      alt={item.title} 
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0 w-full text-center sm:text-left">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-xs">
                      <h3 className="font-bold text-[16px] text-on-surface truncate">
                        {item.title}
                      </h3>
                      <span className="bg-surface-container-high text-on-surface-variant px-xs py-0.5 rounded font-label-sm text-[10px] uppercase tracking-wider font-semibold">
                        {item.category}
                      </span>
                    </div>
                    <p className="font-body-sm text-[13px] text-on-surface-variant truncate font-semibold italic mt-0.5">
                      &quot;{item.description}&quot;
                    </p>
                    
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-md gap-y-1 text-[12px] text-neutral-500 mt-1">
                      <div className="flex items-center gap-0.5">
                        <span className="material-symbols-outlined text-[14px] text-primary">link</span>
                        <a href={item.url} target="_blank" rel="noopener noreferrer" className="hover:underline hover:text-primary truncate max-w-[150px] md:max-w-[200px]">
                          {item.url.replace(/^https?:\/\//, '')}
                        </a>
                      </div>
                      <div className="flex items-center gap-0.5">
                        <span className="material-symbols-outlined text-[14px] text-primary">mail</span>
                        <span className="truncate max-w-[150px]">{item.email}</span>
                      </div>
                      <div className="flex items-center gap-0.5">
                        <span className="material-symbols-outlined text-[14px] text-primary">calendar_today</span>
                        <span>{formatDate(item.created_at)}</span>
                      </div>
                      {/* Per-item click analytics badges */}
                      {itemClickStats[item.id] && (
                        <>
                          <div className="flex items-center gap-0.5 bg-indigo-50 border border-indigo-200 rounded-full px-xs py-0.5">
                            <span className="material-symbols-outlined text-[12px] text-indigo-500">visibility</span>
                            <span className="font-bold text-indigo-600 text-[11px]">{itemClickStats[item.id].cardViews.toLocaleString()} 카드조회</span>
                          </div>
                          <div className="flex items-center gap-0.5 bg-emerald-50 border border-emerald-200 rounded-full px-xs py-0.5">
                            <span className="material-symbols-outlined text-[12px] text-emerald-500">north_east</span>
                            <span className="font-bold text-emerald-600 text-[11px]">{itemClickStats[item.id].websiteClicks.toLocaleString()} 사이트방문</span>
                          </div>
                        </>
                      )}
                      {!itemClickStats[item.id] && (
                        <div className="flex items-center gap-0.5 text-neutral-400">
                          <span className="material-symbols-outlined text-[12px]">bar_chart</span>
                          <span className="text-[11px]">클릭 데이터 없음</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Side: Plan Badge + Control Action Buttons */}
                <div className="flex flex-col items-center sm:items-end gap-sm w-full sm:w-auto shrink-0 justify-center pt-sm sm:pt-0 sm:pl-sm">
                  {/* Muted Slate-bordered Plan Tag (Option 1 + 2 + 3 combined) */}
                  <div className="text-[11.5px] font-bold text-neutral-500 border border-neutral-200/80 rounded bg-neutral-50 px-2 py-0.5 flex items-center gap-1 select-none shrink-0" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                    <span className="material-symbols-outlined text-[13px] text-neutral-400">
                      {item.tier === 'premium' ? 'diamond' :
                       item.tier === 'featured' ? 'workspace_premium' :
                       item.tier === 'standard' ? 'payments' :
                       'money_off'}
                    </span>
                    <span>
                      {item.tier === 'premium' && 'Premium Annual · $149.00 / year'}
                      {item.tier === 'featured' && 'Featured · $19.00 / month'}
                      {item.tier === 'standard' && 'Standard · $9.99 (One-time)'}
                      {(!item.tier || item.tier === 'free') && 'Free Submission'}
                    </span>
                  </div>

                  <div className="flex gap-base w-full sm:w-auto shrink-0 justify-center sm:justify-end">
                    <button
                      disabled={isProcessing}
                      onClick={() => setEditingItem(item)}
                      className="bg-neutral-100 hover:bg-neutral-200 border border-outline-variant hover:border-transparent text-on-surface-variant rounded-lg font-label-md text-label-md flex items-center justify-center gap-xs active:scale-95 transition-all shadow-sm duration-300 cursor-pointer py-1.5 px-3 text-[13px] font-semibold"
                    >
                      <span className="material-symbols-outlined text-[16px]">edit</span>
                      <span>Edit Details</span>
                    </button>
                    {activeTab === 'pending' ? (
                      <>
                        <button
                          disabled={isProcessing}
                          onClick={() => handleApprove(item.id)}
                          className="bg-green-600 text-white rounded-lg font-label-md text-label-md flex items-center justify-center gap-xs hover:bg-green-700 active:scale-95 transition-all shadow-sm cursor-pointer py-1.5 px-3 text-[13px] font-semibold"
                        >
                          {isProcessing ? (
                            <>
                              <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                              </svg>
                              <span>AI Writing...</span>
                            </>
                          ) : (
                            <>
                              <span className="material-symbols-outlined text-[15px]">published_with_changes</span>
                              Approve
                            </>
                          )}
                        </button>
                        <button
                          disabled={isProcessing}
                          onClick={() => handleReject(item.id)}
                          className="bg-error text-white rounded-lg font-label-md text-label-md flex items-center justify-center gap-xs hover:brightness-110 active:scale-95 transition-all shadow-sm cursor-pointer py-1.5 px-3 text-[13px] font-semibold"
                        >
                          {isProcessing ? (
                            <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                          ) : (
                            <>
                              <span className="material-symbols-outlined text-[15px]">block</span>
                              Reject
                            </>
                          )}
                        </button>
                      </>
                    ) : activeTab === 'approved' ? (
                      <button
                        disabled={isProcessing}
                        onClick={() => handleReject(item.id)}
                        className="bg-error/10 hover:bg-error border border-error/20 hover:border-transparent text-error hover:text-on-error rounded-lg font-label-md text-label-md flex items-center justify-center gap-xs active:scale-95 transition-all shadow-sm duration-300 cursor-pointer py-1.5 px-3 text-[13px] font-semibold"
                      >
                        {isProcessing ? (
                          <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                        ) : (
                          <>
                            <span className="material-symbols-outlined text-[16px]">unpublished</span>
                            Unpublish & Reject
                          </>
                        )}
                      </button>
                    ) : (
                      <button
                        disabled={isProcessing}
                        onClick={() => handleApprove(item.id)}
                        className="bg-green-600 text-white rounded-lg font-label-md text-label-md flex items-center justify-center gap-xs hover:bg-green-700 active:scale-95 transition-all shadow-sm cursor-pointer py-1.5 px-3 text-[13px] font-semibold"
                      >
                        {isProcessing ? (
                          <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                        ) : (
                          <>
                            <span className="material-symbols-outlined text-[16px]">publish</span>
                            Re-approve & Publish
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          </div>
          )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex flex-wrap justify-between items-center bg-surface-container-lowest border border-outline-variant rounded-xl px-md py-sm mt-md gap-sm shadow-sm">
            <span className="text-[13px] font-bold text-neutral-500 flex items-center gap-xs">
              <span className="material-symbols-outlined text-[16px] text-primary">analytics</span>
              <span>총 {totalItems}개 중 {(currentPage - 1) * itemsPerPage + 1}~{Math.min(currentPage * itemsPerPage, totalItems)}개 표시</span>
            </span>
            
            <div className="flex items-center gap-xs">
              {/* First Page */}
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(1)}
                className="w-8 h-8 rounded-lg border border-outline-variant flex items-center justify-center text-on-surface hover:bg-primary hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-on-surface transition-all duration-200 cursor-pointer"
                title="첫 페이지"
              >
                <span className="material-symbols-outlined text-[18px]">keyboard_double_arrow_left</span>
              </button>
              
              {/* Prev Page */}
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                className="w-8 h-8 rounded-lg border border-outline-variant flex items-center justify-center text-on-surface hover:bg-primary hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-on-surface transition-all duration-200 cursor-pointer"
                title="이전 페이지"
              >
                <span className="material-symbols-outlined text-[18px]">chevron_left</span>
              </button>

              {/* Page Indicator */}
              <span className="text-[13px] font-bold text-on-surface px-md select-none">
                {currentPage} / {totalPages}
              </span>

              {/* Next Page */}
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                className="w-8 h-8 rounded-lg border border-outline-variant flex items-center justify-center text-on-surface hover:bg-primary hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-on-surface transition-all duration-200 cursor-pointer"
                title="다음 페이지"
              >
                <span className="material-symbols-outlined text-[18px]">chevron_right</span>
              </button>

              {/* Last Page */}
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(totalPages)}
                className="w-8 h-8 rounded-lg border border-outline-variant flex items-center justify-center text-on-surface hover:bg-primary hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-on-surface transition-all duration-200 cursor-pointer"
                title="마지막 페이지"
              >
                <span className="material-symbols-outlined text-[18px]">keyboard_double_arrow_right</span>
              </button>
            </div>
          </div>
        )}
      </>
      )}

      {editingItem && (
        <AdminEditModal
          item={editingItem}
          secretKey={secretKey}
          onClose={() => setEditingItem(null)}
          onSave={(updatedItem) => {
            setPendingItems(prev => prev.map(item => item.id === updatedItem.id ? { ...item, ...updatedItem } : item));
            setApprovedItems(prev => prev.map(item => item.id === updatedItem.id ? { ...item, ...updatedItem } : item));
            setRejectedItems(prev => prev.map(item => item.id === updatedItem.id ? { ...item, ...updatedItem } : item));
            setEditingItem(null);
            setSuccess('Tool listing details manually updated successfully!');
            setTimeout(() => setSuccess(null), 3000);
          }}
        />
      )}
    </div>
  );
}
