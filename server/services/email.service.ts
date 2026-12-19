import { HttpError } from '../lib/errors';
import { sendEmail } from '../lib/email';

/** Fixed regulator addresses. The client picks a code, not a raw address. */
export const REGULATOR_ADDRESSES: Record<string, { name: string; email: string }> = {
  ng: { name: 'FCCPC (Nigeria)', email: 'complaints@fccpc.gov.ng' },
  zm: { name: 'BOZ (Zambia)', email: 'complaints@boz.zm' },
  zw: { name: 'RBZ (Zimbabwe)', email: 'complaints@rbz.co.zw' },
};

const MAX_DRAFT_LENGTH = 12000;
const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

function asText(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

export interface ComplaintEmailInput {
  body: unknown;
  /** Email of the signed-in Supabase user, when the server checked a token. */
  userEmail?: string | null;
}

export interface ComplaintEmailResult {
  ok: boolean;
  to: string;
  id: string;
}

/**
 * Email a redacted complaint draft.
 * - sendTo "regulator": sends to the fixed address for the chosen regulator.
 *   The borrower's email is set as Reply-To.
 * - sendTo "self": sends a copy to the borrower.
 */
export async function emailComplaint(
  input: ComplaintEmailInput
): Promise<ComplaintEmailResult> {
  const body = asRecord(input.body);

  const regulatorId = asText(body.regulator).trim().toLowerCase();
  const regulator = REGULATOR_ADDRESSES[regulatorId];
  if (!regulator) {
    throw new HttpError(400, 'Choose a valid regulator: ng, zm or zw.');
  }

  const draft = asText(body.draft).trim();
  if (!draft) {
    throw new HttpError(400, 'The complaint draft is empty.');
  }
  if (draft.length > MAX_DRAFT_LENGTH) {
    throw new HttpError(413, 'The complaint draft is too long to email.');
  }

  const sendTo = asText(body.sendTo) === 'self' ? 'self' : 'regulator';
  const typedEmail = asText(body.selfEmail).trim().toLowerCase();
  const validTyped = EMAIL_PATTERN.test(typedEmail) ? typedEmail : '';
  const signedInEmail = asText(input.userEmail).trim().toLowerCase();
  const sender = signedInEmail || validTyped;

  let to: string;
  if (sendTo === 'regulator') {
    to = regulator.email;
  } else {
    to = sender;
    if (!to) {
      throw new HttpError(400, 'Add your email address so we can send you a copy.');
    }
  }

  const lender = asText(body.lender).trim() || 'Named Digital Lender';
  const subject = (
    sendTo === 'regulator'
      ? `Consumer Credit Review — ${lender}`
      : `Your LoanGuard complaint draft — ${lender}`
  ).slice(0, 180);

  const text =
    sendTo === 'regulator'
      ? draft
      : `Copy of your LoanGuard complaint draft. Send it to ${regulator.name} <${regulator.email}> when you are ready.\n\n${draft}`;

  const result = await sendEmail({
    to,
    subject,
    text,
    replyTo: sendTo === 'regulator' && sender ? sender : undefined,
  });

  return { ok: true, to, id: result.id };
}
