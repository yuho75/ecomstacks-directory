/**
 * Central source of truth for EcomStacks Live PayPal Subscription Plan IDs.
 * Uses distinct env var names so legacy Vercel env vars never override the active $9/mo & $79/yr plans.
 */
export const PAYPAL_FEATURED_MONTHLY_PLAN_ID =
  process.env.NEXT_PUBLIC_PAYPAL_FEATURED_9_PLAN_ID || 'P-1LN75671TP604014LNMNWLTA';

export const PAYPAL_PREMIUM_ANNUAL_PLAN_ID =
  process.env.NEXT_PUBLIC_PAYPAL_PREMIUM_79_PLAN_ID || 'P-1BV34554CX0781001NMNWLTA';
