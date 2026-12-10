'use strict';
'use server';

import { supabaseAdmin } from '@/lib/supabase';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

/**
 * Server Action: Approves a pending tool submission.
 * Verifies admin credentials, changes status to 'approved',
 * and instantly revalidates the homepage and detail page cache.
 */
export async function approveItem(id: string, secretKey: string | null) {
  const adminSecret = process.env.ADMIN_SECRET_KEY || 'secret-key-123';
  
  const cookieStore = cookies();
  const session = cookieStore.get('ecomstacks_admin_session');
  const isSessionAuthenticated = session?.value === 'authenticated';

  if (!isSessionAuthenticated && secretKey !== adminSecret) {
    throw new Error('Unauthorized administrative action.');
  }

  const isBypass = process.env.NEXT_PUBLIC_MOCK_BYPASS === 'true';
  const isPlaceholder = !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');

  let aiEnriched = false;
  let reviewsInserted = 0;

  if (isPlaceholder || isBypass) {
    const { updateMockItemStatus } = await import('@/lib/mockDb');
    const updated = await updateMockItemStatus(id, 'approved');
    if (!updated) {
      throw new Error('Item not found in mock database.');
    }
  } else {
    // 1. Fetch the item's fields to check if AI enrichment is needed
    const { data: itemData, error: fetchError } = await supabaseAdmin
      .from('items')
      .select('title, url, description, category, detailed_overview, key_features, email')
      .eq('id', id)
      .single();

    if (fetchError || !itemData) {
      throw new Error(`Failed to retrieve item details: ${fetchError?.message || 'Not found'}`);
    }

    // Check if structured detailed_overview + deep_dive already exist
    let hasFullOverview = false;
    const rawOverview = (itemData.detailed_overview || '').trim();
    if (rawOverview.startsWith('{')) {
      try {
        const parsed = JSON.parse(rawOverview);
        if (
          parsed.overview &&
          parsed.target_audience &&
          Array.isArray(parsed.pros) && parsed.pros.length > 0 &&
          Array.isArray(parsed.cons) && parsed.cons.length > 0 &&
          parsed.pricing &&
          Array.isArray(parsed.deep_dive) && parsed.deep_dive.length > 0
        ) {
          hasFullOverview = true;
        }
      } catch {
        hasFullOverview = false;
      }
    }

    // Check existing reviews count for this item
    const { count: existingReviewsCount } = await supabaseAdmin
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .eq('item_id', id);

    const needsReviews = (existingReviewsCount || 0) === 0;
    const needsEnrichment = !hasFullOverview || !itemData.key_features || itemData.key_features.length < 3 || needsReviews;

    const updatePayload: Record<string, any> = {
      status: 'approved',
    };

    // 2. Automatically generate missing overview, deep_dive, key_features, and 4 customer reviews via Gemini
    if (needsEnrichment) {
      try {
        const { generateToolDetailsWithAI } = await import('@/lib/gemini');
        const generated = await generateToolDetailsWithAI(
          itemData.title,
          itemData.url,
          itemData.description || '',
          itemData.category || ''
        );

        if (generated) {
          if (!hasFullOverview) {
            updatePayload.detailed_overview = JSON.stringify(generated.detailed_overview_json);
          }
          if (!itemData.key_features || itemData.key_features.length < 3) {
            updatePayload.key_features = generated.key_features.slice(0, 3);
            updatePayload.key_features_descriptions = generated.key_features_descriptions.slice(0, 3);
          }

          if (needsReviews && Array.isArray(generated.reviews) && generated.reviews.length > 0) {
            const topFour = generated.reviews.slice(0, 4);
            updatePayload.rating = 5.0;
            updatePayload.rating_count = topFour.length;
            updatePayload.customer_review = topFour[0]?.content || null;
            updatePayload.customer_review_author = topFour[0]?.author || null;
            updatePayload.customer_review_2 = topFour[1]?.content || null;
            updatePayload.customer_review_2_author = topFour[1]?.author || null;

            const reviewRows = topFour.map((rev) => ({
              item_id: id,
              author: String(rev.author || 'Alex Morgan').split(',')[0].trim(),
              rating: typeof rev.rating === 'number' ? Math.min(5, Math.max(4, Math.round(rev.rating))) : 5,
              content: String(rev.content || '').trim(),
              status: 'approved',
            }));

            const { error: revError } = await supabaseAdmin.from('reviews').insert(reviewRows);
            if (revError) {
              console.error('Failed to auto-insert generated reviews:', revError);
            } else {
              reviewsInserted = reviewRows.length;
            }
          }

          aiEnriched = true;
        }
      } catch (aiErr) {
        console.error('AI auto-enrichment during approval failed (continuing approval):', aiErr);
      }
    }

    // 3. Approve the item (with any AI-enriched fields)
    const { error } = await supabaseAdmin
      .from('items')
      .update(updatePayload)
      .eq('id', id);

    if (error) {
      throw new Error(`Database error: ${error.message}`);
    }

    // 4. Send Approval welcome email to the tool owner via Resend
    try {
      const { sendApprovalEmail } = await import('@/lib/emails');
      await sendApprovalEmail(itemData.email, itemData.title, id);
    } catch (emailErr) {
      console.error('Failed to send approval email:', emailErr);
    }
  }

  // Instantly revalidate the Landing Page, Pricing (Early Bird count), Detail Page, Buying Guides, and Admin cache
  try {
    revalidatePath('/');
    revalidatePath('/pricing');
    revalidatePath('/best');
    revalidatePath(`/items/${id}`);
    revalidatePath('/admin');
  } catch (revalErr) {
    console.warn('Revalidation warning:', revalErr);
  }

  return { success: true, aiEnriched, reviewsInserted };
}

/**
 * Server Action: Manually triggers Gemini AI enrichment (Overview, In-Depth Review,
 * Key Features, and 4 initial Customer Reviews) for an already-approved or pending tool
 * when auto-enrichment was missed or needs regeneration.
 */
export async function enrichItemWithAI(id: string, secretKey: string | null) {
  const adminSecret = process.env.ADMIN_SECRET_KEY || 'secret-key-123';
  const cookieStore = cookies();
  const isSessionAuth = cookieStore.get('ecomstacks_admin_session')?.value === 'authenticated';
  const isKeyAuth = secretKey === adminSecret;

  if (!isSessionAuth && !isKeyAuth) {
    throw new Error('Unauthorized: Invalid admin credentials.');
  }

  const isBypass = process.env.NEXT_PUBLIC_MOCK_BYPASS === 'true';
  const isPlaceholder =
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');

  if (isPlaceholder || isBypass) {
    return { success: false, error: 'AI enrichment requires live Supabase mode.' };
  }

  const { data: itemData, error: fetchError } = await supabaseAdmin
    .from('items')
    .select('*')
    .eq('id', id)
    .single();

  if (fetchError || !itemData) {
    throw new Error('Tool not found in database.');
  }

  const { count: existingReviewsCount } = await supabaseAdmin
    .from('reviews')
    .select('*', { count: 'exact', head: true })
    .eq('item_id', id);

  const needsReviews = (existingReviewsCount || 0) === 0;

  const { generateToolDetailsWithAI } = await import('@/lib/gemini');
  const generated = await generateToolDetailsWithAI(
    itemData.title,
    itemData.url,
    itemData.description || '',
    itemData.category || ''
  );

  if (!generated) {
    return {
      success: false,
      aiEnriched: false,
      reviewsInserted: 0,
      error: 'Gemini AI 응답을 받지 못했습니다. 잠시 후 다시 시도해 주세요.',
    };
  }

  const updatePayload: Record<string, any> = {
    detailed_overview: JSON.stringify(generated.detailed_overview_json),
    key_features: generated.key_features.slice(0, 3),
    key_features_descriptions: generated.key_features_descriptions.slice(0, 3),
  };

  let reviewsInserted = 0;
  if (needsReviews && Array.isArray(generated.reviews) && generated.reviews.length > 0) {
    const topFour = generated.reviews.slice(0, 4);
    updatePayload.rating = 5.0;
    updatePayload.rating_count = topFour.length;
    updatePayload.customer_review = topFour[0]?.content || null;
    updatePayload.customer_review_author = topFour[0]?.author || null;
    updatePayload.customer_review_2 = topFour[1]?.content || null;
    updatePayload.customer_review_2_author = topFour[1]?.author || null;

    const reviewRows = topFour.map((rev) => ({
      item_id: id,
      author: String(rev.author || 'Alex Morgan').split(',')[0].trim(),
      rating: typeof rev.rating === 'number' ? Math.min(5, Math.max(4, Math.round(rev.rating))) : 5,
      content: String(rev.content || '').trim(),
      status: 'approved',
    }));

    const { error: revError } = await supabaseAdmin.from('reviews').insert(reviewRows);
    if (!revError) {
      reviewsInserted = reviewRows.length;
    } else {
      console.error('Failed to insert generated reviews during manual enrich:', revError);
    }
  }

  const { error: updateErr } = await supabaseAdmin
    .from('items')
    .update(updatePayload)
    .eq('id', id);

  if (updateErr) {
    throw new Error(`Database update failed: ${updateErr.message}`);
  }

  try {
    revalidatePath('/');
    revalidatePath('/best');
    revalidatePath(`/items/${id}`);
    revalidatePath('/admin');
  } catch (revalErr) {
    console.warn('Revalidation warning:', revalErr);
  }

  return {
    success: true,
    aiEnriched: true,
    reviewsInserted,
    detailed_overview: updatePayload.detailed_overview,
    key_features: updatePayload.key_features,
    key_features_descriptions: updatePayload.key_features_descriptions,
  };
}

/**
 * Server Action: Rejects a pending tool submission.
 * Verifies admin credentials, changes status to 'rejected',
 * and instantly revalidates the homepage cache.
 */
export async function rejectItem(id: string, secretKey: string | null) {
  const adminSecret = process.env.ADMIN_SECRET_KEY || 'secret-key-123';
  
  const cookieStore = cookies();
  const session = cookieStore.get('ecomstacks_admin_session');
  const isSessionAuthenticated = session?.value === 'authenticated';

  if (!isSessionAuthenticated && secretKey !== adminSecret) {
    throw new Error('Unauthorized administrative action.');
  }

  const isBypass = process.env.NEXT_PUBLIC_MOCK_BYPASS === 'true';
  const isPlaceholder = !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');

  if (isPlaceholder || isBypass) {
    const { updateMockItemStatus } = await import('@/lib/mockDb');
    const updated = await updateMockItemStatus(id, 'rejected');
    if (!updated) {
      throw new Error('Item not found in mock database.');
    }
  } else {
    const { error } = await supabaseAdmin
      .from('items')
      .update({ status: 'rejected' })
      .eq('id', id);

    if (error) {
      throw new Error(`Database error: ${error.message}`);
    }
  }

  // Instantly revalidate the lists
  revalidatePath('/');

  return { success: true };
}

/**
 * Server Action: Validates administrator credentials and sets an HTTP-only session cookie.
 */
export async function loginAdmin(usernameInput: string, passwordInput: string) {
  const adminUser = process.env.ADMIN_USERNAME || 'admin';
  const adminPass = process.env.ADMIN_PASSWORD || 'admin123';

  if (usernameInput === adminUser && passwordInput === adminPass) {
    const cookieStore = cookies();
    cookieStore.set('ecomstacks_admin_session', 'authenticated', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/'
    });
    return { success: true };
  } else {
    return { success: false, error: 'Incorrect username or password.' };
  }
}

/**
 * Server Action: Clears the administrator session cookie.
 */
export async function logoutAdmin() {
  const cookieStore = cookies();
  cookieStore.delete('ecomstacks_admin_session');
  redirect('/admin');
}

/**
 * Server Action: Clears the administrator session cookie and redirects to the home page.
 */
export async function logoutAndRedirectToHome() {
  const cookieStore = cookies();
  cookieStore.delete('ecomstacks_admin_session');
  redirect('/');
}

/**
 * Server Action: Manually updates all attributes of a listing from the Admin Panel.
 * Verifies administrative credentials, updates Supabase/MockDB, and revalidates Next.js cache.
 */
export async function updateItemAdmin(id: string, updates: any, secretKey: string | null) {
  const adminSecret = process.env.ADMIN_SECRET_KEY || 'secret-key-123';
  
  const cookieStore = cookies();
  const session = cookieStore.get('ecomstacks_admin_session');
  const isSessionAuthenticated = session?.value === 'authenticated';

  if (!isSessionAuthenticated && secretKey !== adminSecret) {
    throw new Error('Unauthorized administrative action.');
  }

  const isBypass = process.env.NEXT_PUBLIC_MOCK_BYPASS === 'true';
  const isPlaceholder = !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');

  if (isPlaceholder || isBypass) {
    const { updateMockItemFullDetails } = await import('@/lib/mockDb');
    const updated = await updateMockItemFullDetails(id, updates);
    if (!updated) {
      throw new Error('Item not found in mock database.');
    }
  } else {
    const { error } = await supabaseAdmin
      .from('items')
      .update(updates)
      .eq('id', id);

    if (error) {
      throw new Error(`Database error: ${error.message}`);
    }
  }

  // Instantly revalidate Landing Page lists and the tool's detailed page
  revalidatePath('/');
  revalidatePath(`/items/${id}`);

  return { success: true };
}



export async function approveReview(id: string, secretKey: string | null) {
  const adminSecret = process.env.ADMIN_SECRET_KEY || 'secret-key-123';
  const cookieStore = cookies();
  const session = cookieStore.get('ecomstacks_admin_session');
  const isSessionAuthenticated = session?.value === 'authenticated';

  if (!isSessionAuthenticated && secretKey !== adminSecret) {
    throw new Error('Unauthorized');
  }

  const isBypass = process.env.NEXT_PUBLIC_MOCK_BYPASS === 'true';
  const isPlaceholder = !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');

  if (isBypass || isPlaceholder) {
    const { updateMockReviewStatus } = await import('@/lib/mockDb');
    await updateMockReviewStatus(id, 'approved');
  } else {
    const { error } = await supabaseAdmin.from('reviews').update({ status: 'approved' }).eq('id', id);
    if (error) throw new Error(`Database error: ${error.message}`);
  }

  try {
    revalidatePath('/');
    revalidatePath('/admin');
  } catch (e) {
    console.warn('Revalidate warning:', e);
  }
  return { success: true };
}

export async function rejectReview(id: string, secretKey: string | null) {
  const adminSecret = process.env.ADMIN_SECRET_KEY || 'secret-key-123';
  const cookieStore = cookies();
  const session = cookieStore.get('ecomstacks_admin_session');
  const isSessionAuthenticated = session?.value === 'authenticated';

  if (!isSessionAuthenticated && secretKey !== adminSecret) {
    throw new Error('Unauthorized');
  }

  const isBypass = process.env.NEXT_PUBLIC_MOCK_BYPASS === 'true';
  const isPlaceholder = !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');

  if (isBypass || isPlaceholder) {
    const { updateMockReviewStatus } = await import('@/lib/mockDb');
    await updateMockReviewStatus(id, 'rejected');
  } else {
    const { error } = await supabaseAdmin.from('reviews').update({ status: 'rejected' }).eq('id', id);
    if (error) throw new Error(`Database error: ${error.message}`);
  }

  try {
    revalidatePath('/');
    revalidatePath('/admin');
  } catch (e) {
    console.warn('Revalidate warning:', e);
  }
  return { success: true };
}

export async function deleteReview(id: string, secretKey: string | null) {
  const adminSecret = process.env.ADMIN_SECRET_KEY || 'secret-key-123';
  const cookieStore = cookies();
  const session = cookieStore.get('ecomstacks_admin_session');
  const isSessionAuthenticated = session?.value === 'authenticated';

  if (!isSessionAuthenticated && secretKey !== adminSecret) {
    throw new Error('Unauthorized');
  }

  const isBypass = process.env.NEXT_PUBLIC_MOCK_BYPASS === 'true';
  const isPlaceholder = !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');

  if (isBypass || isPlaceholder) {
    const { deleteMockReview } = await import('@/lib/mockDb');
    await deleteMockReview(id);
  } else {
    const { error } = await supabaseAdmin.from('reviews').delete().eq('id', id);
    if (error) throw new Error(`Database error: ${error.message}`);
  }

  try {
    revalidatePath('/');
    revalidatePath('/admin');
  } catch (e) {
    console.warn('Revalidate warning:', e);
  }
  return { success: true };
}
