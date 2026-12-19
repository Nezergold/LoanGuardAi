import React, { useState } from 'react';
import type { AuthResult } from '../../lib/auth/demoAccount';
import { DEMO_ACCOUNT } from '../../lib/auth/demoAccount';

interface LoginFormProps {
  initialEmail?: string;
  submitLabel?: string;
  onAuthenticate: (email: string, password: string) => Promise<AuthResult>;
  onSuccess: () => void;
  footer?: React.ReactNode;
}

export const LoginForm: React.FC<LoginFormProps> = ({
  initialEmail = '',
  submitLabel = 'Sign In',
  onAuthenticate,
  onSuccess,
  footer,
}) => {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const result = await onAuthenticate(email, password);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setPassword('');
      onSuccess();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Sign in failed. Check your connection and try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  const fillDemo = () => {
    setEmail(DEMO_ACCOUNT.email);
    setPassword(DEMO_ACCOUNT.password);
    setError(null);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label
          htmlFor="login-email"
          className="block text-xs font-semibold text-espresso-medium mb-1"
        >
          Email Address
        </label>
        <input
          id="login-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={DEMO_ACCOUNT.email}
          className="w-full rounded-lg border border-sand-border bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-espresso"
        />
      </div>

      <div>
        <label
          htmlFor="login-password"
          className="block text-xs font-semibold text-espresso-medium mb-1"
        >
          Password
        </label>
        <input
          id="login-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          className="w-full rounded-lg border border-sand-border bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-espresso"
        />
      </div>

      {error && (
        <p role="alert" className="text-xs font-semibold text-risk-high">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="btn-gold btn-sheen w-full py-3 rounded-lg text-sm font-semibold disabled:opacity-60"
      >
        {busy ? 'Signing in…' : submitLabel}
      </button>

      <div className="rounded-xl border border-dashed border-sand-border bg-sand-elevated p-3.5 space-y-2">
        <p className="text-[11px] font-mono uppercase tracking-wider text-caramel font-semibold">
          Demo access
        </p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
          <dt className="text-espresso-muted">Email</dt>
          <dd className="font-mono text-espresso break-all">{DEMO_ACCOUNT.email}</dd>
          <dt className="text-espresso-muted">Password</dt>
          <dd className="font-mono text-espresso">{DEMO_ACCOUNT.password}</dd>
        </dl>
        <button
          type="button"
          onClick={fillDemo}
          disabled={busy}
          className="text-xs font-semibold text-caramel hover:underline disabled:opacity-60"
        >
          Fill demo login →
        </button>
      </div>

      {footer}
    </form>
  );
};
