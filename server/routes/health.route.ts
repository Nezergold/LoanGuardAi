import { Router } from 'express';
import {
  isEmailConfigured,
  isGeminiKeyConfigured,
  isServerSupabaseConfigured,
} from '../config/env';

export const healthRouter = Router();

/**
 * GET /api/health
 * Tells the frontend (and uptime checks) that the API is up, and which
 * server-side services are switched on.
 */
healthRouter.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'loanguard-api',
    version: '1.0.0',
    time: new Date().toISOString(),
    capabilities: {
      ai: { available: isGeminiKeyConfigured() },
      email: { available: isEmailConfigured() },
      authRequired: isServerSupabaseConfigured(),
    },
  });
});
