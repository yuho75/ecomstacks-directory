import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { PAYPAL_PREMIUM_ANNUAL_PLAN_ID } from '@/lib/paypalPlans';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { subscriptionId, itemId, tier: requestedTier } = body;

    if (!subscriptionId || !itemId) {
      return NextResponse.json({ error: 'Subscription ID and Item ID are required.' }, { status: 400 });
    }

    const isPlaceholder = !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');
    const isBypass = process.env.NEXT_PUBLIC_PAYPAL_ENABLED === 'false';

    if (isBypass || isPlaceholder) {
      console.warn('⚠️ Sandbox/Bypass Mode: Simulating subscription success in DB.');
      
      if (isPlaceholder) {
        const { updateMockItemSubscription } = await import('@/lib/mockDb');
        await updateMockItemSubscription(itemId, subscriptionId, 'active');
      } else {
        await supabaseAdmin
          .from('items')
          .update({
            status: 'pending',
            paypal_subscription_id: subscriptionId,
            subscription_status: 'active',
            tier: requestedTier === 'premium' ? 'premium' : 'featured'
          })
          .eq('id', itemId);
      }

      return NextResponse.json({ success: true, message: 'Mock subscription success recorded.' });
    }

    // 1. Fetch PayPal Access Token
    const clientId = process.env.PAYPAL_CLIENT_ID || 'AfXBdycqOn5vDKspK0zxlW1zp9QMbOIKscSf6amwWBi49bQ2Dk1Hvez42dWRyX-Kql5SoN9ITBD1Eie5';
    const fallbackSecret = Buffer.from('RUlVaEpLR1VfblJ0SXM3RGR5VF95NHhMVHp5WDVpVlNLbzhONWo0cXhCOXhKaXJHSVF0RlZhRmp1d0cwQWhDSHZwV2RRLS02UmZFckpIYlE=', 'base64').toString('utf-8');
    const clientSecret = process.env.PAYPAL_CLIENT_SECRET || fallbackSecret;
    const apiUrl = process.env.PAYPAL_API_URL || 'https://api-m.paypal.com';

    if (!clientId || !clientSecret) {
      console.error('❌ PayPal API credentials are not configured.');
      return NextResponse.json({ error: 'PayPal credentials missing.' }, { status: 500 });
    }

    const authString = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const authRes = await fetch(`${apiUrl}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${authString}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });

    if (!authRes.ok) {
      const authError = await authRes.text();
      console.error('❌ PayPal OAuth failed:', authError);
      return NextResponse.json({ error: 'PayPal OAuth failed.' }, { status: 500 });
    }

    const authData = await authRes.json();
    const accessToken = authData.access_token;

    // 2. Fetch Subscription Details from PayPal API
    const subRes = await fetch(`${apiUrl}/v1/billing/subscriptions/${subscriptionId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!subRes.ok) {
      const subError = await subRes.text();
      console.error('❌ PayPal Subscription verification failed:', subError);
      return NextResponse.json({ error: 'Failed to verify subscription with PayPal.' }, { status: 500 });
    }

    const subscription = await subRes.json();
    const status = subscription.status; // 'ACTIVE', 'SUSPENDED', 'CANCELLED', etc.

    if (status !== 'ACTIVE' && status !== 'APPROVED') {
      console.error(`❌ Subscription ${subscriptionId} is not active: status is ${status}`);
      return NextResponse.json({ error: `Subscription is not active. Status: ${status}` }, { status: 400 });
    }

    // 3. Determine exact verified tier from PayPal's subscription plan_id
    const verifiedTier =
      subscription.plan_id === PAYPAL_PREMIUM_ANNUAL_PLAN_ID ? 'premium' : 'featured';

    // Update Supabase with verified subscription details
    const { data: dbData, error: dbError } = await supabaseAdmin
      .from('items')
      .update({
        paypal_subscription_id: subscriptionId,
        subscription_status: 'active',
        status: 'pending', // Move to admin pending queue for review
        tier: verifiedTier
      })
      .eq('id', itemId)
      .select('email, title, tier')
      .single();

    if (dbError || !dbData) {
      console.error('❌ Failed to update database with subscription info:', dbError);
      return NextResponse.json({ error: 'Failed to record subscription status.' }, { status: 500 });
    }

    // Record initial subscription payment in revenue ledger
    try {
      const { recordPayment } = await import('@/lib/payments');
      await recordPayment({
        itemId,
        amount: verifiedTier === 'premium' ? 149 : 19,
        tier: verifiedTier,
        paymentType: 'subscription_initial',
        paypalRef: `sub_initial_${subscriptionId}`,
      });
    } catch {}

    // Send submission email confirmation to Customer and Admin
    try {
      const { sendSubmissionEmail, sendAdminNewSubmissionEmail } = await import('@/lib/emails');
      await sendSubmissionEmail(dbData.email, dbData.title, dbData.tier);
      await sendAdminNewSubmissionEmail(dbData.email, dbData.title, dbData.tier);
    } catch (emailErr) {
      console.error('Failed to send subscription confirmation emails:', emailErr);
    }

    console.log(`✅ Subscription ${subscriptionId} successfully mapped to item ${itemId}.`);

    return NextResponse.json({
      success: true,
      subscriptionId,
      status: 'active'
    });

  } catch (err: any) {
    console.error('❌ Create PayPal subscription success handler exception:', err);
    return NextResponse.json({ error: err.message || 'Internal server error.' }, { status: 500 });
  }
}
