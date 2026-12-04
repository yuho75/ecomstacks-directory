import { supabaseAdmin } from '@/lib/supabase';

export interface RecordPaymentInput {
  itemId?: string | null;
  amount: number;
  currency?: string;
  tier: 'standard' | 'featured' | 'premium';
  paymentType: 'one_time' | 'subscription_initial' | 'subscription_renewal';
  paypalRef: string;
  paidAt?: string;
}

/**
 * Safely logs a verified PayPal payment into the optional `payments` ledger table.
 * Uses `paypal_ref` upsert so webhook retries never double-count revenue.
 * Fails silently if the `payments` table has not been created in Supabase yet.
 */
export async function recordPayment(input: RecordPaymentInput): Promise<void> {
  try {
    const isPlaceholder =
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');
    if (isPlaceholder) return;

    const ref = String(input.paypalRef || '').trim();
    if (!ref || ref.startsWith('mock_') || ref.startsWith('free_submission_')) return;

    const { error } = await supabaseAdmin
      .from('payments')
      .upsert(
        {
          item_id: input.itemId || null,
          amount: Number(input.amount.toFixed(2)),
          currency: input.currency || 'USD',
          tier: input.tier,
          payment_type: input.paymentType,
          paypal_ref: ref,
          paid_at: input.paidAt || new Date().toISOString(),
        },
        { onConflict: 'paypal_ref', ignoreDuplicates: true }
      );

    if (error && !String(error.code || '').includes('PGRST205')) {
      console.warn('Payment ledger insert warning:', error.message);
    }
  } catch (err) {
    console.warn('Payment ledger logging skipped:', err);
  }
}
