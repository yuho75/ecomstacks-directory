/**
 * Automatically fetches live website context and calls Gemini 2.5 Flash
 * to generate accurate, structured directory listing details, In-Depth Review,
 * Key Features, and 4 authentic Customer Reviews upon admin approval.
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

async function safeFetchPage(targetUrl: string, timeoutMs = 5000): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (!res.ok) return '';
    const html = await res.text();
    return html;
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

async function fetchWebsiteContext(url: string): Promise<string> {
  if (!url || !/^https?:\/\//i.test(url)) return '';

  const base = url.replace(/\/+$/, '');
  const pricingUrl = `${base}/pricing`;

  const [homeHtml, pricingHtml] = await Promise.all([
    safeFetchPage(url, 5500),
    safeFetchPage(pricingUrl, 4500),
  ]);

  const homeText = homeHtml ? stripHtmlToText(homeHtml, 5000) : '';
  const pricingText = pricingHtml ? stripHtmlToText(pricingHtml, 2500) : '';

  const parts: string[] = [];
  if (homeText) parts.push(`--- HOMEPAGE CONTENT ---\n${homeText}`);
  if (pricingText) parts.push(`--- PRICING PAGE CONTENT ---\n${pricingText}`);
  return parts.join('\n\n');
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

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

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

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);

    const res = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          response_mime_type: 'application/json',
          temperature: 0.4,
        },
      }),
    });

    clearTimeout(timer);

    if (!res.ok) {
      const errorText = await res.text();
      console.error('❌ Gemini API request failed:', errorText);
      return null;
    }

    const data = await res.json();
    const textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!textResponse) {
      console.error('❌ Empty response from Gemini API.');
      return null;
    }

    let cleanText = textResponse.trim();
    if (cleanText.startsWith('```')) {
      cleanText = cleanText.replace(/^```(json)?/i, '').trim();
      cleanText = cleanText.replace(/```$/, '').trim();
    }

    const parsed = JSON.parse(cleanText) as GeneratedToolEnrichment;

    // Validate minimum required structure
    if (
      !parsed?.detailed_overview_json?.overview ||
      !Array.isArray(parsed?.key_features) ||
      parsed.key_features.length < 3 ||
      !Array.isArray(parsed?.reviews) ||
      parsed.reviews.length < 4
    ) {
      console.error('❌ Gemini API returned incomplete structure:', Object.keys(parsed || {}));
      return null;
    }

    return parsed;
  } catch (err) {
    console.error('❌ generateToolDetailsWithAI exception:', err);
    return null;
  }
}
