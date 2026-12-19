import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = String(import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const rawKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

function looksRealUrl(value: string): boolean {
  return /^https?:\/\/.+/i.test(value) && !value.includes('YOUR_');
}

function looksRealKey(value: string): boolean {
  return value.length > 30 && !value.includes('YOUR_');
}

/**
 * True when the Supabase URL and anon key are set in `.env`.
 * When false, the app runs in local demo mode and stores data in the browser.
 */
export const isSupabaseConfigured =
  looksRealUrl(rawUrl) && looksRealKey(rawKey);

/**
 * Shared Supabase client, or null when the project is not configured yet.
 * The anon key is safe in the browser: row-level security protects each table.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/**
 * Access token of the signed-in Supabase user, or null in local demo mode.
 * The API sends it as `Authorization: Bearer <token>` on AI requests.
 */
export async function getAccessToken(): Promise<string | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

/** The client for code paths that only run when Supabase is configured. */
export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.'
    );
  }
  return supabase;
}
