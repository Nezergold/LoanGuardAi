import { env, isEmailConfigured } from '../config/env';
import { HttpError } from './errors';

/** Resend free email API. Sends plain text email with one HTTP call. */
const RESEND_API_URL = 'https://api.resend.com/emails';

/** True when the server has a Resend key and can send email. */
export function isEmailAvailable(): boolean {
  return isEmailConfigured();
}

export interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}

export interface SendEmailResult {
  id: string;
}

/** Send one plain text email through Resend. Throws HttpError on failure. */
export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  if (!isEmailConfigured()) {
    throw new HttpError(
      503,
      'Email delivery is not set up. Add RESEND_API_KEY to .env and restart the server.'
    );
  }

  const payload: Record<string, unknown> = {
    from: env.emailFrom,
    to: [input.to],
    subject: input.subject,
    text: input.text,
  };
  if (input.replyTo) payload.reply_to = input.replyTo;

  let response: Response;
  try {
    response = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.resendApiKey}`,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new HttpError(502, 'Cannot reach the email service. Check the server connection.');
  }

  const data = (await response.json().catch(() => ({}))) as {
    id?: unknown;
    message?: unknown;
  };

  if (!response.ok) {
    const reason =
      typeof data.message === 'string' && data.message.trim()
        ? data.message.trim()
        : 'The email service rejected the message.';
    throw new HttpError(502, `Email was not sent. ${reason}`);
  }

  return { id: typeof data.id === 'string' ? data.id : '' };
}
