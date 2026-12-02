export interface CategoryInfo {
  slug: string;
  name: string;
  shortTitle: string;
  seoTitle: string;
  seoDescription: string;
  heroHeadline: string;
  heroSubheadline: string;
  editorialIntro: string;
  icon: string;
}

export const CATEGORY_LIST: CategoryInfo[] = [
  {
    slug: 'visual-design',
    name: 'Visual & Design',
    shortTitle: 'Visual & Design Tools',
    seoTitle: 'Best Visual & Design AI Tools for E-Commerce (2026) | EcomStacks',
    seoDescription:
      'Compare the best AI product photography, video ad makers, mockups, and visual design tools for e-commerce brands and creators. Includes pricing, pros & cons, and user reviews.',
    heroHeadline: 'Best Visual & Design AI Tools',
    heroSubheadline:
      'Curated AI product photo studios, video ad generators, background removers, and brand visual suites built to boost storefront conversion rates.',
    editorialIntro:
      'High-converting product visuals are the single fastest lever for improving click-through rates and product page trust. Below is our vetted collection of AI photography studios, on-model fashion generators, video ad creators, and creative editors—each with transparent pricing breakdowns, pros & cons, and verified reviews.',
    icon: 'palette',
  },
  {
    slug: 'copywriting-marketing',
    name: 'Copywriting & Marketing',
    shortTitle: 'Copywriting & Marketing Tools',
    seoTitle: 'Best Copywriting & Marketing Tools for E-Commerce (2026) | EcomStacks',
    seoDescription:
      'Discover top email marketing, SMS retention, AI copywriting, and growth marketing tools for Shopify, DTC brands, and online sellers. Compare pricing and alternatives.',
    heroHeadline: 'Best Copywriting & Marketing Tools',
    heroSubheadline:
      'Retention platforms, SMS & email engines, AI writing assistants, and conversion copy tools that turn storefront traffic into repeat customers.',
    editorialIntro:
      'Acquiring clicks is expensive—converting and retaining buyers is where profitable brands win. Explore our curated lineup of email automation, SMS marketing, AI copywriting, and draft review tools evaluated on real features, pricing tiers, and practical workflows.',
    icon: 'campaign',
  },
  {
    slug: 'store-optimization',
    name: 'Store Optimization',
    shortTitle: 'Store Optimization Tools',
    seoTitle: 'Best Store Optimization Tools for Shopify & E-Commerce (2026) | EcomStacks',
    seoDescription:
      'Explore high-impact CRO, landing page builders, upsell engines, social proof apps, and catalog utilities for Shopify, Amazon, and eBay sellers.',
    heroHeadline: 'Best Store Optimization & CRO Tools',
    heroSubheadline:
      'Landing page builders, smart upsell engines, analytics dashboards, review platforms, and catalog utilities designed to lift AOV and conversion rate.',
    editorialIntro:
      'Small improvements in checkout conversion, average order value, and catalog accuracy compound across every visitor your store receives. Compare vetted store optimization platforms spanning page builders, personalized cart upsells, attribution analytics, and marketplace catalog checkers.',
    icon: 'trending_up',
  },
  {
    slug: 'automation',
    name: 'Automation',
    shortTitle: 'E-Commerce & AI Automation Tools',
    seoTitle: 'Best E-Commerce & AI Automation Tools (2026) | EcomStacks',
    seoDescription:
      'Compare the best AI gateways, customer support helpdesks, workflow automations, and operational tools for scaling lean online businesses.',
    heroHeadline: 'Best E-Commerce & AI Automation Tools',
    heroSubheadline:
      'AI routing gateways, automated support desks, operational suites, and workflow tools that let lean teams and solo founders scale effortlessly.',
    editorialIntro:
      'Modern lean brands compete with large teams by automating repetitive support, routing AI models reliably, and streamlining backend operations. Browse our reviewed automation platforms with honest pros, drawbacks, pricing models, and direct alternatives.',
    icon: 'bolt',
  },
];

export function getCategoryBySlug(slug: string): CategoryInfo | undefined {
  const normalized = (slug || '').toLowerCase().trim();
  return CATEGORY_LIST.find((c) => c.slug === normalized);
}

export function categoryToSlug(categoryName: string): string {
  const normalized = (categoryName || '').toLowerCase().trim();
  const match = CATEGORY_LIST.find((c) => c.name.toLowerCase() === normalized);
  return match ? match.slug : 'visual-design';
}
