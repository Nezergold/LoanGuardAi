import { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import type {
  Dialect,
  JurisdictionCode,
  PrivacySettings,
  UserSession,
} from '../types/loanguard';
import {
  authenticateDemoAccount,
  DEMO_ACCOUNT,
  GUEST_SESSION,
  type AuthResult,
} from '../lib/auth/demoAccount';
import {
  clearStorage,
  readStorage,
  STORAGE_KEYS,
  writeStorage,
} from '../lib/storage/localStore';
import { isSupabaseConfigured, supabase } from '../lib/supabase/client';
import {
  ensureProfile,
  updateProfile as updateProfileRow,
  type ProfilePatch,
  type UserProfile,
} from '../lib/supabase/db';

export interface SignUpInput {
  displayName: string;
  email: string;
  country: JurisdictionCode;
  password: string;
}

export type AuthBackend = 'supabase' | 'local';

export interface UseAuth {
  session: UserSession;
  isSignedIn: boolean;
  loading: boolean;
  backend: AuthBackend;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (input: SignUpInput) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  updateProfile: (patch: ProfilePatch) => Promise<void>;
}

/** Turn a Supabase error message into a short, clear sentence. */
function friendlyAuthError(message: string | undefined): string {
  const text = (message ?? '').toLowerCase();
  if (text.includes('invalid login credentials')) {
    return 'Wrong email or password. Check the details and try again.';
  }
  if (text.includes('email not confirmed')) {
    return 'Confirm your email first. Open the link we sent you, then sign in.';
  }
  if (text.includes('user already registered')) {
    return 'This email already has an account. Sign in instead.';
  }
  if (text.includes('password should be at least')) {
    return 'Use a password with at least 8 characters.';
  }
  if (text.includes('unable to validate email') || text.includes('invalid email')) {
    return 'Enter a valid email address.';
  }
  if (text.includes('rate limit') || text.includes('too many')) {
    return 'Too many tries. Wait a minute, then try again.';
  }
  if (text.includes('failed to fetch') || text.includes('network')) {
    return 'Cannot reach the server. Check your internet connection and try again.';
  }
  return message?.trim() || 'Sign in failed. Please try again.';
}

const DEFAULT_PROFILE: UserProfile = {
  displayName: '',
  country: 'NG FCCPC',
  dialect: 'en',
  privacy: {
    saveLocally: true,
    dataSaver: false,
    reduceMotion: false,
    autoDeleteDays: '90',
  },
};

/** Session state. Uses Supabase Auth when configured, otherwise local demo mode. */
export function useAuth(): UseAuth {
  const [session, setSession] = useState<UserSession>(() => {
    if (supabase) return GUEST_SESSION;
    const saved = readStorage<UserSession>(STORAGE_KEYS.session, GUEST_SESSION);
    // Sessions saved by an earlier build keep the old demo label. Rename it once.
    if (saved.displayName === 'Demo Analyst' || saved.displayName === 'Ada Obi') {
      return { ...saved, displayName: DEMO_ACCOUNT.displayName, provider: 'local' };
    }
    return saved.signedIn ? { ...saved, provider: 'local' } : GUEST_SESSION;
  });
  const [loading, setLoading] = useState<boolean>(Boolean(supabase));

  const buildSupabaseSession = useCallback(
    async (user: User, fallback?: Partial<UserProfile>): Promise<UserSession> => {
      let profile: UserProfile | null = null;
      try {
        profile = await ensureProfile(user);
      } catch {
        profile = null;
      }
      const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
      const metaName =
        typeof meta.display_name === 'string' ? meta.display_name.trim() : '';
      return {
        signedIn: true,
        displayName:
          fallback?.displayName ||
          profile?.displayName ||
          metaName ||
          user.email?.split('@')[0] ||
          'Borrower',
        email: user.email ?? '',
        country:
          fallback?.country || profile?.country || 'NG FCCPC',
        userId: user.id,
        provider: 'supabase',
      };
    },
    []
  );

  useEffect(() => {
    if (!supabase) return;

    let cancelled = false;

    const applyUser = async (user: User | null) => {
      if (cancelled) return;
      if (!user) {
        setSession(GUEST_SESSION);
        return;
      }
      const next = await buildSupabaseSession(user);
      if (!cancelled) setSession(next);
    };

    supabase.auth
      .getSession()
      .then(({ data }) => applyUser(data.session?.user ?? null))
      .catch(() => {
        if (!cancelled) setSession(GUEST_SESSION);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        if (event === 'INITIAL_SESSION') return;
        // Run after the callback returns so Supabase queries do not block it.
        setTimeout(() => {
          void applyUser(nextSession?.user ?? null);
        }, 0);
      }
    );

    return () => {
      cancelled = true;
      listener.subscription.unsubscribe();
    };
  }, [buildSupabaseSession]);

  // Keep a local copy of the session only in local demo mode.
  useEffect(() => {
    if (session.provider === 'supabase') {
      clearStorage(STORAGE_KEYS.session);
      return;
    }
    if (session.signedIn) {
      writeStorage(STORAGE_KEYS.session, session);
    } else {
      clearStorage(STORAGE_KEYS.session);
    }
  }, [session]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const normalized = email.trim().toLowerCase();
      if (!normalized || !password) {
        return { ok: false, error: 'Enter your email and password.' };
      }

      if (supabase) {
        try {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: normalized,
            password,
          });

          if (!error && data.user) {
            const next = await buildSupabaseSession(data.user);
            setSession(next);
            return { ok: true, session: next };
          }

          // The demo login still works before the demo user exists in Supabase.
          if (
            normalized === DEMO_ACCOUNT.email &&
            password === DEMO_ACCOUNT.password
          ) {
            const local = authenticateDemoAccount(email, password);
            if (local.ok) {
              setSession(local.session);
              return local;
            }
          }

          return { ok: false, error: friendlyAuthError(error?.message) };
        } catch (err: unknown) {
          return {
            ok: false,
            error:
              err instanceof Error
                ? friendlyAuthError(err.message)
                : 'Cannot reach the server. Check your internet connection.',
          };
        }
      }

      const result = authenticateDemoAccount(email, password);
      if (result.ok) setSession(result.session);
      return result;
    },
    [buildSupabaseSession]
  );

  const signUp = useCallback(
    async (input: SignUpInput): Promise<AuthResult> => {
      const displayName = input.displayName.trim();
      const email = input.email.trim().toLowerCase();

      if (!displayName) {
        return { ok: false, error: 'Enter a display name.' };
      }
      if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
        return { ok: false, error: 'Enter a valid email address.' };
      }
      if (input.password.length < 8) {
        return { ok: false, error: 'Use a password with at least 8 characters.' };
      }

      if (supabase) {
        try {
          const { data, error } = await supabase.auth.signUp({
            email,
            password: input.password,
            options: {
              data: { display_name: displayName, country: input.country },
            },
          });

          if (error) return { ok: false, error: friendlyAuthError(error.message) };

          if (data.session && data.user) {
            const next = await buildSupabaseSession(data.user, {
              displayName,
              country: input.country,
            });
            // Save the chosen name and market in case the metadata is partial.
            try {
              await updateProfileRow(next.userId!, {
                displayName,
                country: input.country,
              });
            } catch {
              // The account is still usable with the metadata values.
            }
            setSession(next);
            return { ok: true, session: next };
          }

          return {
            ok: false,
            error:
              'Account created. Open the link we sent to your email to confirm it, then sign in.',
            needsConfirmation: true,
          };
        } catch (err: unknown) {
          return {
            ok: false,
            error:
              err instanceof Error
                ? friendlyAuthError(err.message)
                : 'Cannot reach the server. Check your internet connection.',
          };
        }
      }

      // Local demo mode: the profile lives in this browser only.
      const next: UserSession = {
        signedIn: true,
        displayName: displayName || 'Borrower',
        email: email || 'borrower@example.com',
        country: input.country,
        provider: 'local',
      };
      setSession(next);
      return { ok: true, session: next };
    },
    [buildSupabaseSession]
  );

  const signOut = useCallback(async () => {
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // The local session is cleared below even if the network call fails.
      }
    }
    clearStorage(STORAGE_KEYS.session);
    setSession(GUEST_SESSION);
  }, []);

  const updateProfile = useCallback(
    async (patch: ProfilePatch) => {
      if (session.provider === 'supabase' && session.userId) {
        await updateProfileRow(session.userId, patch);
      }
      if (patch.displayName !== undefined || patch.country !== undefined) {
        setSession((prev) => ({
          ...prev,
          displayName: patch.displayName ?? prev.displayName,
          country: patch.country ?? prev.country,
        }));
      }
    },
    [session.provider, session.userId]
  );

  return {
    session,
    isSignedIn: session.signedIn,
    loading,
    backend: isSupabaseConfigured ? 'supabase' : 'local',
    signIn,
    signUp,
    signOut,
    updateProfile,
  };
}

export type { Dialect, PrivacySettings };
