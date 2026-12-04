import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://wtufznrvehzqdyjkqcnm.supabase.co';
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'sb_secret_D_4E211d0a_43ba_44c1_b4b1_a26d7ba2b8bc';

// Use service role key as a fallback for the public client on the server side if anon key is a placeholder
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY !== 'placeholder-anon-key'
    ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    : supabaseServiceRoleKey;

// Disable Next.js 14 default fetch Data Cache for Supabase REST calls so cron & admin queries always read fresh DB state
const noStoreFetch: typeof fetch = (input, init) => {
  return fetch(input, { ...init, cache: 'no-store' });
};

// Public Supabase client for reading approved items (keeps static/ISR homepage fast)
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Administrative/Service Supabase client for backend/cron/admin queries (always bypasses Next.js 14 Data Cache)
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
  global: { fetch: noStoreFetch },
});
