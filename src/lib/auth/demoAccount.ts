import type { JurisdictionCode, UserSession } from '../../types/loanguard';

/**
 * Demo credentials for this build.
 * This is a client-side demo gate, not real authentication.
 * Replace it with a server-side auth provider before production use.
 */
export interface DemoAccount {
  email: string;
  password: string;
  displayName: string;
  country: JurisdictionCode;
}

export const DEMO_ACCOUNT: DemoAccount = {
  email: 'demo@loanguard.africa',
  password: 'LoanGuard2026',
  displayName: 'Contract Analyzer',
  country: 'NG FCCPC',
};

export type AuthResult =
  | { ok: true; session: UserSession }
  | { ok: false; error: string; needsConfirmation?: boolean };

export const GUEST_SESSION: UserSession = {
  signedIn: false,
  displayName: '',
  email: '',
  country: 'NG FCCPC',
  provider: 'guest',
};

export function authenticateDemoAccount(
  email: string,
  password: string
): AuthResult {
  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail || !password) {
    return { ok: false, error: 'Enter your email and password.' };
  }

  if (
    normalizedEmail !== DEMO_ACCOUNT.email ||
    password !== DEMO_ACCOUNT.password
  ) {
    return {
      ok: false,
      error: 'Wrong email or password. Use the demo details below.',
    };
  }

  return {
    ok: true,
    session: {
      signedIn: true,
      displayName: DEMO_ACCOUNT.displayName,
      email: DEMO_ACCOUNT.email,
      country: DEMO_ACCOUNT.country,
      provider: 'local',
    },
  };
}
