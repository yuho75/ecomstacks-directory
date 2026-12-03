/**
 * Central source of truth for EcomStacks Live PayPal Subscription Plan IDs.
 * Uses distinct env var names so any legacy $49 Vercel env var never overrides the new $19/mo & $149/yr plans.
 */
export const PAYPAL_FEATURED_MONTHLY_PLAN_ID =
  process.env.NEXT_PUBLIC_PAYPAL_FEATURED_19_PLAN_ID || 'P-2PX456196J1361313NMINUFQ';

export const PAYPAL_PREMIUM_ANNUAL_PLAN_ID =
  process.env.NEXT_PUBLIC_PAYPAL_PREMIUM_149_PLAN_ID || 'P-9NP51374940431710NMINUFY';
