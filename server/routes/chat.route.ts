import { Router } from 'express';
import { asyncHandler } from '../lib/asyncHandler';
import { answerRightsQuestion } from '../services/ai.service';

export const chatRouter = Router();

/** POST /api/chat — regulatory assistant in English or Nigerian Pidgin. */
chatRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const result = await answerRightsQuestion(req.body);
    res.json(result);
  })
);
