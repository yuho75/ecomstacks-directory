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
  severity?: 'likely_dead' | 'check_manually';
  reasonKo?: string;
  hasBadge: boolean;
}

async function checkSingleSite(item: { id: string; title: string; url: string }): Promise<HealthCheckResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8500);

  try {
    const res = await fetch(item.url, {
      method: 'GET',
      cache: 'no-store',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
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

    // 403/406/429/503/520..530 from Cloudflare & WAFs usually mean the site is live but blocks automated server probes
    if (
      code === 403 ||
      code === 406 ||
      code === 429 ||
      code === 503 ||
      (code >= 520 && code <= 530)
    ) {
      return {
        id: item.id,
        title: item.title,
        url: item.url,
        status: 'protected',
        httpStatus: code,
        error: `방화벽/봇 차단 (HTTP ${code})`,
        reasonKo: 'Cloudflare 등 봇 방화벽이 서버 자동 점검만 차단한 상태입니다. 일반 브라우저에서는 정상 접속될 가능성이 높으니 유지하셔도 됩니다.',
        hasBadge: false,
      };
    }

    const isLikelyDead = code === 404 || code === 410 || code === 451;
    return {
      id: item.id,
      title: item.title,
      url: item.url,
      status: 'down',
      httpStatus: code,
      error: `HTTP ${code}`,
      severity: isLikelyDead ? 'likely_dead' : 'check_manually',
      reasonKo: isLikelyDead
        ? `페이지 없음 (HTTP ${code}) — 서비스 종료 또는 주소 변경 의심. 링크 확인 후 숨김/삭제를 권장합니다.`
        : `일시적 서버 오류 (HTTP ${code}) — 잠시 후 재점검하거나 링크를 직접 열어 정상 접속 시 유지하세요.`,
      hasBadge: false,
    };
  } catch (err: any) {
    const rawCode = String(err?.cause?.code || err?.message || 'Connection failed');
    const isTimeout = err?.name === 'AbortError';
    const isDnsOrRefused = /ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ERR_TLS|CERT_|UNABLE_TO_VERIFY/i.test(rawCode);

    return {
      id: item.id,
      title: item.title,
      url: item.url,
      status: 'down',
      httpStatus: null,
      error: isTimeout ? '응답 지연 (>8.5초)' : rawCode.slice(0, 60),
      severity: isTimeout ? 'check_manually' : isDnsOrRefused ? 'likely_dead' : 'check_manually',
      reasonKo: isTimeout
        ? '응답 지연(8.5초 초과) — 서버가 느릴 뿐 정상 운영 중일 수 있습니다. [직접 열기]로 잘 뜨면 유지하세요.'
        : isDnsOrRefused
          ? '도메인 만료·서버 연결 불가 의심 — [직접 열기]로 안 열리면 거절/숨김 처리를 권장합니다.'
          : '자동 연결 실패 — [직접 열기]로 브라우저에서 정상 접속되는지 확인해 주세요.',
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
    const batchSize = 20;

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
