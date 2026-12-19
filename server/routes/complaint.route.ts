import { Router } from 'express';
import { asyncHandler } from '../lib/asyncHandler';
import { polishComplaint } from '../services/ai.service';

export const complaintRouter = Router();

/** POST /api/complaint-polish — PII-redacted regulator summary. */
complaintRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const result = await polishComplaint(req.body);
    res.json(result);
  })
);
