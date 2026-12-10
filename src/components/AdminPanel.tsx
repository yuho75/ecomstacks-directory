'use client';

import React, { useState } from 'react';
import { approveItem, rejectItem, approveReview, rejectReview, deleteReview, enrichItemWithAI } from '@/app/actions';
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
    dailyStatsHuman?: { date: string; rawDate?: number; views: number; uniques: number }[];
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
  itemClickStats = {},
}: AdminPanelProps) {
  const [pendingItems, setPendingItems] = useState<Item[]>(initialPending);
  const [approvedItems, setApprovedItems] = useState<Item[]>(initialApproved);
  const [rejectedItems, setRejectedItems] = useState<Item[]>(initialRejected);
  const [pendingReviewsState, setPendingReviewsState] = useState<Review[]>(initialPendingReviews);
  const [liveReviewsState, setLiveReviewsState] = useState<Review[]>(initialLiveReviews);
  const [activeTab, setActiveTab] = useState<
    'pending' | 'approved' | 'rejected' | 'subscribers' | 'pending_reviews' | 'live_reviews'
  >('pending');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [enrichingId, setEnrichingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [healthResults, setHealthResults] = useState<Record<string, HealthCheckResult>>({});

  // Search, Filter, Sort, View & Pagination States
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [tierFilter, setTierFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<
    'created_at' | 'title' | 'category' | 'tier' | 'cardViews' | 'websiteClicks'
  >('created_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'table' | 'card'>('table');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(20);

  // Subscriber-specific filtering & pagination
  const filteredSubscribers = (subscribers || []).filter((sub) => {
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
            ? `승인 완료! AI 상세 설명·심층 리뷰 및 초기 리뷰 ${result.reviewsInserted}건이 자동 생성되었습니다.`
            : '승인 완료! AI 상세 설명 및 심층 리뷰가 자동 생성되었습니다.'
        );
      } else {
        setSuccess(
          activeTab === 'rejected'
            ? '복원 및 게시 완료! (AI 상세가 비어 있으면 Live Directory 탭에서 "AI 작성" 버튼을 눌러주세요.)'
            : '승인 완료! (AI 자동 작성이 일시 지연된 경우 Live Directory 탭에서 "AI 작성" 버튼으로 바로 생성할 수 있습니다.)'
        );
      }

      const itemToApprove =
        pendingItems.find((item) => item.id === id) || rejectedItems.find((item) => item.id === id);

      setTimeout(() => {
        setPendingItems((prev) => prev.filter((item) => item.id !== id));
        setRejectedItems((prev) => prev.filter((item) => item.id !== id));
        if (itemToApprove) {
          const approvedCopy = {
            ...itemToApprove,
            status: 'approved',
            ...(result?.aiEnriched && !itemToApprove.detailed_overview
              ? { detailed_overview: '{"overview":"generated"}' }
              : {}),
          };
          setApprovedItems((prev) => [approvedCopy, ...prev]);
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

  const handleEnrichWithAI = async (id: string) => {
    setEnrichingId(id);
    setError(null);
    setSuccess(null);
    try {
      const result: any = await enrichItemWithAI(id, secretKey);
      if (result?.success && result?.aiEnriched) {
        setApprovedItems((prev) =>
          prev.map((it) =>
            it.id === id
              ? {
                  ...it,
                  detailed_overview: result.detailed_overview || it.detailed_overview,
                  key_features: result.key_features || it.key_features,
                  key_features_descriptions:
                    result.key_features_descriptions || it.key_features_descriptions,
                  rating_count:
                    result.reviewsInserted > 0
                      ? (it.rating_count || 0) + result.reviewsInserted
                      : it.rating_count,
                }
              : it
          )
        );
        if (result.reviewsInserted > 0) {
          const placeholderRevs: Review[] = Array.from({ length: result.reviewsInserted }).map((_, idx) => ({
            id: `temp-${id}-${idx}`,
            item_id: id,
            author: 'AI Generated',
            rating: 5,
            content: '',
            status: 'approved',
            created_at: new Date().toISOString(),
          }));
          setLiveReviewsState((prev) => [...placeholderRevs, ...prev]);
        }
        setSuccess(
          result.reviewsInserted > 0
            ? `AI 상세 설명·심층 리뷰·초기 리뷰 ${result.reviewsInserted}건 작성 완료!`
            : 'AI 상세 설명 및 심층 리뷰 작성 완료!'
        );
        setTimeout(() => setSuccess(null), 4000);
      } else {
        setError(result?.error || 'AI 작성에 실패했습니다. 잠시 후 다시 시도해 주세요.');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'AI 작성 중 오류가 발생했습니다.');
    } finally {
      setEnrichingId(null);
    }
  };

  const handleReject = async (id: string) => {
    setProcessingId(id);
    setError(null);
    setSuccess(null);
    try {
      await rejectItem(id, secretKey);
      setSuccess(activeTab === 'approved' ? 'Item successfully unpublished.' : 'Item successfully rejected.');

      const itemToReject =
        pendingItems.find((item) => item.id === id) || approvedItems.find((item) => item.id === id);

      setTimeout(() => {
        setPendingItems((prev) => prev.filter((item) => item.id !== id));
        setApprovedItems((prev) => prev.filter((item) => item.id !== id));
        if (itemToReject) {
          const rejectedCopy = { ...itemToReject, status: 'rejected' };
          setRejectedItems((prev) => [rejectedCopy, ...prev]);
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
        setPendingReviewsState((prev) => prev.filter((r) => r.id !== id));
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
        setPendingReviewsState((prev) => prev.filter((r) => r.id !== id));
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
        setLiveReviewsState((prev) => prev.filter((r) => r.id !== id));
        setSuccess(null);
      }, 1000);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to delete review.');
    } finally {
      setProcessingId(null);
    }
  };

  const activeItems =
    activeTab === 'pending' ? pendingItems : activeTab === 'approved' ? approvedItems : rejectedItems;

  const reviewCountMap: Record<string, number> = {};
  liveReviewsState.forEach((r) => {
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
          Array.isArray(parsed.pros) &&
          parsed.pros.length > 0 &&
          Array.isArray(parsed.deep_dive) &&
          parsed.deep_dive.length > 0
      );
    } catch {
      return false;
    }
  };

  // Dark-console category pill styles
  const getCategoryBadgeClass = (category: string) => {
    const cat = (category || '').toLowerCase();
    if (cat.includes('visual')) return 'bg-rose-500/10 text-rose-300 border-rose-500/25';
    if (cat.includes('automation')) return 'bg-sky-500/10 text-sky-300 border-sky-500/25';
    if (cat.includes('store')) return 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25';
    if (cat.includes('copywriting') || cat.includes('marketing'))
      return 'bg-amber-500/10 text-amber-300 border-amber-500/25';
    return 'bg-white/[0.05] text-zinc-300 border-white/[0.1]';
  };

  const getCategoryShortLabel = (category: string) => {
    const cat = (category || '').toLowerCase();
    if (cat.includes('visual')) return 'Visual & Design';
    if (cat.includes('automation')) return 'Automation';
    if (cat.includes('store')) return 'Store Opt.';
    if (cat.includes('copywriting') || cat.includes('marketing')) return 'Marketing';
    return category || 'Other';
  };

  const handleSortToggle = (
    field: 'created_at' | 'title' | 'category' | 'tier' | 'cardViews' | 'websiteClicks'
  ) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir(field === 'title' || field === 'category' ? 'asc' : 'desc');
    }
    setCurrentPage(1);
  };

  const categoryCounts: Record<string, number> = {};
  const tierCounts: Record<string, number> = { standard: 0, featured: 0, premium: 0 };
  activeItems.forEach((it) => {
    const c = (it.category || '').trim();
    categoryCounts[c] = (categoryCounts[c] || 0) + 1;
    const t = (it.tier || 'standard').toLowerCase();
    tierCounts[t] = (tierCounts[t] || 0) + 1;
  });

  const isToolTab = activeTab === 'pending' || activeTab === 'approved' || activeTab === 'rejected';

  const filteredActiveItems = activeItems.filter((item) => {
    if (categoryFilter !== 'all') {
      if ((item.category || '').toLowerCase().trim() !== categoryFilter.toLowerCase().trim()) {
        return false;
      }
    }
    if (tierFilter !== 'all') {
      const normalizedTier = (item.tier || 'standard').toLowerCase();
      if (normalizedTier !== tierFilter) return false;
    }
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
    if (sortBy === 'title') return a.title.localeCompare(b.title) * dir;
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

  const selectDarkCls =
    'bg-[#09090c] border border-white/[0.16] rounded-[3px] px-3 py-2 text-[12.5px] font-medium text-zinc-100 focus:outline-none focus:border-[#ff7a45] cursor-pointer';

  return (
    <div className="space-y-5">
      {/* Toast Notifications */}
      {success && (
        <div className="fixed bottom-5 right-5 bg-emerald-500 text-black text-[13px] font-bold px-4 py-3 rounded-[3px] shadow-2xl flex items-center gap-2 z-50 border border-emerald-300">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="fixed bottom-5 right-5 bg-rose-600 text-white text-[13px] font-bold px-4 py-3 rounded-[3px] shadow-2xl flex items-center gap-2 z-50 border border-rose-400">
          <span className="material-symbols-outlined text-[18px]">error</span>
          <span>{error}</span>
        </div>
      )}

      {/* Unified RouteMux-style Executive Overview Console */}
      {insights && (
        <AdminInsightsHub
          insights={insights}
          analytics={analytics}
          secretKey={secretKey}
          healthResults={healthResults}
          onHealthResultsChange={setHealthResults}
        />
      )}

      {/* Directory Management Section Header */}
      <div className="flex items-center justify-between pt-2 pb-2 border-b border-white/[0.12]">
        <div className="flex items-center gap-3">
          <h2 className="text-[14px] font-extrabold uppercase tracking-[0.1em] text-white">
            DIRECTORY WORKSPACE
          </h2>
          <span className="text-[12px] font-medium text-zinc-400">
            LISTINGS · SUBSCRIBERS · REVIEWS
          </span>
        </div>
      </div>

      {/* Search, Filter & View Controls Bar */}
      <div className="flex flex-col lg:flex-row gap-2.5 items-stretch lg:items-center justify-between bg-[#0e0e11] border border-white/[0.12] rounded-[3px] p-3">
        <div className="relative flex-grow">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 text-[18px] select-none">
            search
          </span>
          <input
            type="text"
            placeholder={
              activeTab === 'subscribers'
                ? '구독자 이메일 검색...'
                : '도구 이름, URL, 카테고리 또는 이메일 검색...'
            }
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-[#09090c] border border-white/[0.16] rounded-[3px] pl-9 pr-9 py-2 text-[13px] text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-[#ff7a45] transition-colors"
          />
          {searchTerm && (
            <button
              onClick={() => {
                setSearchTerm('');
                setCurrentPage(1);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              title="검색어 지우기"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          )}
        </div>

        {isToolTab && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className={selectDarkCls}
              aria-label="카테고리 필터"
            >
              <option value="all">전체 카테고리 ({activeItems.length})</option>
              <option value="Visual & Design">
                Visual &amp; Design ({categoryCounts['Visual & Design'] || 0})
              </option>
              <option value="Copywriting & Marketing">
                Copywriting &amp; Marketing ({categoryCounts['Copywriting & Marketing'] || 0})
              </option>
              <option value="Store Optimization">
                Store Optimization ({categoryCounts['Store Optimization'] || 0})
              </option>
              <option value="Automation">Automation ({categoryCounts['Automation'] || 0})</option>
            </select>

            <select
              value={tierFilter}
              onChange={(e) => {
                setTierFilter(e.target.value);
                setCurrentPage(1);
              }}
              className={selectDarkCls}
              aria-label="플랜 필터"
            >
              <option value="all">전체 플랜 ({activeItems.length})</option>
              <option value="standard">Standard ({tierCounts.standard || 0})</option>
              <option value="featured">Featured ({tierCounts.featured || 0})</option>
              <option value="premium">Premium ({tierCounts.premium || 0})</option>
            </select>

            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className={selectDarkCls}
              aria-label="페이지당 표시 개수"
            >
              <option value={12}>12개씩</option>
              <option value={20}>20개씩</option>
              <option value={50}>50개씩</option>
            </select>

            <div className="inline-flex rounded-[3px] border border-white/[0.16] bg-[#09090c] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1.5 rounded-[2px] text-[12px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white text-black'
                    : 'text-zinc-300 hover:text-white'
                }`}
                title="표 보기"
              >
                <span className="material-symbols-outlined text-[15px]">table_rows</span>
                <span className="hidden sm:inline">표</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('card')}
                className={`px-2.5 py-1.5 rounded-[2px] text-[12px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  viewMode === 'card'
                    ? 'bg-white text-black'
                    : 'text-zinc-300 hover:text-white'
                }`}
                title="카드 보기"
              >
                <span className="material-symbols-outlined text-[15px]">view_agenda</span>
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
                className="text-[12px] font-bold text-[#ff8b5e] bg-[#e85d2a]/15 hover:bg-[#e85d2a]/25 border border-[#e85d2a]/40 px-3 py-2 rounded-[3px] transition-colors cursor-pointer flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[14px]">restart_alt</span>
                초기화 ({totalItems})
              </button>
            )}
          </div>
        )}

        {!isToolTab && searchTerm && (
          <div className="text-[12.5px] font-bold text-zinc-200 bg-white/[0.06] px-3 py-2 rounded-[3px] border border-white/[0.14] shrink-0 flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[15px] text-[#ff7a45]">filter_list</span>
            <span>
              {activeTab === 'subscribers'
                ? `${totalSubscribers}명의 일치하는 구독자`
                : `${totalItems}개의 일치하는 도구`}
            </span>
          </div>
        )}
      </div>

      {/* Console Tab Navigation */}
      <div className="flex overflow-x-auto no-scrollbar gap-1.5 bg-[#0e0e11] p-1.5 rounded-[3px] border border-white/[0.12] w-full">
        {([
          { id: 'pending', label: 'Pending Submissions', icon: 'pending_actions', count: pendingItems.length },
          { id: 'approved', label: 'Live Directory', icon: 'verified', count: approvedItems.length },
          { id: 'rejected', label: 'Rejected / Hidden', icon: 'cancel', count: rejectedItems.length },
          { id: 'subscribers', label: 'Subscribers', icon: 'mail', count: subscribers.length },
          { id: 'pending_reviews', label: 'Pending Reviews', icon: 'rate_review', count: pendingReviewsState.length },
          { id: 'live_reviews', label: 'Live Reviews', icon: 'reviews', count: liveReviewsState.length },
        ] as const).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setCurrentPage(1);
                setSearchTerm('');
              }}
              className={`px-3.5 py-2 text-[12.5px] font-semibold transition-all select-none flex items-center gap-2 whitespace-nowrap cursor-pointer rounded-[2px] border ${
                isActive
                  ? 'bg-white text-black border-white font-bold'
                  : 'bg-transparent text-zinc-200 border-transparent hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              <span className="material-symbols-outlined text-[17px]">{tab.icon}</span>
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-[2px] text-[11px] font-bold tabular-nums ${
                  isActive
                    ? 'bg-black text-white'
                    : tab.id === 'pending' && tab.count > 0
                      ? 'bg-[#e85d2a]/25 text-[#ff8b5e] border border-[#e85d2a]/40'
                      : 'bg-white/[0.1] text-zinc-200'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT */}
      {activeTab === 'pending_reviews' ? (
        pendingReviewsState.length === 0 ? (
          <div className="text-center py-14 border border-dashed border-white/[0.16] rounded-[3px] bg-[#0e0e11]">
            <span className="material-symbols-outlined text-[48px] text-zinc-400 mb-2">rate_review</span>
            <h3 className="text-[15px] font-bold uppercase tracking-wider text-white">
              No Pending Reviews
            </h3>
            <p className="text-[13px] text-zinc-300 max-w-sm mx-auto mt-1">
              승인 대기 중인 사용자 리뷰가 없습니다.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingReviewsState.map((review) => (
              <div
                key={review.id}
                className="bg-[#0e0e11] border border-white/[0.12] hover:border-white/25 rounded-[3px] p-5 flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11.5px] font-medium bg-white/[0.08] border border-white/[0.12] px-2.5 py-0.5 rounded-[2px] text-zinc-200">
                      TOOL: {review.item_id.substring(0, 8)}...
                    </span>
                    <span className="text-[12px] text-zinc-300 tabular-nums">
                      {formatDate(review.created_at)}
                    </span>
                  </div>
                  <div className="flex gap-0.5 mb-2.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <span
                        key={star}
                        className={`material-symbols-outlined text-[16px] ${
                          review.rating >= star ? 'text-[#ff7a45]' : 'text-zinc-600'
                        }`}
                        style={{ fontVariationSettings: review.rating >= star ? "'FILL' 1" : "'FILL' 0" }}
                      >
                        star
                      </span>
                    ))}
                  </div>
                  <p className="text-[13.5px] text-zinc-200 italic mb-3 leading-relaxed">
                    &quot;{review.content}&quot;
                  </p>
                  <p className="text-[13px] font-bold text-white mb-4">— {review.author}</p>
                </div>
                <div className="flex gap-2 mt-auto pt-3 border-t border-white/[0.1]">
                  <button
                    onClick={() => handleApproveReview(review.id)}
                    disabled={processingId === review.id}
                    className="flex-1 bg-white text-black hover:bg-zinc-200 py-2 rounded-[2px] text-[12.5px] font-bold uppercase transition-colors disabled:opacity-50 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]">check</span> Approve
                  </button>
                  <button
                    onClick={() => handleRejectReview(review.id)}
                    disabled={processingId === review.id}
                    className="flex-1 bg-rose-500/15 text-rose-200 hover:bg-rose-500 hover:text-white py-2 rounded-[2px] text-[12.5px] font-bold uppercase transition-colors disabled:opacity-50 flex items-center justify-center gap-1 border border-rose-500/35 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]">close</span> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : activeTab === 'live_reviews' ? (
        liveReviewsState.length === 0 ? (
          <div className="text-center py-14 border border-dashed border-white/[0.16] rounded-[3px] bg-[#0e0e11]">
            <span className="material-symbols-outlined text-[48px] text-zinc-400 mb-2">reviews</span>
            <h3 className="text-[15px] font-bold uppercase tracking-wider text-white">
              No Live Reviews
            </h3>
            <p className="text-[13px] text-zinc-300 max-w-sm mx-auto mt-1">
              현재 라이브 중인 리뷰가 없습니다.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {paginatedLiveReviews.map((review) => {
                const toolTitle =
                  initialApproved.find((t) => t.id === review.item_id)?.title || 'Unknown Tool';
                return (
                  <div
                    key={review.id}
                    className="bg-[#0e0e11] border border-white/[0.12] hover:border-white/25 rounded-[3px] p-4 flex flex-col transition-colors"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="text-[13.5px] text-white font-bold">{review.author}</h4>
                        <p className="text-[11.5px] text-zinc-400 tabular-nums">
                          {formatDate(review.created_at)}
                        </p>
                      </div>
                      <div className="flex text-[#ff7a45] gap-[1px]">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <span
                            key={star}
                            className="material-symbols-outlined text-[14px]"
                            style={{
                              fontVariationSettings: star <= review.rating ? "'FILL' 1" : "'FILL' 0",
                            }}
                          >
                            star
                          </span>
                        ))}
                      </div>
                    </div>
                    <p className="text-[12.5px] leading-relaxed text-zinc-200 mb-3 italic flex-1 line-clamp-4">
                      &quot;{review.content}&quot;
                    </p>

                    <div className="text-[12px] font-semibold text-zinc-100 mb-3 bg-[#16161b] px-2.5 py-1.5 rounded-[2px] flex items-center gap-1.5 border border-white/[0.1]">
                      <span className="material-symbols-outlined text-[14px] text-[#ff7a45]">build</span>
                      <span className="truncate">{toolTitle}</span>
                    </div>

                    <div className="flex mt-auto pt-2.5 border-t border-white/[0.1]">
                      <button
                        onClick={() => handleDeleteReview(review.id)}
                        disabled={processingId === review.id}
                        className="flex-1 bg-white/[0.06] text-zinc-200 hover:bg-rose-500/20 hover:text-rose-200 hover:border-rose-500/40 py-1.5 rounded-[2px] text-[12px] font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-1 border border-white/[0.12] cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[14px]">delete</span> DELETE
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {totalLiveReviewsPages > 1 && (
              <div className="flex flex-wrap justify-between items-center bg-[#0e0e11] border border-white/[0.12] rounded-[3px] px-4 py-3 mt-4 gap-3">
                <span className="text-[12.5px] font-medium text-zinc-200 flex items-center gap-1.5 tabular-nums">
                  <span className="material-symbols-outlined text-[16px] text-[#ff7a45]">reviews</span>
                  총 {totalLiveReviews}개 중 {(currentPage - 1) * itemsPerPage + 1}~
                  {Math.min(currentPage * itemsPerPage, totalLiveReviews)}개 표시
                </span>
                <div className="flex items-center gap-1.5">
                  {[
                    { icon: 'keyboard_double_arrow_left', disabled: currentPage === 1, onClick: () => setCurrentPage(1), title: '처음' },
                    { icon: 'chevron_left', disabled: currentPage === 1, onClick: () => setCurrentPage((p) => Math.max(p - 1, 1)), title: '이전' },
                  ].map((b) => (
                    <button
                      key={b.icon}
                      disabled={b.disabled}
                      onClick={b.onClick}
                      title={b.title}
                      className="w-8 h-8 rounded-[2px] border border-white/[0.16] flex items-center justify-center text-zinc-200 hover:bg-white hover:text-black disabled:opacity-25 transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">{b.icon}</span>
                    </button>
                  ))}
                  <span className="text-[13px] font-bold text-white px-3 tabular-nums">
                    {currentPage} / {totalLiveReviewsPages}
                  </span>
                  {[
                    { icon: 'chevron_right', disabled: currentPage === totalLiveReviewsPages, onClick: () => setCurrentPage((p) => Math.min(p + 1, totalLiveReviewsPages)), title: '다음' },
                    { icon: 'keyboard_double_arrow_right', disabled: currentPage === totalLiveReviewsPages, onClick: () => setCurrentPage(totalLiveReviewsPages), title: '마지막' },
                  ].map((b) => (
                    <button
                      key={b.icon}
                      disabled={b.disabled}
                      onClick={b.onClick}
                      title={b.title}
                      className="w-8 h-8 rounded-[2px] border border-white/[0.16] flex items-center justify-center text-zinc-200 hover:bg-white hover:text-black disabled:opacity-25 transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">{b.icon}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )
      ) : activeTab === 'subscribers' ? (
        subscribers.length === 0 ? (
          <div className="text-center py-14 border border-dashed border-white/[0.16] rounded-[3px] bg-[#0e0e11]">
            <span className="material-symbols-outlined text-[48px] text-zinc-400 mb-2">mail</span>
            <h3 className="text-[15px] font-bold uppercase tracking-wider text-white">
              No Subscribers Yet
            </h3>
            <p className="text-[13px] text-zinc-300 max-w-sm mx-auto mt-1">
              아직 뉴스레터 구독자가 없습니다.
            </p>
          </div>
        ) : filteredSubscribers.length === 0 ? (
          <div className="text-center py-14 border border-dashed border-white/[0.16] rounded-[3px] bg-[#0e0e11]">
            <span className="material-symbols-outlined text-[48px] text-zinc-400 mb-2">search_off</span>
            <h3 className="text-[15px] font-bold text-white">일치하는 결과 없음</h3>
            <p className="text-[13px] text-zinc-300 mt-1">
              &quot;{searchTerm}&quot;에 매칭되는 구독자가 없습니다.
            </p>
          </div>
        ) : (
          <>
            <div className="bg-[#0e0e11] border border-white/[0.12] rounded-[3px] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-[#151519] border-b border-white/[0.12] text-[12px] font-bold tracking-wide text-zinc-200">
                      <th className="py-3 px-4">구독자 이메일</th>
                      <th className="py-3 px-4">구독 신청일</th>
                      <th className="py-3 px-4 text-center">MailerLite 연동</th>
                      <th className="py-3 px-4 text-center">Last Sent</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.08] text-[13px]">
                    {paginatedSubscribers.map((sub) => {
                      const now = new Date();
                      const currentMonthLabel = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
                      const isUnsubscribed = sub.last_newsletter_month === 'unsubscribed';
                      const isSentThisMonth = sub.last_newsletter_month === currentMonthLabel;

                      return (
                        <tr key={sub.id} className="hover:bg-white/[0.04] transition-colors">
                          <td className="py-3 px-4 text-[13px] font-semibold text-white">
                            {sub.email}
                          </td>
                          <td className="py-3 px-4 text-[12.5px] text-zinc-300 tabular-nums">
                            {formatDate(sub.created_at)}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {isUnsubscribed ? (
                              <span className="inline-flex items-center gap-1 bg-white/[0.06] text-zinc-300 px-2.5 py-0.5 rounded-[2px] text-[11px] font-semibold border border-white/[0.12]">
                                연동 중단됨
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 bg-emerald-500/15 text-emerald-300 px-2.5 py-0.5 rounded-[2px] text-[11px] font-semibold border border-emerald-500/35">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                연동됨
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {isUnsubscribed ? (
                              <span className="inline-flex items-center gap-1 bg-rose-500/15 text-rose-200 px-2.5 py-0.5 rounded-[2px] text-[11px] font-semibold border border-rose-500/35">
                                구독 취소됨
                              </span>
                            ) : isSentThisMonth ? (
                              <span className="inline-flex items-center gap-1 bg-sky-500/15 text-sky-200 px-2.5 py-0.5 rounded-[2px] text-[11px] font-semibold border border-sky-500/35">
                                발송 완료 ({sub.last_newsletter_month?.split('-')[1]}월)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 bg-white/[0.06] text-zinc-200 px-2.5 py-0.5 rounded-[2px] text-[11px] font-semibold border border-white/[0.12]">
                                발송 대기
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

            {totalSubscribersPages > 1 && (
              <div className="flex flex-wrap justify-between items-center bg-[#0e0e11] border border-white/[0.12] rounded-[3px] px-4 py-3 mt-4 gap-3">
                <span className="text-[12.5px] font-medium text-zinc-200 tabular-nums">
                  총 {totalSubscribers}명 중 {(currentPage - 1) * itemsPerPage + 1}~
                  {Math.min(currentPage * itemsPerPage, totalSubscribers)}명 표시
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                    className="w-8 h-8 rounded-[2px] border border-white/[0.16] flex items-center justify-center text-zinc-200 hover:bg-white hover:text-black disabled:opacity-25 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">chevron_left</span>
                  </button>
                  <span className="text-[13px] font-bold text-white px-3 tabular-nums">
                    {currentPage} / {totalSubscribersPages}
                  </span>
                  <button
                    disabled={currentPage === totalSubscribersPages}
                    onClick={() => setCurrentPage((p) => Math.min(p + 1, totalSubscribersPages))}
                    className="w-8 h-8 rounded-[2px] border border-white/[0.16] flex items-center justify-center text-zinc-200 hover:bg-white hover:text-black disabled:opacity-25 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                  </button>
                </div>
              </div>
            )}
          </>
        )
      ) : activeItems.length === 0 ? (
        <div className="text-center py-14 border border-dashed border-white/[0.16] rounded-[3px] bg-[#0e0e11]">
          <span className="material-symbols-outlined text-[48px] text-zinc-400 mb-2">
            {activeTab === 'pending' ? 'verified_user' : activeTab === 'approved' ? 'grid_view' : 'delete_sweep'}
          </span>
          <h3 className="text-[15px] font-bold uppercase tracking-wider text-white">
            {activeTab === 'pending'
              ? 'Queue is Empty'
              : activeTab === 'approved'
                ? 'No Live Tools'
                : 'No Rejected Tools'}
          </h3>
          <p className="text-[13px] text-zinc-300 max-w-sm mx-auto mt-1">
            {activeTab === 'pending'
              ? '승인 대기 중인 신규 툴이 없습니다.'
              : activeTab === 'approved'
                ? '라이브 디렉토리에 등록된 툴이 없습니다.'
                : '거절 또는 숨김 처리된 툴이 없습니다.'}
          </p>
        </div>
      ) : filteredActiveItems.length === 0 ? (
        <div className="text-center py-14 border border-dashed border-white/[0.16] rounded-[3px] bg-[#0e0e11]">
          <span className="material-symbols-outlined text-[48px] text-zinc-400 mb-2">search_off</span>
          <h3 className="text-[15px] font-bold text-white">일치하는 결과 없음</h3>
          <p className="text-[13px] text-zinc-300 mt-1">
            &quot;{searchTerm}&quot; 조건에 매칭되는 도구를 찾을 수 없습니다.
          </p>
        </div>
      ) : (
        <>
          {viewMode === 'table' ? (
            /* ── Obsidian Console 8-Column SaaS Data Table ── */
            <div className="bg-[#0e0e11] border border-white/[0.12] rounded-[3px] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-[#151519] border-b border-white/[0.12] text-[11.5px] font-bold tracking-wide text-zinc-200 select-none">
                      <th className="py-3 pl-3 pr-2">
                        <button
                          type="button"
                          onClick={() => handleSortToggle('title')}
                          className={`inline-flex items-center gap-0.5 hover:text-white transition-colors cursor-pointer ${
                            sortBy === 'title' ? 'text-[#ff7a45]' : ''
                          }`}
                        >
                          <span>툴 (Tool)</span>
                          <span className="material-symbols-outlined text-[13px]">
                            {sortBy === 'title'
                              ? sortDir === 'asc'
                                ? 'arrow_upward'
                                : 'arrow_downward'
                              : 'unfold_more'}
                          </span>
                        </button>
                      </th>
                      <th className="py-3 px-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleSortToggle('category')}
                          className={`inline-flex items-center gap-0.5 hover:text-white transition-colors cursor-pointer ${
                            sortBy === 'category' ? 'text-[#ff7a45]' : ''
                          }`}
                        >
                          <span>카테고리</span>
                          <span className="material-symbols-outlined text-[13px]">
                            {sortBy === 'category'
                              ? sortDir === 'asc'
                                ? 'arrow_upward'
                                : 'arrow_downward'
                              : 'unfold_more'}
                          </span>
                        </button>
                      </th>
                      <th className="py-3 px-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleSortToggle('tier')}
                          className={`inline-flex items-center gap-0.5 hover:text-white transition-colors cursor-pointer ${
                            sortBy === 'tier' ? 'text-[#ff7a45]' : ''
                          }`}
                        >
                          <span>플랜</span>
                          <span className="material-symbols-outlined text-[13px]">
                            {sortBy === 'tier'
                              ? sortDir === 'asc'
                                ? 'arrow_upward'
                                : 'arrow_downward'
                              : 'unfold_more'}
                          </span>
                        </button>
                      </th>
                      <th className="py-3 px-2 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleSortToggle('cardViews')}
                            className={`inline-flex items-center gap-0.5 hover:text-white transition-colors cursor-pointer ${
                              sortBy === 'cardViews' ? 'text-[#ff7a45]' : ''
                            }`}
                          >
                            <span>조회</span>
                            <span className="material-symbols-outlined text-[12px]">
                              {sortBy === 'cardViews'
                                ? sortDir === 'asc'
                                  ? 'arrow_upward'
                                  : 'arrow_downward'
                                : 'unfold_more'}
                            </span>
                          </button>
                          <span className="text-zinc-500">/</span>
                          <button
                            type="button"
                            onClick={() => handleSortToggle('websiteClicks')}
                            className={`inline-flex items-center gap-0.5 hover:text-white transition-colors cursor-pointer ${
                              sortBy === 'websiteClicks' ? 'text-[#ff7a45]' : ''
                            }`}
                          >
                            <span>외부클릭</span>
                            <span className="material-symbols-outlined text-[12px]">
                              {sortBy === 'websiteClicks'
                                ? sortDir === 'asc'
                                  ? 'arrow_upward'
                                  : 'arrow_downward'
                                : 'unfold_more'}
                            </span>
                          </button>
                        </div>
                      </th>
                      <th className="py-3 px-2 whitespace-nowrap">AI / 리뷰</th>
                      <th className="py-3 px-2 whitespace-nowrap">등록자</th>
                      <th className="py-3 px-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleSortToggle('created_at')}
                          className={`inline-flex items-center gap-0.5 hover:text-white transition-colors cursor-pointer ${
                            sortBy === 'created_at' ? 'text-[#ff7a45]' : ''
                          }`}
                        >
                          <span>등록일</span>
                          <span className="material-symbols-outlined text-[13px]">
                            {sortBy === 'created_at'
                              ? sortDir === 'asc'
                                ? 'arrow_upward'
                                : 'arrow_downward'
                              : 'unfold_more'}
                          </span>
                        </button>
                      </th>
                      <th className="py-3 pl-2 pr-3 whitespace-nowrap text-right">관리</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.08] text-[12.5px]">
                    {paginatedItems.map((item) => {
                      const isProcessing = processingId === item.id;
                      const views = itemClickStats[item.id]?.cardViews || 0;
                      const clicks = itemClickStats[item.id]?.websiteClicks || 0;
                      const revCount = reviewCountMap[item.id] || 0;
                      const aiReady = hasFullAiContent(item);
                      const cleanDomain = item.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
                      const siteHealth = healthResults[item.id];
                      const emailBounceEvent =
                        insights?.bouncedEmails?.[(item.email || '').toLowerCase().trim()];

                      return (
                        <tr
                          key={item.id}
                          className={`hover:bg-white/[0.04] transition-colors ${
                            isProcessing ? 'opacity-50' : ''
                          }`}
                        >
                          {/* 1. Thumbnail + Title + Domain */}
                          <td className="py-2.5 pl-3 pr-2 max-w-[215px]">
                            <div className="flex items-center gap-2">
                              <a
                                href={`/items/${item.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-10 h-7 rounded-[2px] border border-white/[0.14] bg-[#16161b] overflow-hidden shrink-0 block"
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
                                <div className="flex items-center gap-1">
                                  <a
                                    href={`/items/${item.id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-bold text-[13px] text-white hover:text-[#ff7a45] transition-colors truncate"
                                    title={item.title}
                                  >
                                    {item.title}
                                  </a>
                                  {siteHealth?.status === 'down' && (
                                    <span
                                      className="inline-flex items-center px-1 py-0.5 rounded-[2px] text-[9.5px] font-bold bg-rose-500/20 text-rose-200 border border-rose-500/40 shrink-0"
                                      title={siteHealth.error || '접속 불가'}
                                    >
                                      접속불가
                                    </span>
                                  )}
                                  {siteHealth?.hasBadge && (
                                    <span
                                      className="inline-flex items-center px-1 py-0.5 rounded-[2px] text-[9.5px] font-bold bg-amber-500/20 text-amber-200 border border-amber-500/40 shrink-0"
                                      title="EcomStacks 공식 배지/역백링크 확인됨"
                                    >
                                      배지
                                    </span>
                                  )}
                                </div>
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11.5px] text-zinc-400 hover:text-zinc-200 truncate block max-w-[155px]"
                                  title={item.url}
                                >
                                  {cleanDomain}
                                </a>
                              </div>
                            </div>
                          </td>

                          {/* 2. Category Pill */}
                          <td className="py-2.5 px-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setCategoryFilter((prev) =>
                                  prev === item.category ? 'all' : item.category
                                );
                                setCurrentPage(1);
                              }}
                              className={`inline-flex items-center px-2 py-0.5 rounded-[2px] text-[11px] font-semibold border transition-all cursor-pointer hover:brightness-125 ${getCategoryBadgeClass(
                                item.category
                              )} ${
                                categoryFilter === item.category ? 'ring-1 ring-white' : ''
                              }`}
                            >
                              {getCategoryShortLabel(item.category)}
                            </button>
                          </td>

                          {/* 3. Plan Tier */}
                          <td className="py-2.5 px-2 whitespace-nowrap">
                            {(() => {
                              const t = (item.tier || 'standard').toLowerCase();
                              const isSelected = tierFilter === t;
                              const toggleTier = () => {
                                setTierFilter((prev) => (prev === t ? 'all' : t));
                                setCurrentPage(1);
                              };
                              if (t === 'premium') {
                                return (
                                  <button
                                    type="button"
                                    onClick={toggleTier}
                                    className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-[2px] text-[11px] font-bold bg-amber-500/20 text-amber-200 border border-amber-500/40 cursor-pointer ${
                                      isSelected ? 'ring-1 ring-amber-300' : ''
                                    }`}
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
                                    className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-[2px] text-[11px] font-bold bg-[#e85d2a]/20 text-[#ff8b5e] border border-[#e85d2a]/40 cursor-pointer ${
                                      isSelected ? 'ring-1 ring-[#ff7a45]' : ''
                                    }`}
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
                                  className={`inline-flex items-center px-2 py-0.5 rounded-[2px] text-[11px] font-medium bg-white/[0.06] text-zinc-200 border border-white/[0.12] hover:text-white cursor-pointer ${
                                    isSelected ? 'ring-1 ring-white' : ''
                                  }`}
                                >
                                  Standard
                                </button>
                              );
                            })()}
                          </td>

                          {/* 4. Views / Clicks */}
                          <td className="py-2.5 px-2 whitespace-nowrap text-right tabular-nums">
                            <div className="inline-flex items-center gap-1">
                              <span
                                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-[2px] text-[11px] font-bold border ${
                                  views > 0
                                    ? 'bg-white/[0.08] text-zinc-100 border-white/[0.16]'
                                    : 'bg-transparent text-zinc-400 border-white/[0.09]'
                                }`}
                                title={`카드 조회 ${views}회`}
                              >
                                <span className="material-symbols-outlined text-[11px]">visibility</span>
                                {views.toLocaleString()}
                              </span>
                              <span
                                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-[2px] text-[11px] font-bold border ${
                                  clicks > 0
                                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                                    : 'bg-transparent text-zinc-400 border-white/[0.09]'
                                }`}
                                title={`외부 사이트 클릭 ${clicks}회`}
                              >
                                <span className="material-symbols-outlined text-[11px]">north_east</span>
                                {clicks.toLocaleString()}
                              </span>
                            </div>
                          </td>

                          {/* 5. AI / Reviews */}
                          <td className="py-2.5 px-2 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {activeTab === 'approved' && (!aiReady || revCount === 0) ? (
                                <button
                                  type="button"
                                  onClick={() => handleEnrichWithAI(item.id)}
                                  disabled={enrichingId === item.id || processingId === item.id}
                                  title="클릭하여 Gemini AI 상세·심층리뷰·초기리뷰 즉시 생성"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] text-[10.5px] font-bold border bg-amber-500/20 hover:bg-amber-500/35 text-amber-100 border-amber-400/50 disabled:opacity-60 transition-colors cursor-pointer"
                                >
                                  <span
                                    className={`material-symbols-outlined text-[11px] ${
                                      enrichingId === item.id ? 'animate-spin' : ''
                                    }`}
                                  >
                                    {enrichingId === item.id ? 'progress_activity' : 'auto_awesome'}
                                  </span>
                                  {enrichingId === item.id ? '작성중...' : 'AI 작성'}
                                </button>
                              ) : (
                                <span
                                  className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-[2px] text-[10.5px] font-bold border ${
                                    aiReady
                                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                                      : 'bg-amber-500/15 text-amber-200 border-amber-500/35'
                                  }`}
                                >
                                  <span className="material-symbols-outlined text-[11px]">
                                    {aiReady ? 'check_circle' : 'pending'}
                                  </span>
                                  {aiReady ? 'AI' : '대기'}
                                </span>
                              )}
                              <span
                                className={`inline-flex items-center gap-0.5 text-[11.5px] font-bold tabular-nums ${
                                  revCount > 0 ? 'text-[#ff7a45]' : 'text-zinc-400'
                                }`}
                              >
                                <span
                                  className="material-symbols-outlined text-[12px]"
                                  style={{ fontVariationSettings: "'FILL' 1" }}
                                >
                                  star
                                </span>
                                {revCount}
                              </span>
                            </div>
                          </td>

                          {/* 6. Submitter Email */}
                          <td className="py-2.5 px-2 max-w-[140px]">
                            <div className="flex items-center gap-1">
                              <span
                                className={`block truncate text-[11.5px] ${
                                  emailBounceEvent ? 'text-rose-300 font-semibold' : 'text-zinc-300'
                                }`}
                                title={
                                  emailBounceEvent
                                    ? `${item.email} (Resend: ${emailBounceEvent})`
                                    : item.email
                                }
                              >
                                {item.email}
                              </span>
                              {emailBounceEvent && (
                                <span
                                  className="inline-flex items-center px-1 py-0.5 rounded-[2px] text-[9.5px] font-bold bg-rose-500/25 text-rose-200 border border-rose-500/40 shrink-0"
                                  title={`이메일 발송 반송됨 (${emailBounceEvent})`}
                                >
                                  반송
                                </span>
                              )}
                            </div>
                          </td>

                          {/* 7. Created Date */}
                          <td className="py-2.5 px-2 whitespace-nowrap text-[11.5px] text-zinc-300 tabular-nums">
                            {formatDate(item.created_at)}
                          </td>

                          {/* 8. Actions */}
                          <td className="py-2.5 pl-2 pr-3 whitespace-nowrap text-right">
                            <div className="inline-flex items-center justify-end gap-1">
                              <button
                                disabled={isProcessing}
                                onClick={() => setEditingItem(item)}
                                className="inline-flex items-center gap-0.5 px-2 py-1 rounded-[2px] text-[11.5px] font-semibold bg-white/[0.08] hover:bg-white/[0.16] text-zinc-100 border border-white/[0.16] transition-colors cursor-pointer"
                                title="상세 수정"
                              >
                                <span className="material-symbols-outlined text-[13px]">edit</span>
                                <span>수정</span>
                              </button>
                              {activeTab === 'pending' ? (
                                <>
                                  <button
                                    disabled={isProcessing}
                                    onClick={() => handleApprove(item.id)}
                                    className="inline-flex items-center gap-0.5 px-2 py-1 rounded-[2px] text-[11.5px] font-bold bg-white hover:bg-zinc-200 text-black transition-colors cursor-pointer"
                                  >
                                    {isProcessing ? (
                                      <>
                                        <svg className="animate-spin h-3 w-3 text-black" fill="none" viewBox="0 0 24 24">
                                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                        </svg>
                                        <span>AI중</span>
                                      </>
                                    ) : (
                                      <>
                                        <span className="material-symbols-outlined text-[13px]">check</span>
                                        <span>승인</span>
                                      </>
                                    )}
                                  </button>
                                  <button
                                    disabled={isProcessing}
                                    onClick={() => handleReject(item.id)}
                                    className="inline-flex items-center px-1.5 py-1 rounded-[2px] text-[11.5px] bg-rose-500/15 hover:bg-rose-500 text-rose-200 hover:text-white border border-rose-500/35 transition-colors cursor-pointer"
                                    title="거절"
                                  >
                                    <span className="material-symbols-outlined text-[14px]">block</span>
                                  </button>
                                </>
                              ) : activeTab === 'approved' ? (
                                <button
                                  disabled={isProcessing}
                                  onClick={() => handleReject(item.id)}
                                  className="inline-flex items-center gap-0.5 px-2 py-1 rounded-[2px] text-[11.5px] font-semibold bg-rose-500/15 hover:bg-rose-500 text-rose-200 hover:text-white border border-rose-500/35 transition-colors cursor-pointer"
                                  title="비공개 / 거절로 이동"
                                >
                                  <span className="material-symbols-outlined text-[13px]">unpublished</span>
                                  <span>숨김</span>
                                </button>
                              ) : (
                                <button
                                  disabled={isProcessing}
                                  onClick={() => handleApprove(item.id)}
                                  className="inline-flex items-center gap-0.5 px-2 py-1 rounded-[2px] text-[11.5px] font-bold bg-emerald-400 hover:bg-emerald-300 text-black transition-colors cursor-pointer"
                                  title="다시 승인 및 공개"
                                >
                                  <span className="material-symbols-outlined text-[13px]">publish</span>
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
            /* ── Dark Card View ── */
            <div className="grid grid-cols-1 gap-3">
              {paginatedItems.map((item) => {
                const isProcessing = processingId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`bg-[#0e0e11] border border-white/[0.12] hover:border-white/25 rounded-[3px] p-4 flex flex-col sm:flex-row gap-4 items-center justify-between transition-all ${
                      isProcessing ? 'opacity-50' : ''
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row items-center gap-3.5 flex-1 min-w-0 w-full">
                      <div className="w-20 h-12 bg-[#16161b] border border-white/[0.14] rounded-[2px] overflow-hidden shrink-0">
                        <img
                          src={getOptimizedCloudinaryUrl(item.image_url)}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0 w-full text-center sm:text-left">
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                          <h3 className="font-bold text-[15px] text-white truncate">{item.title}</h3>
                          <span
                            className={`px-2 py-0.5 rounded-[2px] text-[11px] font-semibold border ${getCategoryBadgeClass(
                              item.category
                            )}`}
                          >
                            {getCategoryShortLabel(item.category)}
                          </span>
                        </div>
                        <p className="text-[13px] text-zinc-300 truncate mt-0.5">
                          &quot;{item.description}&quot;
                        </p>
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-[12px] text-zinc-300 mt-1.5">
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-[#ff7a45] truncate max-w-[200px]"
                          >
                            {item.url.replace(/^https?:\/\//, '')}
                          </a>
                          <span className="truncate max-w-[180px] text-zinc-400">{item.email}</span>
                          <span className="text-zinc-400 tabular-nums">{formatDate(item.created_at)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        disabled={isProcessing}
                        onClick={() => setEditingItem(item)}
                        className="bg-white/[0.08] hover:bg-white/[0.16] border border-white/[0.16] text-zinc-100 rounded-[2px] text-[12.5px] font-semibold px-3 py-1.5 cursor-pointer"
                      >
                        수정
                      </button>
                      {activeTab === 'pending' ? (
                        <>
                          <button
                            disabled={isProcessing}
                            onClick={() => handleApprove(item.id)}
                            className="bg-white hover:bg-zinc-200 text-black font-bold rounded-[2px] text-[12.5px] px-3 py-1.5 cursor-pointer"
                          >
                            {isProcessing ? 'AI 작성중...' : '승인'}
                          </button>
                          <button
                            disabled={isProcessing}
                            onClick={() => handleReject(item.id)}
                            className="bg-rose-500/20 hover:bg-rose-500 text-rose-200 hover:text-white border border-rose-500/40 rounded-[2px] text-[12.5px] font-semibold px-3 py-1.5 cursor-pointer"
                          >
                            거절
                          </button>
                        </>
                      ) : activeTab === 'approved' ? (
                        <button
                          disabled={isProcessing}
                          onClick={() => handleReject(item.id)}
                          className="bg-rose-500/15 hover:bg-rose-500 text-rose-200 hover:text-white border border-rose-500/35 rounded-[2px] text-[12.5px] font-semibold px-3 py-1.5 cursor-pointer"
                        >
                          숨김
                        </button>
                      ) : (
                        <button
                          disabled={isProcessing}
                          onClick={() => handleApprove(item.id)}
                          className="bg-emerald-400 hover:bg-emerald-300 text-black font-bold rounded-[2px] text-[12.5px] px-3 py-1.5 cursor-pointer"
                        >
                          복구
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex flex-wrap justify-between items-center bg-[#0e0e11] border border-white/[0.12] rounded-[3px] px-4 py-3 mt-4 gap-3">
              <span className="text-[12.5px] font-medium text-zinc-200 flex items-center gap-1.5 tabular-nums">
                <span className="material-symbols-outlined text-[16px] text-[#ff7a45]">analytics</span>
                총 {totalItems}개 중 {(currentPage - 1) * itemsPerPage + 1}~
                {Math.min(currentPage * itemsPerPage, totalItems)}개 표시
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(1)}
                  className="w-8 h-8 rounded-[2px] border border-white/[0.16] flex items-center justify-center text-zinc-200 hover:bg-white hover:text-black disabled:opacity-25 transition-colors cursor-pointer"
                  title="첫 페이지"
                >
                  <span className="material-symbols-outlined text-[16px]">keyboard_double_arrow_left</span>
                </button>
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  className="w-8 h-8 rounded-[2px] border border-white/[0.16] flex items-center justify-center text-zinc-200 hover:bg-white hover:text-black disabled:opacity-25 transition-colors cursor-pointer"
                  title="이전 페이지"
                >
                  <span className="material-symbols-outlined text-[16px]">chevron_left</span>
                </button>

                <span className="text-[13px] font-bold text-white px-3 select-none tabular-nums">
                  {currentPage} / {totalPages}
                </span>

                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  className="w-8 h-8 rounded-[2px] border border-white/[0.16] flex items-center justify-center text-zinc-200 hover:bg-white hover:text-black disabled:opacity-25 transition-colors cursor-pointer"
                  title="다음 페이지"
                >
                  <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                </button>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(totalPages)}
                  className="w-8 h-8 rounded-[2px] border border-white/[0.16] flex items-center justify-center text-zinc-200 hover:bg-white hover:text-black disabled:opacity-25 transition-colors cursor-pointer"
                  title="마지막 페이지"
                >
                  <span className="material-symbols-outlined text-[16px]">keyboard_double_arrow_right</span>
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
            setPendingItems((prev) =>
              prev.map((item) => (item.id === updatedItem.id ? { ...item, ...updatedItem } : item))
            );
            setApprovedItems((prev) =>
              prev.map((item) => (item.id === updatedItem.id ? { ...item, ...updatedItem } : item))
            );
            setRejectedItems((prev) =>
              prev.map((item) => (item.id === updatedItem.id ? { ...item, ...updatedItem } : item))
            );
            setEditingItem(null);
            setSuccess('Tool listing details manually updated successfully!');
            setTimeout(() => setSuccess(null), 3000);
          }}
        />
      )}
    </div>
  );
}
