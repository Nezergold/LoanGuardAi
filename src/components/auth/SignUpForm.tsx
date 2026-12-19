import React, { useState } from 'react';
import type { JurisdictionCode } from '../../types/loanguard';
import type { SignUpInput } from '../../hooks/useAuth';
import type { AuthResult } from '../../lib/auth/demoAccount';

interface SignUpFormProps {
  onSignUp: (input: SignUpInput) => Promise<AuthResult>;
  onSuccess: () => void;
  submitLabel?: string;
  footer?: React.ReactNode;
}

function scorePassword(password: string): number {
  let score = 20;
  if (password.length >= 8) score += 30;
  if (/[A-Z]/.test(password) && /\d/.test(password)) score += 25;
  if (/[^A-Za-z0-9]/.test(password)) score += 25;
  return score;
}

export const SignUpForm: React.FC<SignUpFormProps> = ({
  onSignUp,
  onSuccess,
  submitLabel = 'Create Account',
  footer,
}) => {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [country, setCountry] = useState<JurisdictionCode>('NG FCCPC');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const strength = scorePassword(password);
  const strengthLabel =
    strength >= 75 ? 'Strong' : strength >= 50 ? 'Fair' : 'Weak';
  const strengthTone =
    strength >= 75
      ? 'bg-risk-low'
      : strength >= 50
        ? 'bg-risk-medium'
        : 'bg-risk-high';
  const strengthText =
    strength >= 75
      ? 'text-risk-low'
      : strength >= 50
        ? 'text-risk-medium'
        : 'text-risk-high';

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setInfo(null);

    if (!displayName.trim()) {
      setError('Enter a display name.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Use a password with at least 8 characters.');
      return;
    }

    setBusy(true);
    try {
      const result = await onSignUp({ displayName, email, country, password });
      if (!result.ok) {
        if (result.needsConfirmation) {
          setInfo(result.error);
          setPassword('');
        } else {
          setError(result.error);
        }
        return;
      }
      setPassword('');
      onSuccess();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not create the account. Check your connection and try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="signup-name"
            className="block text-xs font-semibold text-espresso-medium mb-1"
          >
            Display Name
          </label>
          <input
            id="signup-name"
            type="text"
            autoComplete="name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Adaeze O."
            className="w-full rounded-lg border border-sand-border bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-espresso"
            required
          />
        </div>

        <div>
          <label
            htmlFor="signup-country"
            className="block text-xs font-semibold text-espresso-medium mb-1"
          >
            Country
          </label>
          <select
            id="signup-country"
            value={country}
            onChange={(e) => setCountry(e.target.value as JurisdictionCode)}
            className="w-full rounded-lg border border-sand-border bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-espresso"
          >
            <option value="NG FCCPC">Nigeria (FCCPC)</option>
            <option value="ZM BOZ">Zambia (BOZ)</option>
            <option value="ZW RBZ">Zimbabwe (RBZ)</option>
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="signup-email"
          className="block text-xs font-semibold text-espresso-medium mb-1"
        >
          Email Address
        </label>
        <input
          id="signup-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-lg border border-sand-border bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-espresso"
          required
        />
      </div>

      <div>
        <div className="flex justify-between text-xs font-semibold mb-1">
          <label htmlFor="signup-password" className="text-espresso-medium">
            Password
          </label>
          <span className={`font-mono ${strengthText}`}>{strengthLabel}</span>
        </div>
        <input
          id="signup-password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
          className="w-full rounded-lg border border-sand-border bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-espresso"
          required
          minLength={8}
        />
        <div className="h-1.5 w-full rounded-full bg-sand-elevated overflow-hidden mt-2">
          <div
            className={`h-full ${strengthTone} transition-all duration-300`}
            style={{ width: `${strength}%` }}
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs font-semibold text-risk-high">
          {error}
        </p>
      )}

      {info && (
        <p
          role="status"
          className="text-xs font-semibold text-risk-low p-3 rounded-lg bg-risk-low-bg border border-[#C5DFCF]"
        >
          {info}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="btn-gold btn-sheen w-full py-3 rounded-lg text-sm font-semibold disabled:opacity-60"
      >
        {busy ? 'Creating account…' : submitLabel}
      </button>

      <p className="text-[11px] leading-relaxed text-espresso-muted">
        We never ask for BVN, NIN, a card PIN or your contact list.
      </p>

      {footer}
    </form>
  );
};
