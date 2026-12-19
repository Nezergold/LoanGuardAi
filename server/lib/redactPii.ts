const PHONE_PATTERN = /(\+?\d[\d\s-]{7,}\d)/g;
const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

export interface RedactionResult {
  redacted: string;
  count: number;
}

/** Masks phone numbers and email addresses before text leaves the server. */
export function redactPii(input: string): RedactionResult {
  let count = 0;

  const redacted = input
    .replace(PHONE_PATTERN, () => {
      count++;
      return '[PHONE REDACTED]';
    })
    .replace(EMAIL_PATTERN, () => {
      count++;
      return '[EMAIL REDACTED]';
    });

  return { redacted, count };
}
