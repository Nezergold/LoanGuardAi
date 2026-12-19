import { Router } from 'express';
import { asyncHandler } from '../lib/asyncHandler';
import { analyzeContract } from '../services/ai.service';

export const analyzeRouter = Router();

/** POST /api/analyze — AI six-factor contract scan. */
analyzeRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const result = await analyzeContract(req.body);
    res.json(result);
  })
);
