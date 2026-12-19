import { GoogleGenAI } from '@google/genai';
import { env, isGeminiKeyConfigured } from '../config/env';
import { HttpError } from './errors';

/** Model used for every AI call. Change it with GEMINI_MODEL in `.env`. */
export const GEMINI_MODEL = env.geminiModel;

let client: GoogleGenAI | null = null;

/** True when the server has a Gemini key and the AI routes can work. */
export function isAiAvailable(): boolean {
  return isGeminiKeyConfigured();
}

/** Shared Gemini client. Throws a clear error when the key is missing. */
export function getGeminiClient(): GoogleGenAI {
  if (!isGeminiKeyConfigured()) {
    throw new HttpError(
      503,
      'GEMINI_API_KEY is not set. Add it to .env and restart the server.'
    );
  }

  if (!client) {
    client = new GoogleGenAI({
      apiKey: env.geminiApiKey,
      httpOptions: {
        headers: { 'User-Agent': 'loanguard-web/1.0' },
      },
    });
  }

  return client;
}
