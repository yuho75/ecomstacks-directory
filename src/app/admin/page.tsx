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
  let rawAllViews: any[] = [];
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

      const websiteClickTimestamps: string[] = [];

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

        // 4. Fetch ALL Visitor Analytics (paginated in 1,000-row chunks for exact cumulative & 30d KST stats)
        try {
          const allFetchedViews: any[] = [];
          const PAGE_SIZE = 1000;
          const MAX_PAGES = 20;
          for (let pageIdx = 0; pageIdx < MAX_PAGES; pageIdx++) {
            const from = pageIdx * PAGE_SIZE;
            const to = from + PAGE_SIZE - 1;
            const { data: chunk, error: chunkErr } = await supabaseAdmin
              .from('page_views')
              .select('session_id, created_at, pathname, user_agent, referer')
              .order('created_at', { ascending: true })
              .range(from, to);
            if (chunkErr || !chunk || chunk.length === 0) break;
            allFetchedViews.push(...chunk);
            if (chunk.length < PAGE_SIZE) break;
          }

          if (allFetchedViews.length > 0) {
            rawAllViews = allFetchedViews;
            const KST_MS = 9 * 60 * 60 * 1000;
            const toKstKey = (d: Date) => {
              const k = new Date(d.getTime() + KST_MS);
              return `${k.getUTCFullYear()}-${String(k.getUTCMonth() + 1).padStart(2, '0')}-${String(k.getUTCDate()).padStart(2, '0')}`;
            };
            const toKstLabel = (key: string) => {
              const [, m, d] = key.split('-');
              return `${Number(m)}월 ${Number(d)}일`;
            };

            const now = new Date();
            const todayKstKey = toKstKey(now);

            // Exact 30-day KST window (29 days ago .. today = 30 calendar days, matching 30D graph)
            const last30Keys = new Set<string>();
            for (let i = 29; i >= 0; i--) {
              const d = new Date(now.getTime() - i * 86400000);
              last30Keys.add(toKstKey(d));
            }

            rawRecentViews = allFetchedViews.filter((v) =>
              last30Keys.has(toKstKey(new Date(v.created_at)))
            );

            const botRegexLocal =
              /bot|crawler|spider|headless|dataprovider|python|curl|ahrefs|semrush|slurp|bingpreview|facebookexternalhit/i;

            // Build daily buckets across full history (from earliest record or at least 30 days ago)
            const earliestDate = new Date(allFetchedViews[0].created_at);
            const thirtyStart = new Date(now.getTime() - 29 * 86400000);
            const startDay = earliestDate < thirtyStart ? earliestDate : thirtyStart;

            const allDayMap: Record<string, { views: number; sessions: Set<string> }> = {};
            const humanDayMap: Record<string, { views: number; sessions: Set<string> }> = {};

            for (const v of allFetchedViews) {
              const key = toKstKey(new Date(v.created_at));
              if (!allDayMap[key]) allDayMap[key] = { views: 0, sessions: new Set() };
              allDayMap[key].views++;
              if (v.session_id) allDayMap[key].sessions.add(v.session_id);

              const ua = (v.user_agent || '').trim();
              const isBot = !ua || botRegexLocal.test(ua);
              if (!isBot) {
                if (!humanDayMap[key]) humanDayMap[key] = { views: 0, sessions: new Set() };
                humanDayMap[key].views++;
                if (v.session_id) humanDayMap[key].sessions.add(v.session_id);
              }
            }

            const dailyStats: { date: string; rawDate: number; views: number; uniques: number }[] = [];
            const dailyStatsHuman: { date: string; rawDate: number; views: number; uniques: number }[] = [];

            const startKstMidnight = new Date(`${toKstKey(startDay)}T00:00:00+09:00`);
            const endKstMidnight = new Date(`${todayKstKey}T00:00:00+09:00`);
            for (
              let cursor = startKstMidnight.getTime();
              cursor <= endKstMidnight.getTime();
              cursor += 86400000
            ) {
              const key = toKstKey(new Date(cursor));
              const label = toKstLabel(key);
              const allBucket = allDayMap[key];
              const humanBucket = humanDayMap[key];

              dailyStats.push({
                date: label,
                rawDate: cursor,
                views: allBucket ? allBucket.views : 0,
                uniques: allBucket ? allBucket.sessions.size : 0,
              });
              dailyStatsHuman.push({
                date: label,
                rawDate: cursor,
                views: humanBucket ? humanBucket.views : 0,
                uniques: humanBucket ? humanBucket.sessions.size : 0,
              });
            }

            const allUniqueSessions = new Set(allFetchedViews.map((v) => v.session_id).filter(Boolean));
            const todayAllBucket = allDayMap[todayKstKey];

            // Build item ID -> Title map
            const allItemsMap: Record<string, string> = {};
            pendingItems.forEach((item) => { if (item.id && item.title) allItemsMap[item.id] = item.title; });
            approvedItems.forEach((item) => { if (item.id && item.title) allItemsMap[item.id] = item.title; });
            rejectedItems.forEach((item) => { if (item.id && item.title) allItemsMap[item.id] = item.title; });

            // Top pages breakdown (last 30d)
            const pageCounts: Record<string, number> = {};
            rawRecentViews.forEach((v) => {
              pageCounts[v.pathname] = (pageCounts[v.pathname] || 0) + 1;
            });
            const topPages = Object.entries(pageCounts)
              .map(([path, count]) => {
                const match = path.match(/^\/items\/([a-fA-F0-9-]{36})(?:\/|$)/);
                let displayPath = path;
                if (match) {
                  const itemTitle = allItemsMap[match[1]];
                  if (itemTitle) displayPath = `도구: ${itemTitle}`;
                }
                return { path: displayPath, count };
              })
              .sort((a, b) => b.count - a.count)
              .slice(0, 30);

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
            rawRecentViews.forEach((v) => {
              const parsed = parseUserAgent(v.user_agent);
              uaCounts[parsed] = (uaCounts[parsed] || 0) + 1;
            });
            const topUserAgents = Object.entries(uaCounts)
              .map(([agent, count]) => ({ agent, count }))
              .sort((a, b) => b.count - a.count)
              .slice(0, 10);

            tempAnalytics = {
              totalViews: allFetchedViews.length,
              totalUniques: allUniqueSessions.size,
              todayViews: todayAllBucket ? todayAllBucket.views : 0,
              todayUniques: todayAllBucket ? todayAllBucket.sessions.size : 0,
              dailyStats,
              dailyStatsHuman,
              topPages,
              topUserAgents,
            };
          }
        } catch (eAnalytics) {
          console.warn('Analytics fetch warning:', eAnalytics);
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
          console.warn('Subscribers table may not exist yet in Supabase.');
        }

        // 6. Fetch ALL per-item click stats from item_clicks table (paginated so never truncated at 1,000)
        try {
          const stats: Record<string, { cardViews: number; websiteClicks: number }> = {};
          const CLICK_PAGE_SIZE = 1000;
          for (let pageIdx = 0; pageIdx < 20; pageIdx++) {
            const from = pageIdx * CLICK_PAGE_SIZE;
            const to = from + CLICK_PAGE_SIZE - 1;
            const { data: clickData, error: clickError } = await supabaseAdmin
              .from('item_clicks')
              .select('item_id, type, created_at')
              .range(from, to);

            if (clickError || !clickData || clickData.length === 0) break;
            for (const row of clickData) {
              if (!stats[row.item_id]) stats[row.item_id] = { cardViews: 0, websiteClicks: 0 };
              if (row.type === 'card_view') stats[row.item_id].cardViews++;
              if (row.type === 'website_click') {
                stats[row.item_id].websiteClicks++;
                if (row.created_at) websiteClickTimestamps.push(row.created_at);
              }
            }
            if (clickData.length < CLICK_PAGE_SIZE) break;
          }
          itemClickStats = stats;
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

      // 9. Build Executive Insights Hub Data (Exact KST-aligned Pure Human & All-Time Cumulative Metrics)
      const botRegex = /bot|crawler|spider|headless|dataprovider|python|curl|ahrefs|semrush|slurp|bingpreview|facebookexternalhit/i;
      const KST_MS_INSIGHTS = 9 * 60 * 60 * 1000;
      const toKstKeyInsights = (d: Date) => {
        const k = new Date(d.getTime() + KST_MS_INSIGHTS);
        return `${k.getUTCFullYear()}-${String(k.getUTCMonth() + 1).padStart(2, '0')}-${String(k.getUTCDate()).padStart(2, '0')}`;
      };
      const todayKstKeyInsights = toKstKeyInsights(new Date());

      // All-time cumulative pure human visitors/views & cumulative Googlebot/other bot crawls
      let allTimeHumanViews = 0;
      const allTimeHumanSessions = new Set<string>();
      let allTimeGooglebotViews = 0;
      let allTimeBotViews = 0;
      for (const v of rawAllViews) {
        const ua = (v.user_agent || '').trim();
        const isBot = !ua || botRegex.test(ua);
        if (!isBot) {
          allTimeHumanViews++;
          if (v.session_id) allTimeHumanSessions.add(v.session_id);
        } else {
          allTimeBotViews++;
          if (/googlebot|googleother/i.test(ua)) {
            allTimeGooglebotViews++;
          }
        }
      }

      let humanViews30d = 0;
      const humanSessions30d = new Set<string>();
      let todayHumanViews = 0;
      const todayHumanSessions = new Set<string>();
      let botViews30d = 0;
      let botViews7d = 0;
      let todayBotViews = 0;
      let googlebotViews30d = 0;
      let todayGooglebotViews = 0;
      let newSeoPageBotViews30d = 0;
      const newSeoPagesCrawledSet = new Set<string>();
      let searchEngineHumanVisits30d = 0;
      const botCountsMap: Record<string, number> = {};
      const recentBotCrawlsRaw: { timeKst: string; bot: string; path: string; isNewSeo: boolean }[] = [];
      const refCounts: Record<string, { count: number; isExternal: boolean }> = {};

      const last7KeysInsights = new Set<string>();
      for (let i = 0; i < 7; i++) {
        last7KeysInsights.add(toKstKeyInsights(new Date(Date.now() - i * 86400000)));
      }

      const classifyBotName = (ua: string) => {
        if (!ua) return 'Unknown Bot';
        if (/storebot-google/i.test(ua)) return 'Storebot-Google';
        if (/google-inspectiontool/i.test(ua)) return 'Google Inspection';
        if (/googleother/i.test(ua)) return 'GoogleOther';
        if (/googlebot/i.test(ua)) return 'Googlebot';
        if (/bingbot|bingpreview/i.test(ua)) return 'Bingbot';
        if (/baiduspider/i.test(ua)) return 'Baiduspider';
        if (/ahrefs/i.test(ua)) return 'AhrefsBot';
        if (/semrush/i.test(ua)) return 'SemrushBot';
        if (/gptbot|oai-searchbot|chatgpt/i.test(ua)) return 'OpenAI Bot';
        if (/claudebot|anthropic/i.test(ua)) return 'ClaudeBot';
        if (/perplexity/i.test(ua)) return 'PerplexityBot';
        if (/facebookexternalhit/i.test(ua)) return 'Meta Bot';
        if (/headlesschrome/i.test(ua)) return 'Headless Chrome';
        if (/dataprovider/i.test(ua)) return 'Dataprovider';
        if (/huawei|petalbot/i.test(ua)) return 'PetalBot';
        return 'Other Crawler';
      };

      const formatKstShort = (iso: string) => {
        const k = new Date(new Date(iso).getTime() + 9 * 60 * 60 * 1000);
        const mm = String(k.getUTCMonth() + 1).padStart(2, '0');
        const dd = String(k.getUTCDate()).padStart(2, '0');
        const hh = String(k.getUTCHours()).padStart(2, '0');
        const mi = String(k.getUTCMinutes()).padStart(2, '0');
        return `${mm}/${dd} ${hh}:${mi}`;
      };

      for (const v of rawRecentViews) {
        const ua = (v.user_agent || '').trim();
        const kstDayKey = toKstKeyInsights(new Date(v.created_at));
        const isToday = kstDayKey === todayKstKeyInsights;
        const isLast7d = last7KeysInsights.has(kstDayKey);
        const isBot = !ua || botRegex.test(ua);

        if (isBot) {
          botViews30d++;
          if (isLast7d) botViews7d++;
          if (isToday) todayBotViews++;

          const botName = classifyBotName(ua);
          botCountsMap[botName] = (botCountsMap[botName] || 0) + 1;

          const p = String(v.pathname || '/');
          const isNewSeo = p.startsWith('/best') || p.startsWith('/tools');
          if (isNewSeo) {
            newSeoPageBotViews30d++;
            newSeoPagesCrawledSet.add(p);
          }

          recentBotCrawlsRaw.push({
            timeKst: formatKstShort(v.created_at),
            bot: botName,
            path: p,
            isNewSeo,
          });

          if (/googlebot|googleother|storebot-google|google-inspectiontool/i.test(ua)) {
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
                if (/(^|\.)(google|bing|duckduckgo|yahoo|naver|daum|perplexity|chatgpt)\./i.test(host)) {
                  searchEngineHumanVisits30d++;
                }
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

      const seoCrawlStats = {
        botViews30d,
        botViews7d,
        todayBotViews,
        googleFamilyViews30d: googlebotViews30d,
        newSeoPageBotViews30d,
        newSeoPagesCrawled: newSeoPagesCrawledSet.size,
        newSeoPagesTotal: 12,
        searchEngineHumanVisits30d,
        botBreakdown: Object.entries(botCountsMap)
          .map(([bot, count]) => ({ bot, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 8),
        recentBotCrawls: recentBotCrawlsRaw.slice(-15).reverse(),
      };

      const topReferrers = Object.entries(refCounts)
        .map(([source, info]) => ({ source, count: info.count, isExternal: info.isExternal }))
        .sort((a, b) => {
          if (a.isExternal !== b.isExternal) return a.isExternal ? -1 : 1;
          return b.count - a.count;
        })
        .slice(0, 12);

      // Revenue & MRR calculations (uses `payments` ledger when available, falls back seamlessly to verified paid `items`)
      const totalApproved = approvedItems.length;
      const activeFeaturedSubs = approvedItems.filter(
        (i) => i.tier === 'featured' && i.subscription_status === 'active'
      ).length;
      const activePremiumSubs = approvedItems.filter(
        (i) => i.tier === 'premium' && i.subscription_status === 'active'
      ).length;

      const isRealPayPalOrderId = (rawId: any) => {
        const pid = String(rawId || '').trim();
        if (!pid) return false;
        if (
          pid.startsWith('free_submission_') ||
          pid.startsWith('mock_order_') ||
          pid.startsWith('submission_order_') ||
          pid.startsWith('sub_init_')
        ) {
          return false;
        }
        return true;
      };

      const paidStandardItems = [...approvedItems, ...pendingItems].filter(
        (i) => (!i.tier || i.tier === 'standard') && isRealPayPalOrderId(i.paypal_order_id)
      );
      const paidStandardCount = paidStandardItems.length;
      const mrr = activeFeaturedSubs * 19 + activePremiumSubs * (149 / 12);
      const arr = mrr * 12;
      const oneTimeRevenue = paidStandardCount * 9.99;

      // Try fetching full payment ledger from `payments` table (fails silently if table not created yet)
      let paymentRecords: { amount: number; paid_at: string; tier?: string; payment_type?: string }[] = [];
      if (!isPlaceholder && !isBypass) {
        try {
          const { data: pRows, error: pErr } = await supabaseAdmin
            .from('payments')
            .select('amount, paid_at, tier, payment_type')
            .order('paid_at', { ascending: true });
          if (!pErr && Array.isArray(pRows) && pRows.length > 0) {
            paymentRecords = pRows.map((r: any) => ({
              amount: Number(r.amount || 0),
              paid_at: r.paid_at,
              tier: r.tier,
              payment_type: r.payment_type,
            }));
          }
        } catch {}
      }

      // Fallback to verified paid items if no `payments` rows exist yet
      if (paymentRecords.length === 0) {
        for (const it of paidStandardItems) {
          paymentRecords.push({ amount: 9.99, paid_at: it.created_at, tier: 'standard', payment_type: 'one_time' });
        }
        for (const it of [...approvedItems, ...pendingItems]) {
          const subId = String(it.paypal_subscription_id || '').trim();
          if (subId && !subId.startsWith('mock_')) {
            const subAmt = it.tier === 'premium' ? 149 : 19;
            paymentRecords.push({
              amount: subAmt,
              paid_at: it.created_at,
              tier: it.tier || 'featured',
              payment_type: 'subscription_initial',
            });
          }
        }
      }

      const toKstYearMonth = (d: Date) => {
        const k = new Date(d.getTime() + KST_MS_INSIGHTS);
        return `${k.getUTCFullYear()}-${String(k.getUTCMonth() + 1).padStart(2, '0')}`;
      };
      const nowKstForRev = new Date();
      const currentYearMonth = toKstYearMonth(nowKstForRev);

      const totalRevenue = paymentRecords.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
      const thisMonthRevenue = paymentRecords
        .filter((r) => r.paid_at && toKstYearMonth(new Date(r.paid_at)) === currentYearMonth)
        .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

      // Build full-history daily KST series for Revenue (for 7D / 30D / 3M / 6M / 1Y / ALL)
      const earliestItemDate = [...pendingItems, ...approvedItems, ...rejectedItems].reduce<Date | null>(
        (minD, it) => {
          const d = it.created_at ? new Date(it.created_at) : null;
          if (!d || isNaN(d.getTime())) return minD;
          return !minD || d < minD ? d : minD;
        },
        null
      );
      const sixMonthsAgoApprox = new Date(nowKstForRev.getTime() - 180 * 86400000);
      const historyStartBase =
        earliestItemDate && earliestItemDate < sixMonthsAgoApprox ? earliestItemDate : sixMonthsAgoApprox;
      const historyStartMs = new Date(`${toKstKeyInsights(historyStartBase)}T00:00:00+09:00`).getTime();
      const historyEndMs = new Date(`${todayKstKeyInsights}T00:00:00+09:00`).getTime();

      const revByDay: Record<string, { amount: number; count: number }> = {};
      for (const r of paymentRecords) {
        if (!r.paid_at) continue;
        const key = toKstKeyInsights(new Date(r.paid_at));
        if (!revByDay[key]) revByDay[key] = { amount: 0, count: 0 };
        revByDay[key].amount += Number(r.amount || 0);
        revByDay[key].count += 1;
      }

      const dailyRevenueHistory: { date: string; rawDate: number; amount: number; count: number }[] = [];
      for (let cursor = historyStartMs; cursor <= historyEndMs; cursor += 86400000) {
        const key = toKstKeyInsights(new Date(cursor));
        const [, mStr, dStr] = key.split('-');
        const bucket = revByDay[key];
        dailyRevenueHistory.push({
          date: `${Number(mStr)}월 ${Number(dStr)}일`,
          rawDate: cursor,
          amount: bucket ? Number(bucket.amount.toFixed(2)) : 0,
          count: bucket ? bucket.count : 0,
        });
      }

      // Build last 14 KST days revenue sparkline
      const dailyRevenue14d: number[] = dailyRevenueHistory.slice(-14).map((d) => d.amount);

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

      // Full-history daily KST series for Submissions + last 14d sparkline arrays
      const allSubmittedItems = [...pendingItems, ...approvedItems, ...rejectedItems];
      const subsByDay: Record<string, number> = {};
      for (const it of allSubmittedItems) {
        if (!it.created_at) continue;
        const key = toKstKeyInsights(new Date(it.created_at));
        subsByDay[key] = (subsByDay[key] || 0) + 1;
      }
      const dailySubmissionsHistory: { date: string; rawDate: number; count: number }[] = [];
      for (let cursor = historyStartMs; cursor <= historyEndMs; cursor += 86400000) {
        const key = toKstKeyInsights(new Date(cursor));
        const [, mStr, dStr] = key.split('-');
        dailySubmissionsHistory.push({
          date: `${Number(mStr)}월 ${Number(dStr)}일`,
          rawDate: cursor,
          count: subsByDay[key] || 0,
        });
      }

      const dailySubmissions: { date: string; count: number }[] = dailySubmissionsHistory
        .slice(-14)
        .map((d) => ({
          date: d.date.replace('월 ', '/').replace('일', ''),
          count: d.count,
        }));

      const dailyHumanUniques14d: number[] = [];
      const dailyHumanViews14d: number[] = [];
      const dailyGooglebotViews14d: number[] = [];
      const dailyWebsiteClicks14d: number[] = [];
      const websiteClicksByKstDay: Record<string, number> = {};
      for (const ts of websiteClickTimestamps) {
        const k = toKstKeyInsights(new Date(ts));
        websiteClicksByKstDay[k] = (websiteClicksByKstDay[k] || 0) + 1;
      }
      const nowFor14d = new Date();
      const todayKstForClicks = toKstKeyInsights(nowFor14d);
      const todayWebsiteClicks = websiteClicksByKstDay[todayKstForClicks] || 0;
      let last7dWebsiteClicks = 0;
      for (let i = 13; i >= 0; i--) {
        const dayDate = new Date(nowFor14d.getTime() - i * 86400000);
        const key = toKstKeyInsights(dayDate);

        let dayHumanViews = 0;
        const dayHumanSess = new Set<string>();
        let dayGooglebot = 0;
        for (const v of rawRecentViews) {
          if (toKstKeyInsights(new Date(v.created_at)) === key) {
            const ua = (v.user_agent || '').trim();
            const isBot = !ua || botRegex.test(ua);
            if (!isBot) {
              dayHumanViews++;
              if (v.session_id) dayHumanSess.add(v.session_id);
            } else if (/googlebot|googleother/i.test(ua)) {
              dayGooglebot++;
            }
          }
        }
        const dayClicks = websiteClicksByKstDay[key] || 0;
        if (i < 7) last7dWebsiteClicks += dayClicks;
        dailyHumanUniques14d.push(dayHumanSess.size);
        dailyHumanViews14d.push(dayHumanViews);
        dailyGooglebotViews14d.push(dayGooglebot);
        dailyWebsiteClicks14d.push(dayClicks);
      }

      const totalCardViews = Object.values(itemClickStats).reduce((s, x) => s + (x.cardViews || 0), 0);
      const totalWebsiteClicks = Object.values(itemClickStats).reduce((s, x) => s + (x.websiteClicks || 0), 0);

      // Fetch recent Resend bounced/suppressed emails & check Resend API health (fast 3s timeout, no-store)
      const bouncedEmails: Record<string, string> = {};
      let resendHealth: { status: 'ok' | 'missing_key' | 'error'; message?: string } = {
        status: 'ok',
      };
      try {
        const resendKey = process.env.RESEND_API_KEY || '';
        if (!resendKey) {
          resendHealth = {
            status: 'missing_key',
            message: 'RESEND_API_KEY 환경변수가 설정되지 않았습니다.',
          };
        } else {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 3000);
          const resendRes = await fetch('https://api.resend.com/emails?limit=100', {
            cache: 'no-store',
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
          } else {
            let errDetail = resendRes.statusText || 'API 요청 실패';
            try {
              const errJson = await resendRes.json();
              if (errJson?.message) errDetail = String(errJson.message);
            } catch {
              // ignore non-json error body
            }
            resendHealth = {
              status: 'error',
              message: `HTTP ${resendRes.status} (${errDetail})`,
            };
          }
        }
      } catch (resendErr: unknown) {
        const errObj = resendErr as { name?: string; message?: string };
        resendHealth = {
          status: 'error',
          message:
            errObj?.name === 'AbortError'
              ? 'Resend API 응답 시간 초과 (3초)'
              : errObj?.message || 'Resend API 연결 실패',
        };
        console.warn('Resend bounce fetch skipped:', resendErr);
      }

      insightsData = {
        humanVsBot: {
          allTimeHumanViews,
          allTimeHumanUniques: allTimeHumanSessions.size,
          allTimeGooglebotViews,
          allTimeBotViews,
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
          totalRevenue,
          thisMonthRevenue,
          dailyRevenueHistory,
          dailyRevenue14d,
        },
        topPerformingTools,
        categoryBreakdown,
        dailySubmissions,
        dailySubmissionsHistory,
        dailyHumanUniques14d,
        dailyHumanViews14d,
        dailyGooglebotViews14d,
        dailyWebsiteClicks14d,
        totalCardViews,
        totalWebsiteClicks,
        todayWebsiteClicks,
        last7dWebsiteClicks,
        bouncedEmails,
        resendHealth,
        seoCrawlStats,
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
                  <span>Ecom<span className="text-zinc-400">Stacks</span></span>
                  <span className="hidden sm:inline-block text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-300 border-l border-white/20 pl-2 group-hover:text-[#ff7a45]">
                    CONSOLE
                  </span>
                </span>
              </button>
            </form>

            <span className="hidden md:inline-flex items-center gap-1.5 bg-[#e85d2a]/15 text-[#ff8b5e] px-2.5 py-0.5 rounded-[2px] text-[11px] uppercase tracking-[0.1em] font-bold border border-[#e85d2a]/35">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ff7a45] animate-pulse" />
              SYSTEM ADMIN
            </span>
            <span className="hidden lg:inline-flex items-center gap-1.5 bg-white/[0.05] text-zinc-300 px-2.5 py-0.5 rounded-[2px] font-mono text-[11px] tracking-[0.06em] border border-white/[0.12] select-none">
              SINCE 2026-05-25
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 border border-white/[0.18] bg-white/[0.05] hover:bg-white/[0.12] text-zinc-100 hover:text-white px-3 py-1.5 rounded-[3px] text-[12px] font-semibold uppercase tracking-[0.06em] transition-colors"
            >
              <span>LIVE SITE</span>
              <span className="material-symbols-outlined text-[14px]">north_east</span>
            </Link>
            {isAuthenticated && (
              <form action={logoutAdmin}>
                <button
                  type="submit"
                  className="border border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500 hover:text-white px-3 py-1.5 rounded-[3px] text-[12px] uppercase tracking-[0.06em] font-bold transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[15px]">logout</span>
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
      <footer className="w-full bg-[#070709] border-t border-white/[0.1] shrink-0 text-zinc-400">
        <div className="max-w-container-max w-full mx-auto px-gutter py-5 flex flex-col md:flex-row justify-between items-center gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              SESSION ACTIVE
            </span>
            <span className="text-white/20">|</span>
            <p className="text-[12px] text-zinc-300">
              EcomStacks Control Room · Global Edge Revalidation Enabled
            </p>
          </div>
          <p className="text-[12px] text-zinc-400">
            © {new Date().getFullYear()} ECOMSTACKS DIRECTORY
          </p>
        </div>
      </footer>
    </div>
  );
}
