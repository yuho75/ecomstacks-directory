import { supabaseAdmin, supabase } from '@/lib/supabase';

export const EARLY_BIRD_LIMIT = 100;

export interface EarlyBirdStatus {
  totalApproved: number;
  limit: number;
  remaining: number;
  isEarlyBirdActive: boolean; // true if totalApproved < 100
}

/**
 * Retrieves the live count of approved tools to dynamically govern
 * the Early Bird Free vs. Paid Standard ($9.99) pricing state.
 */
export async function getEarlyBirdStatus(): Promise<EarlyBirdStatus> {
  const isBypass = process.env.NEXT_PUBLIC_MOCK_BYPASS === 'true';
  const isPlaceholder = !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');

  if (isPlaceholder || isBypass) {
    return {
      totalApproved: 54,
      limit: EARLY_BIRD_LIMIT,
      remaining: EARLY_BIRD_LIMIT - 54,
      isEarlyBirdActive: true,
    };
  }

  try {
    const client = supabaseAdmin || supabase;
    const { count, error } = await client
      .from('items')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'approved');

    const totalApproved = (!error && typeof count === 'number') ? count : 54;
    const isEarlyBirdActive = totalApproved < EARLY_BIRD_LIMIT;
    const remaining = Math.max(0, EARLY_BIRD_LIMIT - totalApproved);

    return {
      totalApproved,
      limit: EARLY_BIRD_LIMIT,
      remaining,
      isEarlyBirdActive,
    };
  } catch (err) {
    console.error('Error fetching early bird status:', err);
    return {
      totalApproved: 54,
      limit: EARLY_BIRD_LIMIT,
      remaining: 46,
      isEarlyBirdActive: true,
    };
  }
}
