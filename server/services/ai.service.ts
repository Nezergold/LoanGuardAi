import { ThinkingLevel } from '@google/genai';
import {
  buildAnalyzePrompt,
  CONTRACT_ANALYSIS_SCHEMA,
  CONTRACT_ANALYSIS_SYSTEM_INSTRUCTION,
} from '../ai/contractSchema';
import { HttpError } from '../lib/errors';
import { getGeminiClient, GEMINI_MODEL } from '../lib/gemini';
import { redactPii } from '../lib/redactPii';

const MAX_TERMS_LENGTH = 12000;
const MAX_HISTORY_MESSAGES = 6;

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

function asText(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function parseJsonObject(text: string | undefined): unknown {
  try {
    return JSON.parse((text ?? '{}').trim());
  } catch {
    throw new HttpError(
      502,
      'The AI service returned an unreadable answer. Please try again.'
    );
  }
}

/* ------------------------------------------------------------------ */
/* 1. Contract analysis                                                */
/* ------------------------------------------------------------------ */

export interface AnalyzeInput {
  lender?: string;
  jurisdiction?: string;
  strictness?: string;
  termsText: string;
  permissions?: Record<string, boolean>;
}

export async function analyzeContract(rawBody: unknown): Promise<unknown> {
  const body = asRecord(rawBody);
  const termsText = asText(body.termsText).trim();

  if (!termsText) {
    throw new HttpError(400, 'Please provide loan agreement text to analyze.');
  }
  if (termsText.length > MAX_TERMS_LENGTH) {
    throw new HttpError(
      413,
      `Agreement text is too long. Use ${MAX_TERMS_LENGTH} characters or fewer.`
    );
  }

  const input: AnalyzeInput = {
    lender: asText(body.lender) || undefined,
    jurisdiction: asText(body.jurisdiction) || undefined,
    strictness: asText(body.strictness) || undefined,
    termsText,
    permissions: asRecord(body.permissions) as Record<string, boolean>,
  };

  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: buildAnalyzePrompt(input),
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction: CONTRACT_ANALYSIS_SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
      responseSchema: CONTRACT_ANALYSIS_SCHEMA,
    },
  });

  return parseJsonObject(response.text);
}

/* ------------------------------------------------------------------ */
/* 2. Rights assistant                                                 */
/* ------------------------------------------------------------------ */

export interface ChatHistoryMessage {
  role?: string;
  text?: string;
}

export interface ChatInput {
  message: string;
  dialect?: string;
  jurisdiction?: string;
  context?: string;
  history?: ChatHistoryMessage[];
}

function buildChatSystemInstruction(dialect?: string): string {
  const dialectInstruction =
    dialect === 'pg'
      ? 'Respond in clear, natural, respectful Nigerian Pidgin (accessible to everyday borrowers, accurate on regulatory names like FCCPC and NDPA).'
      : 'Respond in clear, plain English suitable for everyday borrowers.';

  return `You are LoanGuard AI Regulatory Assistant. ${dialectInstruction} Ground your explanation in factual consumer credit and data protection rules: Nigeria (FCCPC 2025 Digital Lending Regulations, NDPA 2023), Zambia (Bank of Zambia consumer credit directives, Data Protection Act 2021), Zimbabwe (RBZ microfinance rules, Cyber & Data Protection Act 2021). When the message includes details of a loan contract under review, base your answer on those details (score, fees, clauses, permissions) and refer to them directly. Never claim to provide formal legal advice, never ask for BVN/NIN/bank credentials, and keep answers concise (2-4 crisp sentences).`;
}

function formatHistory(history: unknown): string {
  if (!Array.isArray(history)) return '';

  return history
    .slice(-MAX_HISTORY_MESSAGES)
    .map((entry: ChatHistoryMessage) => {
      const speaker = entry?.role === 'user' ? 'Borrower' : 'LoanGuard AI';
      return `${speaker}: ${asText(entry?.text)}`;
    })
    .join('\n');
}

export async function answerRightsQuestion(
  rawBody: unknown
): Promise<{ reply: string }> {
  const body = asRecord(rawBody);
  const message = asText(body.message).trim();

  if (!message) {
    throw new HttpError(400, 'Message is required.');
  }

  const dialect = asText(body.dialect);
  const jurisdiction = asText(body.jurisdiction);
  const contractContext = asText(body.context).trim().slice(0, 2500);
  const priorContext = formatHistory(body.history);

  const prompt = [
    priorContext ? `Recent conversation:\n${priorContext}\n` : '',
    contractContext
      ? `Loan contract under review (from the LoanGuard analyzer):\n${contractContext}\n`
      : '',
    `Borrower jurisdiction focus: ${
      jurisdiction ||
      'Nigeria (FCCPC & NDPC), Zambia (BOZ), Zimbabwe (RBZ)'
    }`,
    `Borrower question: ${message}`,
  ]
    .filter(Boolean)
    .join('\n');

  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction: buildChatSystemInstruction(dialect),
    },
  });

  return { reply: (response.text ?? '').trim() };
}

/* ------------------------------------------------------------------ */
/* 3. Complaint wording                                                */
/* ------------------------------------------------------------------ */

export interface ComplaintInput {
  regulator?: string;
  lender?: string;
  notes: string;
  evidence?: string[];
}

export async function polishComplaint(
  rawBody: unknown
): Promise<{ polishedSummary: string; maskedCount: number }> {
  const body = asRecord(rawBody);
  const notes = asText(body.notes);

  if (!notes.trim()) {
    throw new HttpError(400, 'Observed facts are required.');
  }

  const regulator = asText(body.regulator);
  const lender = asText(body.lender);
  const evidenceList = Array.isArray(body.evidence)
    ? body.evidence.filter((item): item is string => typeof item === 'string')
    : [];

  // Mask phone numbers and email addresses before the text leaves the server.
  const { redacted, count } = redactPii(notes);

  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: `Rewrite the following borrower complaint notes into a concise, neutral, factual 3-sentence regulator summary addressed to ${
      regulator || 'FCCPC (Nigeria)'
    } regarding lender "${lender || 'Named Digital Lender'}". Preserve all [PHONE REDACTED] and [EMAIL REDACTED] placeholders verbatim and never invent personal details.\n\nNotes: ${redacted}\nSelected Evidence: ${evidenceList.join(', ')}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction:
        'You draft objective, factual consumer protection filings. Never include defamatory words like "scam". Keep redaction tokens intact.',
    },
  });

  return {
    polishedSummary: (response.text ?? redacted).trim(),
    maskedCount: count,
  };
}
