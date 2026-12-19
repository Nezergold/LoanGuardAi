import { Router } from 'express';
import { env } from '../config/env';
import { apiNotFoundHandler } from '../middleware/errorHandler';
import { createRateLimit } from '../middleware/rateLimit';
import { requireAuth } from '../middleware/requireAuth';
import { analyzeRouter } from './analyze.route';
import { chatRouter } from './chat.route';
import { complaintRouter } from './complaint.route';
import { emailRouter } from './email.route';
import { healthRouter } from './health.route';

export const apiRouter = Router();

/* Public: service status. */
apiRouter.use(healthRouter);

/*
 * AI routes. Both guards run for every AI call:
 *  - requireAuth checks the Supabase token when the server has Supabase keys
 *    (it is a pass-through in local demo mode);
 *  - rate limiting stops one user from using up the Gemini quota.
 */
const aiGuards = [
  requireAuth,
  createRateLimit({ limit: env.aiRateLimitPerMinute, windowMs: 60_000 }),
];

apiRouter.use('/analyze', ...aiGuards, analyzeRouter);
apiRouter.use('/chat', ...aiGuards, chatRouter);
apiRouter.use('/complaint-polish', ...aiGuards, complaintRouter);

/* Email route: same sign-in guard, with a smaller limit to stop spam. */
const emailGuards = [
  requireAuth,
  createRateLimit({ limit: 5, windowMs: 10 * 60_000 }),
];
apiRouter.use('/email', ...emailGuards, emailRouter);

apiRouter.use(apiNotFoundHandler);
