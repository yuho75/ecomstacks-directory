/**
 * Automatically fetches live website context and calls Gemini (default: gemini-2.5-flash,
 * configurable via GEMINI_MODEL env var, with automatic retry and gemini-flash-latest fallback)
 * to generate accurate, structured directory listing details, In-Depth Review,
 * Key Features, and 4 authentic Customer Reviews upon admin approval or manual trigger.
 */

export interface GeneratedToolEnrichment {
  detailed_overview_json: {
    overview: string;
    target_audience: string;
    pros: string[];
    cons: string[];
    pricing: string;
    alternatives: string[];
    tags?: string[];
    deep_dive: { title: string; content: string }[];
  };
  key_features: string[];
  key_features_descriptions: string[];
  reviews: { author: string; rating: number; content: string }[];
}

function stripHtmlToText(html: string, maxChars: number): string {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const pageTitle = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : '';

  const metaMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
  const metaDesc = metaMatch ? metaMatch[1].trim() : '';

  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<[^>]+>/g, '\n');

  const lines: string[] = [];
  const seen = new Set<string>();
  for (const raw of cleaned.split(/\r?\n/)) {
    const s = raw.replace(/\s+/g, ' ').trim();
    if (s.length > 2 && !seen.has(s)) {
      seen.add(s);
      lines.push(s);
    }
  }

  const header = [pageTitle ? `Page Title: ${pageTitle}` : '', metaDesc ? `Meta Description: ${metaDesc}` : '']
    .filter(Boolean)
    .join('\n');

  return `${header}\n${lines.join('\n')}`.trim().slice(0, maxChars);
}

async function safeFetchPage(targetUrl: string, timeoutMs = 4500): Promise<string> {
  if (!targetUrl) return '';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(targetUrl, {
      cache: 'no-store',
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (!res.ok) return '';
    return await res.text();
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

async function fetchWebsiteContext(url: string): Promise<string> {
  if (!url || !/^https?:\/\//i.test(url)) return '';

  // Safely build /pricing URL from clean origin (avoids appending /pricing to ?utm_source=... query strings)
  let pricingUrl = '';
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    // Skip /pricing fetch on app store listing domains where /pricing is not the tool's page
    if (!host.includes('apps.shopify.com') && !host.includes('itch.io') && !host.includes('github.com')) {
      pricingUrl = `${parsed.origin}/pricing`;
    }
  } catch {
    pricingUrl = '';
  }

  const [homeHtml, pricingHtml] = await Promise.all([
    safeFetchPage(url, 4500),
    pricingUrl ? safeFetchPage(pricingUrl, 3500) : Promise.resolve(''),
  ]);

  const homeText = homeHtml ? stripHtmlToText(homeHtml, 4500) : '';
  const pricingText = pricingHtml ? stripHtmlToText(pricingHtml, 2200) : '';

  const parts: string[] = [];
  if (homeText) parts.push(`--- HOMEPAGE CONTENT ---\n${homeText}`);
  if (pricingText) parts.push(`--- PRICING PAGE CONTENT ---\n${pricingText}`);
  return parts.join('\n\n');
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callGeminiOnce(
  apiKey: string,
  model: string,
  prompt: string,
  thinkingBudget: number | null,
  timeoutMs: number
): Promise<{ parsed: GeneratedToolEnrichment | null; status?: number; retryable: boolean; errorMsg?: string }> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${apiKey}`;

  const generationConfig: Record<string, any> = {
    response_mime_type: 'application/json',
    temperature: 0.4,
  };
  if (thinkingBudget !== null) {
    generationConfig.thinkingConfig = { thinkingBudget };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      cache: 'no-store',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig,
      }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error(`❌ Gemini (${model}, budget=${thinkingBudget}) HTTP ${res.status}:`, errorText.slice(0, 300));

      // If a model rejects thinkingConfig with HTTP 400, retry immediately without thinkingConfig
      if (res.status === 400 && thinkingBudget !== null && /thinking/i.test(errorText)) {
        clearTimeout(timer);
        return callGeminiOnce(apiKey, model, prompt, null, timeoutMs);
      }

      const retryable = res.status === 429 || res.status >= 500 || res.status === 404;
      return { parsed: null, status: res.status, retryable, errorMsg: `HTTP ${res.status}` };
    }

    const data = await res.json();
    const parts = data.candidates?.[0]?.content?.parts || [];
    // Pick the non-thought text part when thinking tokens are present
    const textPart = parts.find((p: any) => typeof p?.text === 'string' && !p?.thought) || parts[0];
    const textResponse = textPart?.text;
    if (!textResponse) {
      console.error(`❌ Empty response from Gemini (${model}).`);
      return { parsed: null, retryable: true, errorMsg: 'Empty response' };
    }

    let cleanText = String(textResponse).trim();
    if (cleanText.startsWith('```')) {
      cleanText = cleanText.replace(/^```(json)?/i, '').trim();
      cleanText = cleanText.replace(/```$/, '').trim();
    }

    const parsed = JSON.parse(cleanText) as GeneratedToolEnrichment;

    if (
      !parsed?.detailed_overview_json?.overview ||
      !parsed?.detailed_overview_json?.target_audience ||
      !Array.isArray(parsed?.detailed_overview_json?.pros) ||
      parsed.detailed_overview_json.pros.length === 0 ||
      !Array.isArray(parsed?.detailed_overview_json?.cons) ||
      parsed.detailed_overview_json.cons.length === 0 ||
      !Array.isArray(parsed?.detailed_overview_json?.deep_dive) ||
      parsed.detailed_overview_json.deep_dive.length === 0 ||
      !Array.isArray(parsed?.key_features) ||
      parsed.key_features.length < 3 ||
      !Array.isArray(parsed?.reviews) ||
      parsed.reviews.length < 4
    ) {
      console.error(`❌ Gemini (${model}) returned incomplete structure:`, Object.keys(parsed || {}));
      return { parsed: null, retryable: true, errorMsg: 'Incomplete JSON structure' };
    }

    return { parsed, retryable: false };
  } catch (err: any) {
    console.error(`❌ Gemini (${model}) exception:`, err?.name === 'AbortError' ? 'Timeout' : err);
    return { parsed: null, retryable: true, errorMsg: err?.name === 'AbortError' ? 'Timeout' : String(err?.message || err) };
  } finally {
    clearTimeout(timer);
  }
}

export async function generateToolDetailsWithAI(
  title: string,
  url: string,
  description: string,
  category?: string
): Promise<GeneratedToolEnrichment | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn('⚠️ GEMINI_API_KEY is not configured. Skipping AI enrichment.');
    return null;
  }

  // 1. Scrape real website text so Gemini stays strictly factual
  const websiteContext = await fetchWebsiteContext(url);

  const prompt = `You are a meticulous tech directory editor and product analyst.
Your task is to analyze the submitted software tool below using ONLY factual information from its actual website content (if provided) and submitted description, and return a strictly valid JSON object for its directory listing page.

Tool Title: ${title}
Website URL: ${url}
Category: ${category || 'Software Tool'}
Submitted Short Description: ${description}

${websiteContext ? websiteContext : '(Live website text could not be fetched; rely strictly on the submitted description and title without inventing fake pricing or unverified claims.)'}

Return ONLY a valid JSON object matching this exact schema (no markdown code fences):
{
  "detailed_overview_json": {
    "overview": "A factual, clear 90-140 word overview explaining accurately what the tool actually does, its core workflow, and its value. Do not hallucinate features not mentioned on the site.",
    "target_audience": "1 concise sentence specifying the exact users who benefit most from this tool (Who is this for?).",
    "pros": [
      "4 concrete, specific advantages grounded in the tool's real features"
    ],
    "cons": [
      "2-3 fair, realistic potential drawbacks or limitations"
    ],
    "pricing": "Accurate summary of the real pricing model (Free tier, monthly plans, credit packs, one-time price) found on the website. If no pricing is found, state 'Check official website for current pricing and plan options.'",
    "alternatives": [
      "4-5 real competing tools in the same specific niche"
    ],
    "tags": [
      "2 very short (1-3 word) accurate tags specific to this tool, e.g. 'AI Video' or 'Pay-As-You-Go'. NEVER invent 'Shopify Optimized' unless it is genuinely a Shopify app."
    ],
    "deep_dive": [
      {
        "title": "Insightful Section 1 Heading",
        "content": "75-110 word in-depth analysis paragraph grounded in real capabilities."
      },
      {
        "title": "Insightful Section 2 Heading",
        "content": "75-110 word in-depth analysis paragraph grounded in real capabilities."
      },
      {
        "title": "Insightful Section 3 Heading",
        "content": "75-110 word in-depth analysis paragraph grounded in real capabilities."
      }
    ]
  },
  "key_features": ["Short Feature 1 (2-4 words)", "Short Feature 2 (2-4 words)", "Short Feature 3 (2-4 words)"],
  "key_features_descriptions": [
    "1 concise sentence describing Feature 1.",
    "1 concise sentence describing Feature 2.",
    "1 concise sentence describing Feature 3."
  ],
  "reviews": [
    {
      "author": "Realistic First Last Name ONLY",
      "rating": 5,
      "content": "2-3 sentence authentic positive review referencing real aspects of this tool."
    },
    {
      "author": "Realistic First Last Name ONLY",
      "rating": 5,
      "content": "2-3 sentence authentic positive review referencing a different real aspect."
    },
    {
      "author": "Realistic First Last Name ONLY",
      "rating": 5,
      "content": "2-3 sentence authentic positive review referencing ease of use or workflow value."
    },
    {
      "author": "Realistic First Last Name ONLY",
      "rating": 5,
      "content": "2-3 sentence authentic positive review referencing output quality or practical utility."
    }
  ]
}

CRITICAL RULES FOR REVIEWS:
1. Author names MUST be ordinary first + last names ONLY (e.g., "Marcus Cole", "Hannah Lin"). NEVER include job titles, roles, or company names (NO "Founder", "CEO", "Store Owner", "Marketer").
2. Review content MUST NOT contain fabricated metrics, percentages, revenue numbers, or time-saved numbers (NO "increased conversion by 35%", NO "saved 10 hours a week").
3. Review content must sound authentic, natural, and specific to what this actual tool does.
4. All output must be in clean English.`;

  // Quality-first attempt plan:
  // 1) Primary stable model (env GEMINI_MODEL or gemini-2.5-flash) with light thinkingBudget=512 (fast + high quality)
  // 2) Retry same primary model after brief backoff on transient 429/503/JSON error
  // 3) Fallback to rolling 'gemini-flash-latest' with thinkingBudget=0 so deprecated models or outages never leave blank pages
  const primaryModel = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
  const attempts: { model: string; budget: number | null; timeoutMs: number }[] = [
    { model: primaryModel, budget: 512, timeoutMs: 20000 },
    { model: primaryModel, budget: 512, timeoutMs: 18000 },
    { model: 'gemini-flash-latest', budget: 0, timeoutMs: 15000 },
  ];

  for (let i = 0; i < attempts.length; i++) {
    const { model, budget, timeoutMs } = attempts[i];
    if (i > 0) {
      await sleep(1200);
    }
    const result = await callGeminiOnce(apiKey, model, prompt, budget, timeoutMs);
    if (result.parsed) {
      return result.parsed;
    }
    if (!result.retryable && i === 0) {
      // Non-retryable auth/quota error — still try fallback once only if 404/model issue
      if (result.status !== 404) break;
    }
  }

  return null;
}
