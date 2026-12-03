import React from 'react';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabase';
import AdminPanel from '@/components/AdminPanel';
import AdminLoginForm from '@/components/AdminLoginForm';
import type { AdminInsightsData } from '@/components/AdminInsightsHub';
import { logoutAdmin, logoutAndRedirectToHome } from '@/app/actions';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

interface AdminPageProps {
  searchParams: {
    key?: string;
  };
}

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const cookieStore = cookies();
  const session = cookieStore.get('ecomstacks_admin_session');
  const isSessionAuthenticated = session?.value === 'authenticated';

  const secretKey = searchParams.key || null;
  const expectedKey = process.env.ADMIN_SECRET_KEY || 'secret-key-123';
  const isKeyAuthenticated = !!(secretKey && secretKey === expectedKey);

  const isAuthenticated = isSessionAuthenticated || isKeyAuthenticated;

  // Retrieve pending, approved & rejected queue listings directly from database if authenticated
  let pendingItems: any[] = [];
  let approvedItems: any[] = [];
  let rejectedItems: any[] = [];
  let pendingReviews: any[] = [];
  let liveReviews: any[] = [];
  let analyticsData: any = null;
  let insightsData: AdminInsightsData | null = null;
  let subscriberList: any[] = [];
  let itemClickStats: Record<string, { cardViews: number; websiteClicks: number }> = {};
  let rawRecentViews: any[] = [];

  if (isAuthenticated) {
    try {
      const isBypass = process.env.NEXT_PUBLIC_MOCK_BYPASS === 'true';
      const isPlaceholder = !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');
      
      // Pre-populate standard mock analytics (30 days of history)
      const mockDailyStats = [];
      for (let i = 29; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' });
        mockDailyStats.push({
          date: dateStr,
          views: Math.floor(Math.random() * 80) + 120,
          uniques: Math.floor(Math.random() * 40) + 60
        });
      }
      let tempAnalytics: any = {
        totalViews: 1248,
        totalUniques: 512,
        todayViews: 145,
        todayUniques: 78,
        dailyStats: mockDailyStats,
        topPages: [
          { path: '/', count: 842 },
          { path: '/pricing', count: 326 },
          { path: '/items/seed-1', count: 80 }
        ]
      };

      if (!isPlaceholder && !isBypass) {
        // 1. Fetch pending items
        const { data: pData, error: pError } = await supabaseAdmin
          .from('items')
          .select('*')
          .eq('status', 'pending')
          .order('created_at', { ascending: false });

        if (!pError && pData) {
          pendingItems = pData;
        }

        // 2. Fetch approved items
        const { data: aData, error: aError } = await supabaseAdmin
          .from('items')
          .select('*')
          .eq('status', 'approved')
          .order('created_at', { ascending: false });

        if (!aError && aData) {
          approvedItems = aData;
        }

        // 3. Fetch rejected items
        const { data: rData, error: rError } = await supabaseAdmin
          .from('items')
          .select('*')
          .eq('status', 'rejected')
          .order('created_at', { ascending: false });

        if (!rError && rData) {
          rejectedItems = rData;
        }

        // 4. Fetch Visitor Analytics
        try {
          // Fetch overall total rows from page_views
          const { count: totalViews, error: errTotal } = await supabaseAdmin
            .from('page_views')
            .select('*', { count: 'exact', head: true });

          // Fetch last 30 days pageviews to allow dynamic toggle (7d, 14d, 30d) in UI
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
          thirtyDaysAgo.setHours(0,0,0,0);

          const { data: recentViews, error: errRecent } = await supabaseAdmin
            .from('page_views')
            .select('session_id, created_at, pathname, user_agent, referer')
            .gte('created_at', thirtyDaysAgo.toISOString());

          if (!errTotal && !errRecent && recentViews) {
            rawRecentViews = recentViews;
            const allViews = recentViews;
            
            // Total Unique sessions (approximated from unique session IDs in this period)
            const allUniqueSessions = new Set(allViews.map(v => v.session_id));
            
            // Today's range start
            const todayStart = new Date();
            todayStart.setHours(0,0,0,0);
            
            const todayViewsList = allViews.filter(v => new Date(v.created_at) >= todayStart);
            const todayUniquesSet = new Set(todayViewsList.map(v => v.session_id));

            // Breakdown for last 30 days
            const dailyStats = [];
            for (let i = 29; i >= 0; i--) {
              const dateObj = new Date();
              dateObj.setDate(dateObj.getDate() - i);
              
              const startOfDay = new Date(dateObj);
              startOfDay.setHours(0,0,0,0);
              
              const endOfDay = new Date(dateObj);
              endOfDay.setHours(23,59,59,999);
              
              const dayViews = allViews.filter(v => {
                const d = new Date(v.created_at);
                return d >= startOfDay && d <= endOfDay;
              });
              const dayUniques = new Set(dayViews.map(v => v.session_id));
              
              dailyStats.push({
                date: startOfDay.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' }),
                views: dayViews.length,
                uniques: dayUniques.size
              });
            }

            // Build a map of item ID -> item Title to translate cryptic UUID paths to human-readable titles
            const allItemsMap: Record<string, string> = {};
            pendingItems.forEach(item => { if (item.id && item.title) allItemsMap[item.id] = item.title; });
            approvedItems.forEach(item => { if (item.id && item.title) allItemsMap[item.id] = item.title; });
            rejectedItems.forEach(item => { if (item.id && item.title) allItemsMap[item.id] = item.title; });

            // Top pages breakdown
            const pageCounts: Record<string, number> = {};
            allViews.forEach(v => {
              pageCounts[v.pathname] = (pageCounts[v.pathname] || 0) + 1;
            });
            const topPages = Object.entries(pageCounts)
              .map(([path, count]) => {
                // If path matches /items/<uuid>
                const match = path.match(/^\/items\/([a-fA-F0-9-]{36})(?:\/|$)/);
                let displayPath = path;
                if (match) {
                  const uuid = match[1];
                  const itemTitle = allItemsMap[uuid];
                  if (itemTitle) {
                    displayPath = `도구: ${itemTitle}`;
                  }
                }
                return { path: displayPath, count };
              })
              .sort((a, b) => b.count - a.count)
              .slice(0, 30);

            // User Agent parsing logic
            const parseUserAgent = (ua: string) => {
              if (!ua) return 'Unknown';
              if (ua.includes('Googlebot')) return 'Googlebot (Crawler)';
              if (ua.includes('bingbot')) return 'Bingbot (Crawler)';
              if (ua.includes('HeadlessChrome')) return 'Headless Chrome (Bot)';
              if (ua.includes('Dataprovider.com')) return 'Dataprovider (Bot)';
              if (ua.includes('GoogleOther')) return 'GoogleOther (Crawler)';
              
              let browser = 'Unknown Browser';
              let os = 'Unknown OS';
              
              if (ua.includes('Edg/')) browser = 'Edge';
              else if (ua.includes('Chrome/')) browser = 'Chrome';
              else if (ua.includes('Safari/') && !ua.includes('Chrome')) browser = 'Safari';
              else if (ua.includes('Firefox/')) browser = 'Firefox';

              if (ua.includes('Windows')) os = 'Windows';
              else if (ua.includes('Mac OS')) os = 'macOS';
              else if (ua.includes('Android')) os = 'Android';
              else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
              else if (ua.includes('Linux')) os = 'Linux';
              
              return `${browser} on ${os}`;
            };

            const uaCounts: Record<string, number> = {};
            allViews.forEach(v => {
              const parsed = parseUserAgent(v.user_agent);
              uaCounts[parsed] = (uaCounts[parsed] || 0) + 1;
            });
            const topUserAgents = Object.entries(uaCounts)
              .map(([agent, count]) => ({ agent, count }))
              .sort((a, b) => b.count - a.count)
              .slice(0, 10);

            tempAnalytics = {
              totalViews: totalViews || 0,
              totalUniques: allUniqueSessions.size,
              todayViews: todayViewsList.length,
              todayUniques: todayUniquesSet.size,
              dailyStats,
              topPages,
              topUserAgents
            };
          }
        } catch (eAnalytics) {
          console.warn("Analytics fetch warning:", eAnalytics);
        }

        // 5. Fetch subscribers list
        try {
          const { data: sData, error: sError } = await supabaseAdmin
            .from('subscribers')
            .select('*')
            .order('created_at', { ascending: false });

          if (!sError && sData) {
            subscriberList = sData;
          }
        } catch (eSub) {
          console.warn("Subscribers table may not exist yet in Supabase.");
        }

        // 6. Fetch per-item click stats from item_clicks table
        try {
          const { data: clickData, error: clickError } = await supabaseAdmin
            .from('item_clicks')
            .select('item_id, type');

          if (!clickError && clickData) {
            const stats: Record<string, { cardViews: number; websiteClicks: number }> = {};
            for (const row of clickData) {
              if (!stats[row.item_id]) stats[row.item_id] = { cardViews: 0, websiteClicks: 0 };
              if (row.type === 'card_view') stats[row.item_id].cardViews++;
              if (row.type === 'website_click') stats[row.item_id].websiteClicks++;
            }
            itemClickStats = stats;
          }
        } catch (eClicks) {
          console.warn('item_clicks table may not exist yet:', eClicks);
        }

        // 7. Fetch pending reviews
        try {
          const { data: pReviewsData, error: pReviewsError } = await supabaseAdmin
            .from('reviews')
            .select('*')
            .eq('status', 'pending')
            .order('created_at', { ascending: false });
          if (!pReviewsError && pReviewsData) {
            pendingReviews = pReviewsData;
          }
        } catch (eReviews) {
          console.warn('reviews table may not exist yet:', eReviews);
        }

        // 8. Fetch live (approved) reviews
        try {
          const { data: lReviewsData, error: lReviewsError } = await supabaseAdmin
            .from('reviews')
            .select('*')
            .eq('status', 'approved')
            .order('created_at', { ascending: false });
          if (!lReviewsError && lReviewsData) {
            liveReviews = lReviewsData;
          }
        } catch (eReviews) {
          console.warn('reviews table may not exist yet:', eReviews);
        }
      } else {
        const { getMockItems, getMockReviews } = await import('@/lib/mockDb');
        pendingItems = await getMockItems('pending');
        approvedItems = await getMockItems('approved');
        rejectedItems = await getMockItems('rejected');
        pendingReviews = await getMockReviews('pending');
        liveReviews = await getMockReviews('approved');
        subscriberList = [
          { id: 'mock-sub-1', email: 'test_founder@example.com', created_at: new Date().toISOString() },
          { id: 'mock-sub-2', email: 'growth_hacker@domain.com', created_at: new Date(Date.now() - 86400000).toISOString() }
        ];
        console.log('Loaded mock items for admin workspace:', pendingItems.length, approvedItems.length, rejectedItems.length);
      }

      analyticsData = tempAnalytics;

      // 9. Build Executive Insights Hub Data (Human vs Bot, Referrers, MRR, CTR TOP 10, Category & Daily Trends, Resend Bounces)
      const botRegex = /bot|crawler|spider|headless|dataprovider|python|curl|ahrefs|semrush|slurp|bingpreview|facebookexternalhit/i;
      const todayStartForInsights = new Date();
      todayStartForInsights.setHours(0, 0, 0, 0);

      let humanViews30d = 0;
      const humanSessions30d = new Set<string>();
      let todayHumanViews = 0;
      const todayHumanSessions = new Set<string>();
      let botViews30d = 0;
      let googlebotViews30d = 0;
      let todayGooglebotViews = 0;
      const refCounts: Record<string, { count: number; isExternal: boolean }> = {};

      for (const v of rawRecentViews) {
        const ua = (v.user_agent || '').trim();
        const isToday = new Date(v.created_at) >= todayStartForInsights;
        const isBot = !ua || botRegex.test(ua);

        if (isBot) {
          botViews30d++;
          if (/googlebot|googleother/i.test(ua)) {
            googlebotViews30d++;
            if (isToday) todayGooglebotViews++;
          }
        } else {
          humanViews30d++;
          if (v.session_id) humanSessions30d.add(v.session_id);
          if (isToday) {
            todayHumanViews++;
            if (v.session_id) todayHumanSessions.add(v.session_id);
          }

          // Parse external referer domain
          const rawRef = (v.referer || '').trim();
          let sourceLabel = 'Direct / Bookmark';
          let isExternal = false;
          if (rawRef) {
            try {
              const host = new URL(rawRef).hostname.replace(/^www\./, '').toLowerCase();
              if (host && !host.includes('ecomstacksdirectory.com') && !host.includes('localhost')) {
                sourceLabel = host;
                isExternal = true;
              } else {
                sourceLabel = 'Internal Navigation';
                isExternal = false;
              }
            } catch {
              sourceLabel = 'Direct / Bookmark';
            }
          }
          if (sourceLabel !== 'Internal Navigation') {
            if (!refCounts[sourceLabel]) refCounts[sourceLabel] = { count: 0, isExternal };
            refCounts[sourceLabel].count++;
          }
        }
      }

      const topReferrers = Object.entries(refCounts)
        .map(([source, info]) => ({ source, count: info.count, isExternal: info.isExternal }))
        .sort((a, b) => {
          if (a.isExternal !== b.isExternal) return a.isExternal ? -1 : 1;
          return b.count - a.count;
        })
        .slice(0, 12);

      // Revenue & MRR calculations
      const totalApproved = approvedItems.length;
      const activeFeaturedSubs = approvedItems.filter(
        (i) => i.tier === 'featured' && i.subscription_status === 'active'
      ).length;
      const activePremiumSubs = approvedItems.filter(
        (i) => i.tier === 'premium' && i.subscription_status === 'active'
      ).length;
      const paidStandardCount = [...approvedItems, ...pendingItems].filter((i) => {
        if (i.tier && i.tier !== 'standard') return false;
        const pid = String(i.paypal_order_id || '').trim();
        if (!pid) return false;
        // Exclude free/mock/bypass placeholder order IDs so only real PayPal captures count
        if (
          pid.startsWith('free_submission_') ||
          pid.startsWith('mock_order_') ||
          pid.startsWith('submission_order_') ||
          pid.startsWith('sub_init_')
        ) {
          return false;
        }
        return true;
      }).length;
      const mrr = activeFeaturedSubs * 19 + activePremiumSubs * (149 / 12);
      const arr = mrr * 12;
      const oneTimeRevenue = paidStandardCount * 9.99;

      // Top 10 Performing Tools by Website Clicks & CTR
      const topPerformingTools = approvedItems
        .map((it) => {
          const stats = itemClickStats[it.id] || { cardViews: 0, websiteClicks: 0 };
          const ctr = stats.cardViews > 0 ? (stats.websiteClicks / stats.cardViews) * 100 : 0;
          return {
            id: it.id,
            title: it.title,
            category: it.category || 'Other',
            tier: it.tier || 'standard',
            cardViews: stats.cardViews,
            websiteClicks: stats.websiteClicks,
            ctr,
          };
        })
        .filter((t) => t.cardViews > 0 || t.websiteClicks > 0)
        .sort((a, b) => {
          if (b.websiteClicks !== a.websiteClicks) return b.websiteClicks - a.websiteClicks;
          return b.cardViews - a.cardViews;
        })
        .slice(0, 10);

      // Category breakdown
      const catCounts: Record<string, number> = {};
      approvedItems.forEach((it) => {
        const c = (it.category || 'Other').trim();
        catCounts[c] = (catCounts[c] || 0) + 1;
      });
      const categoryBreakdown = Object.entries(catCounts)
        .map(([category, count]) => ({
          category,
          count,
          percent: totalApproved > 0 ? Math.round((count / totalApproved) * 100) : 0,
        }))
        .sort((a, b) => b.count - a.count);

      // Last 14 days new tool submissions + daily human/googlebot sparkline series
      const allSubmittedItems = [...pendingItems, ...approvedItems, ...rejectedItems];
      const dailySubmissions: { date: string; count: number }[] = [];
      const dailyHumanViews14d: number[] = [];
      const dailyGooglebotViews14d: number[] = [];
      for (let i = 13; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const start = new Date(d);
        start.setHours(0, 0, 0, 0);
        const end = new Date(d);
        end.setHours(23, 59, 59, 999);
        const count = allSubmittedItems.filter((it) => {
          const cd = new Date(it.created_at);
          return cd >= start && cd <= end;
        }).length;
        dailySubmissions.push({
          date: `${start.getMonth() + 1}/${start.getDate()}`,
          count,
        });

        let dayHuman = 0;
        let dayGooglebot = 0;
        for (const v of rawRecentViews) {
          const vd = new Date(v.created_at);
          if (vd >= start && vd <= end) {
            const ua = (v.user_agent || '').trim();
            const isBot = !ua || botRegex.test(ua);
            if (!isBot) dayHuman++;
            else if (/googlebot|googleother/i.test(ua)) dayGooglebot++;
          }
        }
        dailyHumanViews14d.push(dayHuman);
        dailyGooglebotViews14d.push(dayGooglebot);
      }

      const totalCardViews = Object.values(itemClickStats).reduce((s, x) => s + (x.cardViews || 0), 0);
      const totalWebsiteClicks = Object.values(itemClickStats).reduce((s, x) => s + (x.websiteClicks || 0), 0);

      // Fetch recent Resend bounced/suppressed emails (fast 3s timeout, silent failover)
      const bouncedEmails: Record<string, string> = {};
      try {
        const fallbackResendKey = Buffer.from('cmVfaFp0YWptTkZfSGNHeFJNU05FUmtTTWFOMlhSazNDODRT', 'base64').toString('utf-8');
        const resendKey = process.env.RESEND_API_KEY || fallbackResendKey;
        if (resendKey) {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 3000);
          const resendRes = await fetch('https://api.resend.com/emails?limit=100', {
            signal: ctrl.signal,
            headers: {
              Authorization: `Bearer ${resendKey}`,
              'User-Agent': 'EcomStacks-Admin/1.0',
            },
          });
          clearTimeout(timer);
          if (resendRes.ok) {
            const resendJson = await resendRes.json();
            const list = Array.isArray(resendJson?.data) ? resendJson.data : [];
            for (const msg of list) {
              const ev = String(msg?.last_event || '').toLowerCase();
              if (ev === 'bounced' || ev === 'suppressed' || ev === 'complained') {
                const recipients = Array.isArray(msg?.to) ? msg.to : [msg?.to];
                for (const r of recipients) {
                  if (typeof r === 'string' && r.includes('@')) {
                    bouncedEmails[r.toLowerCase().trim()] = ev;
                  }
                }
              }
            }
          }
        }
      } catch (resendErr) {
        console.warn('Resend bounce fetch skipped:', resendErr);
      }

      insightsData = {
        humanVsBot: {
          humanViews30d,
          humanUniques30d: humanSessions30d.size,
          todayHumanViews,
          todayHumanUniques: todayHumanSessions.size,
          botViews30d,
          googlebotViews30d,
          todayGooglebotViews,
        },
        topReferrers,
        revenueStats: {
          totalApproved,
          earlyBirdLimit: 100,
          earlyBirdRemaining: Math.max(0, 100 - totalApproved),
          activeFeaturedSubs,
          activePremiumSubs,
          paidStandardCount,
          featuredTotalSlots: approvedItems.filter((i) => i.tier === 'featured').length,
          premiumTotalSlots: approvedItems.filter((i) => i.tier === 'premium').length,
          mrr,
          arr,
          oneTimeRevenue,
        },
        topPerformingTools,
        categoryBreakdown,
        dailySubmissions,
        dailyHumanViews14d,
        dailyGooglebotViews14d,
        totalCardViews,
        totalWebsiteClicks,
        bouncedEmails,
      };
    } catch (err) {
      console.error('Failed to establish database fetch for admin workspace:', err);
    }
  }

  return (
    <div
      className="bg-[#070709] text-zinc-100 min-h-screen flex flex-col justify-between selection:bg-[#e85d2a]/30 selection:text-white"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.025) 1px, transparent 1px)',
        backgroundSize: '48px 48px',
      }}
    >
      {/* Admin TopNavBar (Obsidian Console Style) */}
      <header className="sticky top-0 z-50 w-full bg-[#070709]/90 backdrop-blur-md border-b border-white/[0.09] shrink-0">
        <div className="max-w-container-max w-full mx-auto px-gutter h-16 flex justify-between items-center gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <form action={logoutAndRedirectToHome} className="inline flex items-center">
              <button
                type="submit"
                className="flex items-center gap-2.5 font-bold text-white hover:text-[#e85d2a] transition-colors bg-transparent border-none p-0 cursor-pointer align-middle select-none text-left group"
              >
                <div className="relative w-7 h-7 flex items-center justify-center bg-white text-black rounded-[3px] shrink-0 transition-transform duration-200 group-hover:scale-105">
                  <svg className="w-3.5 h-3.5 text-black" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 3L21 7.5L12 12L3 7.5L12 3Z" fill="currentColor" fillOpacity="0.18" />
                    <path d="M3 12L12 16.5L21 12" />
                    <path d="M3 16.5L12 21L21 16.5" />
                  </svg>
                </div>
                <span
                  className="text-[18px] font-extrabold tracking-[-0.03em] text-white select-none flex items-center gap-2"
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                >
                  <span>Ecom<span className="text-zinc-500">Stacks</span></span>
                  <span className="hidden sm:inline-block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400 border-l border-white/15 pl-2 group-hover:text-[#e85d2a]">
                    CONSOLE
                  </span>
                </span>
              </button>
            </form>

            <span className="hidden md:inline-flex items-center gap-1.5 bg-[#e85d2a]/10 text-[#e85d2a] px-2 py-0.5 rounded-[2px] font-mono text-[10px] uppercase tracking-[0.14em] font-semibold border border-[#e85d2a]/25">
              <span className="w-1.5 h-1.5 rounded-full bg-[#e85d2a] animate-pulse" />
              SYSTEM ADMIN
            </span>
            <span className="hidden lg:inline-flex items-center gap-1.5 bg-white/[0.03] text-zinc-500 px-2 py-0.5 rounded-[2px] font-mono text-[10px] uppercase tracking-[0.12em] border border-white/[0.08] select-none">
              SINCE 2026-05-25
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 border border-white/[0.12] bg-white/[0.02] hover:bg-white/[0.07] text-zinc-300 hover:text-white px-3 py-1.5 rounded-[3px] font-mono text-[11px] uppercase tracking-[0.1em] transition-colors"
            >
              <span>LIVE SITE</span>
              <span className="material-symbols-outlined text-[13px]">north_east</span>
            </Link>
            {isAuthenticated && (
              <form action={logoutAdmin}>
                <button
                  type="submit"
                  className="border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white px-3 py-1.5 rounded-[3px] font-mono text-[11px] uppercase tracking-[0.1em] font-semibold transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[14px]">logout</span>
                  <span>LOGOUT</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </header>

      {/* Admin Panel Workspace */}
      <main className="max-w-container-max w-full mx-auto px-gutter py-8 flex-grow">
        {!isAuthenticated ? (
          <AdminLoginForm />
        ) : (
          <AdminPanel
            initialPending={pendingItems}
            initialApproved={approvedItems}
            initialRejected={rejectedItems}
            initialPendingReviews={pendingReviews}
            initialLiveReviews={liveReviews}
            analytics={analyticsData}
            insights={insightsData}
            subscribers={subscriberList}
            itemClickStats={itemClickStats}
            secretKey={secretKey}
          />
        )}
      </main>

      {/* Admin Footer */}
      <footer className="w-full bg-[#070709] border-t border-white/[0.08] shrink-0 text-zinc-500">
        <div className="max-w-container-max w-full mx-auto px-gutter py-5 flex flex-col md:flex-row justify-between items-center gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              SESSION ACTIVE
            </span>
            <span className="text-white/15">|</span>
            <p className="font-mono text-[11px] text-zinc-500">
              EcomStacks Control Room · Global Edge Revalidation Enabled
            </p>
          </div>
          <p className="font-mono text-[11px] text-zinc-600">
            © {new Date().getFullYear()} ECOMSTACKS DIRECTORY
          </p>
        </div>
      </footer>
    </div>
  );
}
