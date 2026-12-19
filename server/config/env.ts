import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));

export const PROJECT_ROOT = path.resolve(SERVER_DIR, '..');
export const DIST_DIR = path.resolve(PROJECT_ROOT, 'dist');

const nodeEnv = process.env.NODE_ENV ?? 'development';

/** True when a value is empty or still holds a template placeholder. */
function isPlaceholder(value: string): boolean {
  return !value || /^(MY_|YOUR_)/.test(value) || value === 'undefined';
}

const supabaseUrl = (
  process.env.SUPABASE_URL ??
  process.env.VITE_SUPABASE_URL ??
  ''
).trim();
const supabaseAnonKey = (
  process.env.SUPABASE_ANON_KEY ??
  process.env.VITE_SUPABASE_ANON_KEY ??
  ''
).trim();

export const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: Number(process.env.PORT) || 3000,
  host: process.env.HOST ?? '127.0.0.1',
  geminiApiKey: (process.env.GEMINI_API_KEY ?? '').trim(),
  geminiModel: (process.env.GEMINI_MODEL ?? '').trim() || 'gemini-3.5-flash',
  supabaseUrl,
  supabaseAnonKey,
  aiRateLimitPerMinute: Number(process.env.AI_RATE_LIMIT_PER_MINUTE) || 20,
  resendApiKey: (process.env.RESEND_API_KEY ?? '').trim(),
  emailFrom:
    (process.env.EMAIL_FROM ?? '').trim() ||
    'LoanGuard <onboarding@resend.dev>',
} as const;

/** True when the Gemini key is set and is not the template placeholder. */
export function isGeminiKeyConfigured(): boolean {
  return !isPlaceholder(env.geminiApiKey);
}

/** True when the Resend email key is set and is not the template placeholder. */
export function isEmailConfigured(): boolean {
  return !isPlaceholder(env.resendApiKey);
}

/**
 * True when the server can check Supabase access tokens.
 * The server reads SUPABASE_URL / SUPABASE_ANON_KEY, or the shared
 * VITE_ names, so one pair of values in `.env` covers both sides.
 */
export function isServerSupabaseConfigured(): boolean {
  return (
    /^https?:\/\//i.test(env.supabaseUrl) &&
    !isPlaceholder(supabaseUrl) &&
    !isPlaceholder(env.supabaseAnonKey) &&
    env.supabaseAnonKey.length > 30
  );
}
