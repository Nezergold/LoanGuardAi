/**
 * Typed API endpoints for the Express server in `server/routes`.
 * Pages call these functions instead of using `postJson` directly, so the
 * request and response shapes live in one place.
 */

import type {
  Dialect,
  FlaggedClause,
  JurisdictionCode,
  StrictnessMode,
} from '../../types/loanguard';
import { getJson, postJson } from './client';

/* ----------------------------- /api/health ----------------------------- */

export interface ApiHealth {
  ok: boolean;
  service: string;
  version: string;
  time: string;
  capabilities: {
    ai: { available: boolean };
    email?: { available: boolean };
    authRequired: boolean;
  };
}

export function getApiHealth(): Promise<ApiHealth> {
  return getJson<ApiHealth>('/api/health', 'Cannot reach the LoanGuard API.');
}

/* ----------------------------- /api/analyze ---------------------------- */

export interface AnalyzeRequest {
  lender: string;
  jurisdiction: JurisdictionCode;
  strictness: StrictnessMode;
  termsText: string;
  permissions: {
    contacts: boolean;
    sms: boolean;
    photos: boolean;
  };
}

export interface AnalyzeResponse {
  tier?: string;
  score?: number;
  estimatedApr?: number;
  tenorLabel?: string;
  statutoryFlagsSummary?: string;
  factors?: {
    costAndFees?: number;
    dataAndPermissions?: number;
    harassmentRisk?: number;
    tenorAndCoolingOff?: number;
  };
  flaggedClauses?: FlaggedClause[];
  reasons?: { title: string; detail: string }[];
  verdictEnglish?: string;
  verdictPidgin?: string;
}

export function analyzeContract(payload: AnalyzeRequest): Promise<AnalyzeResponse> {
  return postJson<AnalyzeResponse>(
    '/api/analyze',
    payload,
    'Contract review service unavailable.'
  );
}

/* ------------------------------ /api/chat ------------------------------ */

export interface ChatRequest {
  message: string;
  dialect: Dialect;
  jurisdiction?: string;
  /** Contract review details from the analyzer, when the question is about a loan. */
  context?: string;
  history?: { role: string; text: string }[];
}

export interface ChatResponse {
  reply?: string;
}

export function askRightsAssistant(payload: ChatRequest): Promise<ChatResponse> {
  return postJson<ChatResponse>(
    '/api/chat',
    payload,
    'Unable to reach regulatory guidance desk.'
  );
}

/* ------------------------ /api/complaint-polish ------------------------ */

export interface ComplaintPolishRequest {
  regulator: string;
  lender: string;
  notes: string;
  evidence: string[];
}

export interface ComplaintPolishResponse {
  polishedSummary?: string;
  maskedCount?: number;
}

export function polishComplaintSummary(
  payload: ComplaintPolishRequest
): Promise<ComplaintPolishResponse> {
  return postJson<ComplaintPolishResponse>(
    '/api/complaint-polish',
    payload,
    'Could not refine complaint notes.'
  );
}

/* ------------------------ /api/email/complaint ------------------------- */

export interface SendComplaintEmailRequest {
  regulator: 'ng' | 'zm' | 'zw';
  lender: string;
  draft: string;
  /** Send to the regulator office, or send a copy to the borrower. */
  sendTo: 'regulator' | 'self';
  selfEmail?: string;
}

export interface SendComplaintEmailResponse {
  ok: boolean;
  to: string;
  id?: string;
}

export function sendComplaintEmail(
  payload: SendComplaintEmailRequest
): Promise<SendComplaintEmailResponse> {
  return postJson<SendComplaintEmailResponse>(
    '/api/email/complaint',
    payload,
    'Could not send the email. Please try again.'
  );
}
