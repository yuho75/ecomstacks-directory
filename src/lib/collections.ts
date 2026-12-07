export interface CollectionFaq {
  question: string;
  answer: string;
}

export interface CollectionInfo {
  slug: string;
  shortName: string;
  badgeLabel: string;
  seoTitle: string;
  seoDescription: string;
  heroHeadline: string;
  heroSubheadline: string;
  buyingGuide: string[];
  faqs: CollectionFaq[];
  icon: string;
  primaryCategorySlug: string;
  /** Optional whitelist of item categories (case-insensitive) */
  allowedCategories?: string[];
  /** Case-insensitive keyword phrases matched against title + description */
  includeKeywords: string[];
  /** Optional explicit title substrings that always belong in this collection */
  includeTitles?: string[];
  /** Case-insensitive phrases that exclude irrelevant/novelty items */
  excludeKeywords?: string[];
}

export interface CollectionToolItem {
  id: string;
  title: string;
  url: string;
  description: string;
  image_url: string;
  category: string;
  email: string;
  status: string;
  tier?: string;
  created_at: string;
  detailed_overview?: string | null;
}

export const COLLECTION_LIST: CollectionInfo[] = [
  {
    slug: 'ai-product-photography',
    shortName: 'AI Product Photography',
    badgeLabel: 'Product Photography',
    seoTitle: 'Best AI Product Photography Tools for Shopify & E-Commerce (2026) | EcomStacks',
    seoDescription:
      'Compare the best AI product photography studios, lifestyle scene generators, and mockup tools for Shopify, Amazon, and DTC brands. Side-by-side pricing, reviews, and direct links.',
    heroHeadline: 'Best AI Product Photography Tools for E-Commerce',
    heroSubheadline:
      'Turn simple phone snaps or raw white-background packshots into studio-grade lifestyle scenes, hero banners, and marketplace-ready product listings in seconds.',
    buyingGuide: [
      'For fast lifestyle backgrounds from a single product PNG, prioritize tools with consistent lighting shadows and brand-color presets (e.g., Pebblely, Flair AI, Photoroom).',
      'For apparel, jewelry, or catalog consistency across dozens of SKUs, choose reference-led studios and listing generators that preserve exact label typography and product proportions.',
      'Always test your hardest SKU (reflective glass, metallic packaging, or fine text) on a free tier before committing to a monthly credit pack.',
    ],
    faqs: [
      {
        question: 'Can AI product photography replace a traditional studio shoot for Shopify stores?',
        answer:
          'For 80% of catalog, social ad, and seasonal campaign visuals, modern AI photography studios match studio lighting at a fraction of the cost. Most DTC brands still keep one crisp real photo per SKU as the input reference and use AI to generate unlimited lifestyle variations.',
      },
      {
        question: 'Which AI product photo tools are best for Amazon and Walmart listings?',
        answer:
          'Marketplace sellers need clean white backgrounds, compliant aspect ratios, and infographic callouts. Tools like Layouta, ListingPic, Photoroom, and Claid.ai focus specifically on marketplace compliance and high-resolution clarity.',
      },
      {
        question: 'How do AI product photo tools handle product labels and text?',
        answer:
          'Top e-commerce studios lock your original product pixels in place (inpainting only the background and shadows) so your brand logo and label text never warp or hallucinate.',
      },
    ],
    icon: 'photo_camera',
    primaryCategorySlug: 'visual-design',
    allowedCategories: ['Visual & Design'],
    includeKeywords: [
      'product photo',
      'product photography',
      'product image',
      'product visual',
      'product asset',
      'studio shot',
      'listing image',
      'mockup',
      'flat lay',
      'ghost mannequin',
      'on-model',
      'phone snap',
      'fashion photography',
    ],
    includeTitles: [
      'pebblely',
      'photoroom',
      'pixelcut',
      'flair ai',
      'claid.ai',
      'photoshoot.app',
      'vintefy',
      'h3img',
      'layouta',
      'listingpic',
      'aivx',
      'herofab',
      'ghost mannequin tool',
      'auteo',
      'flowpix',
      'orisu',
    ],
    excludeKeywords: ['real estate', 'face score', 'psl score', 'meme', 'anniversary', 'angry dance', 'bouncy hair'],
  },
  {
    slug: 'ai-fashion-apparel-tools',
    shortName: 'AI Fashion & Apparel',
    badgeLabel: 'Fashion & Apparel',
    seoTitle: 'Best AI Fashion Model & Ghost Mannequin Tools for Clothing Brands (2026) | EcomStacks',
    seoDescription:
      'Discover top AI ghost mannequin editors, on-model fashion photo generators, and apparel studio tools for Shopify clothing, jewelry, and DTC fashion brands.',
    heroHeadline: 'Best AI Fashion Model & Ghost Mannequin Tools',
    heroSubheadline:
      'Transform flat-lay garment photos into invisible ghost mannequins, diverse on-model lookbooks, and high-converting fashion product pages without booking models.',
    buyingGuide: [
      'Start with ghost mannequin and flat-lay cleanup tools when you need clean, uniform collection grids across hundreds of garments.',
      'Use reference-led on-model generators (like Herofab, Photoshoot.app, or AIVX) to test multiple model aesthetics and seasonal settings for Meta and TikTok ads.',
      'Check fabric drape, stitching accuracy, and skin-tone consistency at full zoom before publishing PDP hero images.',
    ],
    faqs: [
      {
        question: 'What is an AI ghost mannequin tool for clothing stores?',
        answer:
          'An AI ghost mannequin tool removes hangers, mannequins, or flat-lay wrinkles and reconstructs the hollow 3D neck/collar interior so garments look professionally shot on an invisible model.',
      },
      {
        question: 'Are AI fashion models allowed on Shopify and Meta Ads?',
        answer:
          'Yes. Shopify, Meta, and TikTok allow AI-generated on-model product visuals as long as the actual garment fit, color, and material accurately represent what the customer receives.',
      },
      {
        question: 'Can solo clothing brands generate lookbooks from one smartphone photo?',
        answer:
          'Yes—modern tools like Herofab, Vintefy, Ghost Mannequin Tool, and Photoshoot.app are built specifically to turn a single well-lit smartphone photo into studio-grade on-model or ghost mannequin images.',
      },
    ],
    icon: 'checkroom',
    primaryCategorySlug: 'visual-design',
    allowedCategories: ['Visual & Design'],
    includeKeywords: [
      'fashion',
      'apparel',
      'clothing',
      'garment',
      'ghost mannequin',
      'flat lay',
      'on-model',
      'jewellery',
      'jewelry',
      'shirts',
      'hoodies',
      'lookbook',
    ],
    includeTitles: ['ghost mannequin tool', 'herofab', 'photoshoot.app', 'aivx', 'vintefy', 'toolbox pod'],
    excludeKeywords: ['face score', 'psl score', 'meme', 'real estate', 'bouncy hair'],
  },
  {
    slug: 'ecommerce-video-ads',
    shortName: 'AI Video Ads & UGC',
    badgeLabel: 'Video Ads & UGC',
    seoTitle: 'Best AI Video Ad & UGC Generators for E-Commerce Brands (2026) | EcomStacks',
    seoDescription:
      'Compare top AI video ad makers, UGC generators, product video editors, and social reel studios for TikTok, Instagram Reels, and Meta e-commerce campaigns.',
    heroHeadline: 'Best AI Video Ad & UGC Generators for E-Commerce',
    heroSubheadline:
      'Ship scroll-stopping TikTok, Reels, and Meta video creatives directly from product URLs or static photos—without waiting weeks for creator turnarounds.',
    buyingGuide: [
      'For rapid creative testing on Meta and TikTok, pick URL-to-ad tools (like Nereo, Orisu, or Reeling) that output multiple hook variations from a single product page.',
      'For product tutorials, explainer videos, and repurposing customer testimonials, consider avatar and clipping studios such as Synthesia or GlossAi.',
      'Pair your video generator with a fast browser captioner, upscaler, or watermark/audio cleaner to polish creatives before launching paid traffic.',
    ],
    faqs: [
      {
        question: 'Do AI-generated UGC and product video ads actually convert?',
        answer:
          'When used for top-of-funnel hook testing and product demonstrations, AI video creatives let solo brands test 5x–10x more angles per week at a fraction of traditional creator fees. Winning hooks can later be reshot with live creators if needed.',
      },
      {
        question: 'Can I turn a single product photo or Shopify URL into a video ad?',
        answer:
          'Yes. Tools like Nereo, Orisu, Auteo, and Predis.ai pull product details or animate a single product shot into ready-to-run vertical ads for Reels and TikTok.',
      },
      {
        question: 'Which free or browser-based tools help finish product videos fast?',
        answer:
          'Lightweight utilities like Editing.video, VideoUpscaler.dev, WatermarkRemoverVideo, and VoiceEnhancer let you caption, upscale, and clean audio directly in the browser.',
      },
    ],
    icon: 'movie',
    primaryCategorySlug: 'visual-design',
    includeKeywords: [
      'video ad',
      'ugc',
      'product video',
      'short video',
      'video reels',
      'video scheduler',
      'ad studio',
      'ai video',
      'video editor',
      'video watermark',
      'upscaler',
      'viral social media shorts',
    ],
    includeTitles: [
      'nereo',
      'reeling',
      'orisu',
      'predis.ai',
      'glossai',
      'synthesia',
      'cliptalk',
      'voravideo',
      'editing.video',
      'videoupscaler.dev',
      'watermarkremovervideo',
      'flowpix',
      'auteo',
      'sceneflare',
      'onehop',
      'dramafork',
    ],
    excludeKeywords: ['angry dance', 'anniversary', 'meme', 'bouncy hair', 'face score', 'psl score'],
  },
  {
    slug: 'background-remover-image-upscalers',
    shortName: 'Background Removers & Upscalers',
    badgeLabel: 'Image Cleanup',
    seoTitle: 'Best Background Removers & Product Image Upscalers for E-Commerce (2026) | EcomStacks',
    seoDescription:
      'Compare fast AI background removers, marketplace image upscalers, browser photo editors, and watermark cleaners built for online sellers.',
    heroHeadline: 'Best Background Removers & Product Image Upscalers',
    heroSubheadline:
      'Clean up supplier photos, sharpen low-resolution catalog images, remove distracting backgrounds, and prep marketplace-compliant assets in seconds.',
    buyingGuide: [
      'For high-volume supplier or user-generated catalog photos, choose dedicated upscalers and enhancers like Claid.ai, Photoroom, or Pixelcut.',
      'Need zero-signup browser speed for quick listing fixes? Check lightweight web utilities like H3Img, ListingPic, or WatermarkRemoverVideo.',
      'Always verify edge sharpness around hair, transparent bottles, and thin straps—that is where specialized e-commerce editors beat generic tools.',
    ],
    faqs: [
      {
        question: 'Why do e-commerce stores need specialized image upscalers instead of standard resizing?',
        answer:
          'Standard resizing blurs product textures and makes supplier images fail Amazon or Shopify zoom quality checks. AI upscalers reconstruct crisp fabric, packaging, and surface details at 2x–4x resolution.',
      },
      {
        question: 'Which tools remove product backgrounds cleanest for Shopify & Amazon?',
        answer:
          'Photoroom, Pixelcut, Claid.ai, and H3Img specialize in clean product cutouts and pure white (#FFFFFF) backgrounds required by major marketplaces.',
      },
    ],
    icon: 'auto_fix_high',
    primaryCategorySlug: 'visual-design',
    allowedCategories: ['Visual & Design'],
    includeKeywords: [
      'background remov',
      'upscal',
      'image editor',
      'photo editing',
      'image checker',
      'watermark',
      'edit product',
      'reference images',
    ],
    includeTitles: [
      'photoroom',
      'pixelcut',
      'claid.ai',
      'h3img',
      'listingpic',
      'flowpix',
      'image to prompt',
      'watermarkremovervideo',
      'videoupscaler.dev',
      'chatgpt image',
      'image 2',
    ],
    excludeKeywords: ['real estate', 'face score', 'psl score', 'meme', 'anniversary', 'angry dance', 'bouncy hair'],
  },
  {
    slug: 'shopify-email-sms-marketing',
    shortName: 'Email & SMS Marketing',
    badgeLabel: 'Email & SMS',
    seoTitle: 'Best Shopify Email & SMS Marketing Tools & Klaviyo Alternatives (2026) | EcomStacks',
    seoDescription:
      'Compare top email automation, SMS retention, list verification, and AI copywriting tools for Shopify and DTC e-commerce brands.',
    heroHeadline: 'Best Shopify Email & SMS Marketing Tools',
    heroSubheadline:
      'Recover abandoned carts, automate post-purchase retention flows, clean bounce-prone lists, and write higher-converting campaigns without bloating your marketing budget.',
    buyingGuide: [
      'If you want all-in-one Shopify lifecycle flows with deep segmentation, Klaviyo remains the benchmark—while lean teams often pair focused SMS (Postscript) or leaner email engines (Sequenzy).',
      'Before importing legacy customer lists or running cold/win-back campaigns, verify addresses with a dedicated email validator to protect sender reputation.',
      'Pair your sending platform with conversion-trained AI copywriting tools (Jasper, Copy.ai) to ship seasonal campaigns and A/B subject lines faster.',
    ],
    faqs: [
      {
        question: 'What is the highest-ROI email flow to set up first on a new Shopify store?',
        answer:
          'Start with three core automated flows: Welcome Series (for popup signups), Abandoned Checkout Recovery, and Post-Purchase Review/Cross-sell. Together they typically drive 20%–35% of total store revenue.',
      },
      {
        question: 'Should small DTC brands add SMS marketing alongside email?',
        answer:
          'Yes—once you have steady daily traffic, SMS tools like Postscript or Klaviyo SMS deliver much faster open rates for flash drops, restock alerts, and cart recovery.',
      },
    ],
    icon: 'mail',
    primaryCategorySlug: 'copywriting-marketing',
    includeKeywords: [
      'email',
      'sms',
      'klaviyo',
      'copywriter',
      'copywriting',
      'ad creatives',
      'marketing os',
      'transactional',
    ],
    includeTitles: [
      'klaviyo',
      'postscript',
      'sequenzy',
      'email validation llc',
      'copy.ai',
      'jasper',
      'adcreative.ai',
    ],
    excludeKeywords: ['essay'],
  },
  {
    slug: 'shopify-cro-landing-pages',
    shortName: 'Shopify CRO & Landing Pages',
    badgeLabel: 'CRO & Upsells',
    seoTitle: 'Best Shopify Landing Page Builders, Upsells & CRO Tools (2026) | EcomStacks',
    seoDescription:
      'Boost conversion rate and average order value with vetted Shopify landing page builders, behavioral popups, AI upsells, quizzes, reviews, and attribution tools.',
    heroHeadline: 'Best Shopify Landing Page Builders & CRO Tools',
    heroSubheadline:
      'Convert more paid traffic into buyers and raise average order value (AOV) with fast landing page builders, smart popups, social proof reviews, and personalized cart upsells.',
    buyingGuide: [
      'Fix landing page speed and message match first using dedicated Shopify builders like Instant or PageFly before scaling ad spend.',
      'Layer social proof (Loox photo/video reviews) and zero-party data capture (Alia Popups or Octane AI quizzes) to lift both conversion rate and email opt-in rate.',
      'Track true profit impact across Meta, TikTok, and Google Ads with attribution dashboards like Triple Whale or ThoughtMetric.',
    ],
    faqs: [
      {
        question: 'What is the fastest way to improve Shopify conversion rate without redesigning my entire theme?',
        answer:
          'Start by sending paid ad traffic to a dedicated high-converting landing page (via Instant or PageFly), adding photo reviews above the fold (Loox), and capturing exiting visitors with a smart behavioral popup (Alia).',
      },
      {
        question: 'How do AI upsell and quiz apps increase Average Order Value (AOV)?',
        answer:
          'Tools like Rebuy recommend complementary items directly inside the slide-out cart and checkout, while Octane AI quizzes match shoppers to curated bundles—typically lifting AOV by 10%–25%.',
      },
    ],
    icon: 'trending_up',
    primaryCategorySlug: 'store-optimization',
    includeKeywords: [
      'landing page',
      'page builder',
      'popup',
      'upsell',
      'personalization',
      'merchandising',
      'quizzes',
      'reviews app',
      'semantic search',
      'attribution',
      'roas',
      'conversion',
    ],
    includeTitles: [
      'pagefly',
      'instant',
      'rebuy',
      'alia popups',
      'loox',
      'octane ai',
      'omnisearch',
      'triple whale',
      'thoughtmetric',
      'adcreative.ai',
    ],
    excludeKeywords: ['essay', 'coding'],
  },
  {
    slug: 'amazon-marketplace-seller-tools',
    shortName: 'Marketplace & Seller Ops',
    badgeLabel: 'Seller Operations',
    seoTitle: 'Best Amazon, Shopify & Marketplace Seller Tools (2026) | EcomStacks',
    seoDescription:
      'Explore essential profit margin calculators, bulk catalog managers, listing image checkers, and marketplace operations tools for Amazon, Walmart, eBay, and Shopify sellers.',
    heroHeadline: 'Best Amazon & Marketplace Seller Operations Tools',
    heroSubheadline:
      'Protect unit margins, validate catalog CSVs and fitment data, automate bulk product updates, and prepare compliant marketplace listing images faster.',
    buyingGuide: [
      'Calculate exact landed fees, VAT, and net profit per SKU before launching ads using focused seller calculators like Seller-Margin.',
      'Avoid costly catalog errors and listing suppressions with pre-upload checkers and bulk managers (Matrixify, ListingPic, Parts File Check).',
      'Streamline multi-channel operations and fulfillment syncs with workflow engines like Alloy Automation and ZAXIUS.',
    ],
    faqs: [
      {
        question: 'Which tools save the most time when managing hundreds of Shopify or marketplace SKUs?',
        answer:
          'Bulk spreadsheet tools like Matrixify, automated fitment/CSV validators like Parts File Check, and automated listing generators like Layouta eliminate hours of repetitive manual catalog edits.',
      },
      {
        question: 'How can marketplace sellers verify product image compliance before uploading?',
        answer:
          'Browser-based checkers like ListingPic and enhancers like Claid.ai inspect resolution, dimensions, and framing so listings pass Amazon, Walmart, and eBay rules on the first upload.',
      },
    ],
    icon: 'inventory_2',
    primaryCategorySlug: 'store-optimization',
    includeKeywords: [
      'marketplace',
      'amazon',
      'walmart',
      'seller',
      'margin',
      'bulk data',
      'fitment',
      'catalog',
      'fulfillment',
      'listing image',
      'global trade',
    ],
    includeTitles: [
      'seller-margin',
      'zaxius',
      'matrixify',
      'listingpic',
      'layouta',
      'parts file check',
      'alloy automation',
      'claid.ai',
      'omnisearch',
      'triple whale',
    ],
    excludeKeywords: ['real estate', 'hospitality'],
  },
  {
    slug: 'ai-customer-support-automation',
    shortName: 'AI Support & Automation',
    badgeLabel: 'Support & Ops AI',
    seoTitle: 'Best AI Customer Support, Helpdesk & E-Commerce Automation Tools (2026) | EcomStacks',
    seoDescription:
      'Compare AI customer support chatbots, e-commerce helpdesks, voice receptionists, and no-code store automation platforms built for lean online brands.',
    heroHeadline: 'Best AI Customer Support & E-Commerce Automation Tools',
    heroSubheadline:
      'Resolve repetitive order-status tickets on autopilot, connect Shopify to fulfillment and marketing stacks, and run lean store operations 24/7.',
    buyingGuide: [
      'Centralize email, chat, and social DMs with an e-commerce-native helpdesk like Gorgias so agents see Shopify order history beside every ticket.',
      'Deflect repetitive "Where is my order?" and return questions using conversational AI support agents like Tidio Lyro or 24/7 AI voice tools like VoiceFleet.',
      'Connect your storefront, warehouse, and analytics stack with no-code workflow engines like Alloy Automation and Matrixify.',
    ],
    faqs: [
      {
        question: 'How much support volume can an e-commerce AI chatbot realistically automate?',
        answer:
          'Modern e-commerce AI agents like Tidio Lyro and Gorgias automation typically resolve 40%–70% of repetitive order-tracking, sizing, and return-policy questions automatically while escalating complex issues to humans.',
      },
      {
        question: 'What is the difference between a general helpdesk and an e-commerce helpdesk?',
        answer:
          'E-commerce helpdesks connect natively to Shopify, WooCommerce, and shipping carriers so you can issue refunds, edit orders, or check tracking numbers directly inside the ticket without switching tabs.',
      },
    ],
    icon: 'support_agent',
    primaryCategorySlug: 'automation',
    allowedCategories: ['Automation'],
    includeKeywords: [
      'helpdesk',
      'customer support',
      'customer service',
      'chatbot',
      'voice receptionist',
      'automation engine',
      'bulk data',
      'attribution',
      'email and sms',
      'marketplace sellers',
    ],
    includeTitles: [
      'gorgias',
      'tidio lyro',
      'voicefleet',
      'alloy automation',
      'matrixify',
      'klaviyo',
      'triple whale',
      'thoughtmetric',
      'zaxius',
    ],
    excludeKeywords: ['coding-skills', 'world clock', 'jsonl', 'hospitality', 'unofficial'],
  },
];

export function getCollectionBySlug(slug: string): CollectionInfo | undefined {
  const normalized = (slug || '').toLowerCase().trim();
  return COLLECTION_LIST.find((c) => c.slug === normalized);
}

/** Deterministic matcher: works on current 81 tools and automatically picks up future approved tools */
export function matchCollectionItems<T extends CollectionToolItem>(
  collection: CollectionInfo,
  items: T[]
): T[] {
  const allowedCats = collection.allowedCategories?.map((c) => c.toLowerCase().trim());
  const titleSet = (collection.includeTitles || []).map((t) => t.toLowerCase().trim());
  const incKws = collection.includeKeywords.map((k) => k.toLowerCase());
  const excKws = (collection.excludeKeywords || []).map((k) => k.toLowerCase());

  const matched = items.filter((item) => {
    const titleLower = (item.title || '').toLowerCase().trim();
    const descLower = (item.description || '').toLowerCase();
    const catLower = (item.category || '').toLowerCase().trim();
    const blob = `${titleLower} ${descLower}`;

    if (excKws.some((ex) => blob.includes(ex))) {
      return false;
    }

    if (titleSet.some((t) => titleLower === t || titleLower.includes(t))) {
      return true;
    }

    if (allowedCats && allowedCats.length > 0 && !allowedCats.includes(catLower)) {
      return false;
    }

    return incKws.some((kw) => blob.includes(kw));
  });

  // Sort: Premium (2) > Featured (1) > Standard (0), then newest first
  const tierRank = (t?: string) => (t === 'premium' ? 2 : t === 'featured' ? 1 : 0);
  return matched.sort((a, b) => {
    const diff = tierRank(b.tier) - tierRank(a.tier);
    if (diff !== 0) return diff;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

/** Find all collections that a specific tool belongs to (for internal linking on /items/[id]) */
export function getCollectionsForItem(item: CollectionToolItem): CollectionInfo[] {
  return COLLECTION_LIST.filter((col) => matchCollectionItems(col, [item]).length > 0);
}
