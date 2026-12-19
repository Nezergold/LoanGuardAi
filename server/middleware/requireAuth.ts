import type { NextFunction, Request, Response } from 'express';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { env, isServerSupabaseConfigured } from '../config/env';
import { HttpError } from '../lib/errors';

let verifier: SupabaseClient | null = null;

/** Supabase client that only checks access tokens (no session storage). */
function getTokenVerifier(): SupabaseClient {
  if (!verifier) {
    verifier = createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return verifier;
}

export interface AuthLocals {
  user?: User | null;
}

/**
 * Checks the Supabase access token that the frontend sends as
 * `Authorization: Bearer <token>`.
 *
 * When Supabase is not set on the server (local demo mode), the request is
 * allowed and `res.locals.user` is null.
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!isServerSupabaseConfigured()) {
    res.locals.user = null;
    next();
    return;
  }

  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';

  if (!token) {
    next(new HttpError(401, 'Sign in to use this feature.'));
    return;
  }

  try {
    const { data, error } = await getTokenVerifier().auth.getUser(token);
    if (error || !data.user) {
      next(new HttpError(401, 'Your session has expired. Sign in again.'));
      return;
    }
    res.locals.user = data.user;
    next();
  } catch {
    next(new HttpError(401, 'Could not check your session. Sign in again.'));
  }
}
