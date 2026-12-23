import React, { useEffect, useState } from 'react';
import type {
  ContractAuditRecord,
  JurisdictionCode,
  PageId,
  UserSession,
} from '../types/loanguard';
import type { AuthBackend } from '../hooks/useAuth';
import type { ProfilePatch } from '../lib/supabase/db';

interface ProfilePageProps {
  session: UserSession;
  backend: AuthBackend;
  auditRecords: ContractAuditRecord[];
  onUpdateProfile: (patch: ProfilePatch) => Promise<void>;
  onSignOut: () => Promise<void> | void;
  onNavigate: (page: PageId) => void;
}

const COUNTRY_LABELS: Record<JurisdictionCode, string> = {
  'NG FCCPC': 'Nigeria · FCCPC',
  'ZM BOZ': 'Zambia · BOZ',
  'ZW RBZ': 'Zimbabwe · RBZ',
};

export const ProfilePage: React.FC<ProfilePageProps> = ({
  session,
  backend,
  auditRecords,
  onUpdateProfile,
  onSignOut,
  onNavigate,
}) => {
  const [name, setName] = useState(session.displayName);
  const [country, setCountry] = useState<JurisdictionCode>(session.country);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Keep the form in step with the saved session.
  useEffect(() => {
    setName(session.displayName);
    setCountry(session.country);
  }, [session.displayName, session.country]);

  const initials =
    session.displayName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'LG';

  const dirty =
    name.trim() !== session.displayName || country !== session.country;

  const backendLabel =
    session.provider === 'supabase'
      ? 'Synced with Supabase'
      : backend === 'supabase'
        ? 'Demo account on this device'
        : 'Device-only demo mode';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setNotice(null);
    setError(null);

    if (!name.trim()) {
      setError('Enter a display name.');
      return;
    }

    setBusy(true);
    try {
      await onUpdateProfile({ displayName: name.trim(), country });
      setNotice('Profile saved.');
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? `Could not save the profile: ${err.message}`
          : 'Could not save the profile. Try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setNotice(null);
    setError(null);
    try {
      await onSignOut();
    } catch {
      setError('Could not sign out. Try again.');
    }
  };

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-mono uppercase tracking-wider text-caramel font-semibold">
          Your account
        </p>
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-espresso">
          Profile
        </h1>
        <p className="text-sm text-espresso-medium max-w-2xl leading-relaxed">
          Change your name and market. Your email is the sign-in address and
          cannot be changed here.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Identity card */}
        <section className="lg:col-span-4 bg-espresso-dark text-[#FBF4EB] rounded-2xl p-6 border border-espresso space-y-5">
          <div className="flex items-center gap-3">
            <span className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#C97A32] via-[#9A3412] to-[#3F1C0E] text-[#FFF3D1] flex items-center justify-center font-display font-extrabold text-lg border border-bronze/40">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="font-display font-bold text-lg text-[#FFFBF7] truncate">
                {session.displayName || 'Borrower'}
              </p>
              <p className="text-xs text-[#DFCCB8] truncate">{session.email}</p>
            </div>
          </div>

          <dl className="space-y-2.5 text-xs border-t border-[#E6D5C3]/15 pt-4">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[#DFCCB8]">Market</dt>
              <dd className="font-semibold text-[#FFFBF7] text-right">
                {COUNTRY_LABELS[session.country]}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[#DFCCB8]">Saved checks</dt>
              <dd className="font-semibold text-[#FFFBF7]">
                {auditRecords.length}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[#DFCCB8]">Storage</dt>
              <dd className="font-semibold text-[#FFFBF7] text-right">
                {backendLabel}
              </dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full py-2.5 rounded-lg border border-bronze/40 text-xs font-semibold text-[#FFF3D1] hover:bg-[#1B0F0A]/40 transition-colors"
          >
            Sign Out
          </button>
        </section>

        {/* Edit form */}
        <section className="lg:col-span-8 bg-sand-card border border-sand-border rounded-2xl p-6 sm:p-8 space-y-5">
          <form onSubmit={handleSave} className="space-y-4">
            <h2 className="font-display font-bold text-xl text-espresso">
              Profile details
            </h2>

            <div>
              <label
                htmlFor="profile-name"
                className="block text-xs font-semibold text-espresso-medium mb-1"
              >
                Display name
              </label>
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setNotice(null);
                }}
                maxLength={60}
                className="w-full rounded-lg border border-sand-border bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-espresso"
                required
              />
              <p className="text-[11px] text-espresso-muted mt-1">
                This name shows in the top menu and on your saved checks.
              </p>
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="block text-xs font-semibold text-espresso-medium mb-1"
              >
                Email address
              </label>
              <input
                id="profile-email"
                type="email"
                value={session.email}
                readOnly
                className="w-full rounded-lg border border-sand-border bg-sand-elevated px-3.5 py-2.5 text-sm text-espresso-muted"
              />
            </div>

            <div>
              <label
                htmlFor="profile-country"
                className="block text-xs font-semibold text-espresso-medium mb-1"
              >
                Market
              </label>
              <select
                id="profile-country"
                value={country}
                onChange={(e) => {
                  setCountry(e.target.value as JurisdictionCode);
                  setNotice(null);
                }}
                className="w-full rounded-lg border border-sand-border bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-espresso"
              >
                <option value="NG FCCPC">Nigeria (FCCPC)</option>
                <option value="ZM BOZ">Zambia (BOZ)</option>
                <option value="ZW RBZ">Zimbabwe (RBZ)</option>
              </select>
            </div>

            {notice && (
              <p
                role="status"
                className="text-xs font-semibold text-risk-low p-3 rounded-lg bg-risk-low-bg border border-[#C5DFCF]"
              >
                {notice}
              </p>
            )}
            {error && (
              <p role="alert" className="text-xs font-semibold text-risk-high">
                {error}
              </p>
            )}

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="submit"
                disabled={busy || !dirty}
                className="px-4 py-2.5 rounded-lg bg-caramel hover:bg-caramel-hover text-[#FFFBF7] text-xs font-semibold transition-colors disabled:opacity-60"
              >
                {busy ? 'Saving…' : 'Save changes'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="px-4 py-2.5 rounded-lg border border-sand-border bg-sand-elevated hover:border-caramel text-xs font-semibold text-espresso transition-colors"
              >
                Open settings
              </button>
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="px-4 py-2.5 rounded-lg border border-sand-border bg-sand-elevated hover:border-caramel text-xs font-semibold text-espresso transition-colors"
              >
                Go to ledger
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};
