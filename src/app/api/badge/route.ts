import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const theme = searchParams.get('theme') === 'dark' ? 'dark' : 'light';

  const bg = theme === 'dark' ? '#09090b' : '#ffffff';
  const border = theme === 'dark' ? '#27272a' : '#e2e8f0';
  const eyebrow = theme === 'dark' ? '#a1a1aa' : '#64748b';
  const brandMain = theme === 'dark' ? '#ffffff' : '#0f172a';
  const brandAccent = theme === 'dark' ? '#a1a1aa' : '#475569';
  const iconBg = theme === 'dark' ? '#18181b' : '#0f172a';
  const iconBorder = theme === 'dark' ? '#3f3f46' : '#0f172a';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="54" viewBox="0 0 220 54" fill="none" role="img" aria-label="Featured on EcomStacks">
  <rect x="0.75" y="0.75" width="218.5" height="52.5" rx="11.25" fill="${bg}" stroke="${border}" stroke-width="1.5"/>
  <rect x="11" y="11" width="32" height="32" rx="7" fill="${iconBg}" stroke="${iconBorder}" stroke-width="1"/>
  <g transform="translate(17, 17)" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M10 1.5L18 5.5L10 9.5L2 5.5L10 1.5Z" fill="#ffffff" fill-opacity="0.22"/>
    <path d="M2 10L10 14L18 10"/>
    <path d="M2 14.2L10 18.2L18 14.2"/>
  </g>
  <text x="53" y="21" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="9" font-weight="700" letter-spacing="0.09em" fill="${eyebrow}">FEATURED ON</text>
  <text x="53" y="39" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="16" font-weight="800" letter-spacing="-0.03em" fill="${brandMain}">Ecom<tspan fill="${brandAccent}">Stacks</tspan></text>
  <circle cx="198" cy="27" r="4.5" fill="#10b981"/>
  <circle cx="198" cy="27" r="8" fill="#10b981" fill-opacity="0.16"/>
</svg>`;

  return new NextResponse(svg, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
