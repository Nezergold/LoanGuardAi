import { Router } from 'express';
import { asyncHandler } from '../lib/asyncHandler';
import { emailComplaint } from '../services/email.service';

export const emailRouter = Router();

/** POST /api/email/complaint — email a redacted complaint draft. */
emailRouter.post(
  '/complaint',
  asyncHandler(async (req, res) => {
    const user = res.locals.user as { email?: string | null } | null | undefined;
    const result = await emailComplaint({
      body: req.body,
      userEmail: user?.email ?? null,
    });
    res.json(result);
  })
);
