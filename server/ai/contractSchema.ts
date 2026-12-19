import { Type } from '@google/genai';

/** Response schema for the 6-factor contract analysis. */
export const CONTRACT_ANALYSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    score: { type: Type.INTEGER },
    tier: { type: Type.STRING, description: 'LOW, MEDIUM, or HIGH' },
    estimatedApr: { type: Type.INTEGER },
    tenorLabel: { type: Type.STRING },
    factors: {
      type: Type.OBJECT,
      properties: {
        costAndFees: { type: Type.INTEGER },
        dataAndPermissions: { type: Type.INTEGER },
        harassmentRisk: { type: Type.INTEGER },
        tenorAndCoolingOff: { type: Type.INTEGER },
      },
      required: [
        'costAndFees',
        'dataAndPermissions',
        'harassmentRisk',
        'tenorAndCoolingOff',
      ],
    },
    flaggedClauses: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          phrase: {
            type: Type.STRING,
            description: 'Exact verbatim substring from Agreement Text',
          },
          reasonIndex: {
            type: Type.INTEGER,
            description: '0 for Cost/Tenor, 1 for Data/Harassment',
          },
        },
        required: ['phrase', 'reasonIndex'],
      },
    },
    reasons: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          detail: { type: Type.STRING },
        },
        required: ['title', 'detail'],
      },
    },
    verdictEnglish: { type: Type.STRING },
    verdictPidgin: { type: Type.STRING },
    statutoryFlagsSummary: { type: Type.STRING },
  },
  required: [
    'score',
    'tier',
    'estimatedApr',
    'tenorLabel',
    'factors',
    'flaggedClauses',
    'reasons',
    'verdictEnglish',
    'verdictPidgin',
    'statutoryFlagsSummary',
  ],
};

export const CONTRACT_ANALYSIS_SYSTEM_INSTRUCTION =
  'You are LoanGuard AI, an objective consumer credit forensic analyst covering Nigeria (FCCPC / NDPA 2023), Zambia (Bank of Zambia / Data Protection Act 2021), and Zimbabwe (RBZ / Cyber & Data Protection Act 2021). Always output valid JSON matching the schema.';

export function buildAnalyzePrompt(input: {
  lender?: string;
  jurisdiction?: string;
  strictness?: string;
  termsText: string;
  permissions?: unknown;
}): string {
  return `Analyze the following digital loan agreement and requested mobile permissions under ${input.jurisdiction || 'NG FCCPC'} consumer credit rules with strictness "${input.strictness || 'balanced'}".

Lender: ${input.lender || 'Unnamed Digital Lender'}
Requested App Permissions: ${JSON.stringify(input.permissions || {})}
Agreement Text:
"""
${input.termsText.slice(0, 6000)}
"""

Requirements:
1. Extract exact verbatim phrases from the Agreement Text that pose fee, tenor, privacy, or harassment risks. Each phrase MUST appear verbatim inside the Agreement Text so it can be highlighted with a yellow marker pen.
2. Score 0-100 overall risk (higher = riskier) and 4 sub-factors (costAndFees, dataAndPermissions, harassmentRisk, tenorAndCoolingOff).
3. Estimate effective annual percentage rate (estimatedApr integer) and concise tenorLabel (e.g. "7d", "30d", "90d").
4. Never call a lender a "scam" or give legal advice—present factual risk indicators.
5. Provide plain-language verdicts in both Standard English and Nigerian Pidgin.`;
}
