import type { Request, RequestHandler, Response } from 'express';
import { HttpError } from '../lib/errors';

interface WindowState {
  count: number;
  resetAt: number;
}

export interface RateLimitOptions {
  /** Max requests per key inside one window. */
  limit: number;
  /** Window length in milliseconds. */
  windowMs: number;
}

/**
 * Small in-memory limiter for AI routes. One key per signed-in user, or per
 * IP address when there is no user. For multi-instance hosting, move this
 * counter to a shared store (for example Redis or Supabase).
 */
export function createRateLimit(options: RateLimitOptions): RequestHandler {
  const windows = new Map<string, WindowState>();

  return (req: Request, res: Response, next) => {
    const now = Date.now();
    const user = res.locals.user as { id?: string } | null | undefined;
    const key = user?.id || req.ip || 'unknown';

    const current = windows.get(key);
    const state =
      current && current.resetAt > now
        ? current
        : { count: 0, resetAt: now + options.windowMs };

    state.count += 1;
    windows.set(key, state);

    res.setHeader('X-RateLimit-Limit', String(options.limit));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, options.limit - state.count)));

    if (windows.size > 5000) {
      for (const [entryKey, entry] of windows) {
        if (entry.resetAt <= now) windows.delete(entryKey);
      }
    }

    if (state.count > options.limit) {
      next(new HttpError(429, 'Too many requests. Wait a minute, then try again.'));
      return;
    }

    next();
  };
}
