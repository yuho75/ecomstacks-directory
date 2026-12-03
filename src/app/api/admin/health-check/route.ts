import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export interface HealthCheckResult {
  id: string;
  title: string;
  url: string;
  status: 'ok' | 'protected' | 'down';
  httpStatus: number | null;
  error?: string;
  hasBadge: boolean;
}

async function checkSingleSite(item: { id: string; title: string; url: string }): Promise<HealthCheckResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(item.url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });

    const code = res.status;
    let html = '';
    if (code >= 200 && code < 400) {
      try {
        html = (await res.text()).slice(0, 150000).toLowerCase();
      } catch {
        html = '';
      }
      const hasBadge =
        html.includes('ecomstacksdirectory.com') ||
        html.includes('featured on ecomstacks');

      return {
        id: item.id,
        title: item.title,
        url: item.url,
        status: 'ok',
        httpStatus: code,
        hasBadge,
      };
    }

    // 403/429/503 from Cloudflare WAF often means site is alive but blocks server bots
    if (code === 403 || code === 429) {
      return {
        id: item.id,
        title: item.title,
        url: item.url,
        status: 'protected',
        httpStatus: code,
        error: `WAF / Bot Protection (HTTP ${code})`,
        hasBadge: false,
      };
    }

    return {
      id: item.id,
      title: item.title,
      url: item.url,
      status: 'down',
      httpStatus: code,
      error: `HTTP ${code}`,
      hasBadge: false,
    };
  } catch (err: any) {
    const msg =
      err?.name === 'AbortError'
        ? 'Timeout (>5s)'
        : err?.cause?.code || err?.message || 'Connection failed';
    return {
      id: item.id,
      title: item.title,
      url: item.url,
      status: 'down',
      httpStatus: null,
      error: String(msg).slice(0, 60),
      hasBadge: false,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request: Request) {
  try {
    const cookieStore = cookies();
    const session = cookieStore.get('ecomstacks_admin_session');
    const isSessionAuthenticated = session?.value === 'authenticated';

    const body = await request.json().catch(() => ({}));
    const adminSecret = process.env.ADMIN_SECRET_KEY || 'secret-key-123';
    const isKeyAuthenticated = body?.secretKey === adminSecret;

    if (!isSessionAuthenticated && !isKeyAuthenticated) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: items, error } = await supabaseAdmin
      .from('items')
      .select('id, title, url, status')
      .in('status', ['approved', 'pending'])
      .order('created_at', { ascending: false });

    if (error || !items) {
      return NextResponse.json({ error: error?.message || 'Failed to load items' }, { status: 500 });
    }

    const resultsMap: Record<string, HealthCheckResult> = {};
    const batchSize = 15;

    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize);
      const batchResults = await Promise.all(batch.map((it) => checkSingleSite(it)));
      for (const r of batchResults) {
        resultsMap[r.id] = r;
      }
    }

    const allResults = Object.values(resultsMap);
    const summary = {
      total: allResults.length,
      ok: allResults.filter((r) => r.status === 'ok').length,
      protectedCount: allResults.filter((r) => r.status === 'protected').length,
      down: allResults.filter((r) => r.status === 'down').length,
      withBadge: allResults.filter((r) => r.hasBadge).length,
    };

    return NextResponse.json({
      results: resultsMap,
      summary,
      checkedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('Health check API error:', err);
    return NextResponse.json({ error: err?.message || 'Internal error' }, { status: 500 });
  }
}
