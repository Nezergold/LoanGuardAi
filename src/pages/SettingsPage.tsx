import React, { useState } from 'react';
import type {
  ContractAuditRecord,
  Dialect,
  JurisdictionCode,
  PageId,
  PrivacySettings,
  UserSession,
} from '../types/loanguard';
import { ASSETS } from '../data/seedData';
import { DEMO_ACCOUNT, type AuthResult } from '../lib/auth/demoAccount';
import type { AuthBackend, SignUpInput } from '../hooks/useAuth';

interface SettingsPageProps {
  session: UserSession;
  backend: AuthBackend;
  privacy: PrivacySettings;
  auditRecords: ContractAuditRecord[];
  jurisdiction: JurisdictionCode;
  dialect: Dialect;
  onChangeJurisdiction: (jur: JurisdictionCode) => void;
  onChangeDialect: (d: Dialect) => void;
  onSignIn: (email: string, password: string) => Promise<AuthResult>;
  onSignUp: (input: SignUpInput) => Promise<AuthResult>;
  onSignOut: () => Promise<void> | void;
  onUpdatePrivacy: (p: PrivacySettings) => void;
  onClearHistory: () => Promise<void> | void;
  onNavigate: (page: PageId) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  session,
  backend,
  privacy,
  auditRecords,
  jurisdiction,
  dialect,
  onChangeJurisdiction,
  onChangeDialect,
  onSignIn,
  onSignUp,
  onSignOut,
  onUpdatePrivacy,
  onClearHistory,
  onNavigate,
}) => {
  const [tab, setTab] = useState<'login' | 'signup' | 'privacy' | 'preferences'>(
    session.signedIn ? 'preferences' : 'login'
  );
  const [loginEmail, setLoginEmail] = useState(session.email || '');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);

  const [signupName, setSignupName] = useState('');
  const [signupCountry, setSignupCountry] = useState<JurisdictionCode>(session.country);
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPass, setSignupPass] = useState('');
  const [signupError, setSignupError] = useState<string | null>(null);
  const [signupInfo, setSignupInfo] = useState<string | null>(null);
  const [signupBusy, setSignupBusy] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  let strengthScore = 20;
  if (signupPass.length >= 8) strengthScore += 30;
  if (/[A-Z]/.test(signupPass) && /\d/.test(signupPass)) strengthScore += 25;
  if (/[^A-Za-z0-9]/.test(signupPass)) strengthScore += 25;
  const strengthLabel =
    strengthScore >= 75 ? 'Strong' : strengthScore >= 50 ? 'Fair' : 'Weak';
  const strengthColor =
    strengthScore >= 75
      ? 'bg-risk-low'
      : strengthScore >= 50
        ? 'bg-risk-medium'
        : 'bg-risk-high';
  const strengthText =
    strengthScore >= 75
      ? 'text-risk-low'
      : strengthScore >= 50
        ? 'text-risk-medium'
        : 'text-risk-high';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginBusy) return;
    setLoginError(null);
    setLoginBusy(true);
    try {
      const result = await onSignIn(loginEmail, loginPass);
      if (!result.ok) {
        setLoginError(result.error);
        return;
      }
      setLoginPass('');
      showToast('Signed in — opening your workspace');
      setTimeout(() => onNavigate('dashboard'), 450);
    } catch (err: unknown) {
      setLoginError(
        err instanceof Error ? err.message : 'Sign in failed. Try again.'
      );
    } finally {
      setLoginBusy(false);
    }
  };

  const handleDemoLogin = async () => {
    if (loginBusy) return;
    setLoginError(null);
    setLoginBusy(true);
    try {
      const result = await onSignIn(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);
      if (!result.ok) {
        setLoginError(result.error);
        return;
      }
      showToast('Demo workspace opened');
      setTimeout(() => onNavigate('dashboard'), 450);
    } catch (err: unknown) {
      setLoginError(
        err instanceof Error ? err.message : 'Could not open the demo workspace.'
      );
    } finally {
      setLoginBusy(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (signupBusy) return;
    setSignupError(null);
    setSignupInfo(null);
    if (!signupName.trim()) {
      setSignupError('Enter a display name.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(signupEmail.trim())) {
      setSignupError('Enter a valid email address.');
      return;
    }
    if (signupPass.length < 8) {
      setSignupError('Use a password with at least 8 characters.');
      return;
    }
    setSignupBusy(true);
    try {
      const result = await onSignUp({
        displayName: signupName,
        email: signupEmail,
        country: signupCountry,
        password: signupPass,
      });
      if (!result.ok) {
        if (result.needsConfirmation) {
          setSignupInfo(result.error);
          setSignupPass('');
        } else {
          setSignupError(result.error);
        }
        return;
      }
      setSignupPass('');
      showToast('Account created — opening your ledger');
      setTimeout(() => onNavigate('dashboard'), 450);
    } catch (err: unknown) {
      setSignupError(
        err instanceof Error ? err.message : 'Could not create the account. Try again.'
      );
    } finally {
      setSignupBusy(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await onSignOut();
      setLoginError(null);
      showToast('Signed out');
    } catch {
      showToast('Could not sign out. Try again.');
    }
  };

  const handleDownloadJson = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      privacySettings: privacy,
      auditedContracts: auditRecords,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'loanguard-redacted-export.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported redacted JSON bundle');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Warm Espresso Privacy Promise */}
      <section className="lg:col-span-5 bg-espresso-dark text-[#FBF4EB] rounded-2xl p-8 border border-espresso space-y-6">
        {!imgError ? (
          <img
            src={ASSETS.shieldVisual}
            alt="Consumer credit protection shield"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-44 object-cover rounded-xl border border-bronze/30"
          />
        ) : (
          <div className="w-full h-44 rounded-xl border border-bronze/30 bg-[#1B0F0A]/40 flex items-center justify-center text-xs font-mono text-bronze">
            Zero-KYC Privacy Protection
          </div>
        )}

        <div className="space-y-3">
          <p className="text-xs font-mono uppercase tracking-wider text-bronze font-semibold">
            Privacy First · No KYC Required
          </p>
          <h1 className="font-display font-extrabold text-2xl text-[#FFFBF7]">
            Your Data Stays Yours
          </h1>
          <p className="text-xs text-[#DFCCB8] leading-relaxed">
            Sign in or create an optional profile to keep your saved checks, or continue directly as a guest with local-only storage.
          </p>
        </div>

        <div className="pt-4 border-t border-[#E6D5C3]/15 space-y-2 text-xs text-[#E6D5C3]">
          <p className="font-semibold text-bronze">What we never collect</p>
          <p>• BVN or NIN numbers</p>
          <p>• Bank account details or card PINs</p>
          <p>• Phone contacts or government ID photos</p>
        </div>
      </section>

      {/* Right: Tabbed Sign In / Create Account / Privacy Settings */}
      <section className="lg:col-span-7 bg-sand-card border border-sand-border rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand-border pb-4">
          <div className="flex flex-wrap gap-2">
            {([
              ['login', 'Sign In'],
              ['signup', 'Create Account'],
              ['preferences', 'Market & Language'],
              ['privacy', 'Privacy & Retention'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  tab === key
                    ? 'bg-caramel text-[#FFFBF7]'
                    : 'bg-sand-elevated text-espresso-medium hover:text-caramel'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {session.signedIn && (
            <button
              type="button"
              onClick={handleSignOut}
              className="text-xs font-semibold text-espresso-muted hover:text-caramel"
            >
              Sign Out
            </button>
          )}
        </div>

        {tab === 'login' && (
          <form
            key="login"
            onSubmit={handleLogin}
            className="panel-enter space-y-4"
          >
            <h2 className="font-display font-bold text-xl text-espresso">
              Sign In to Your Workspace
            </h2>
            <div>
              <label className="block text-xs font-semibold text-espresso-medium mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-sand-border bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-espresso"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-espresso-medium mb-1">
                Password
              </label>
              <input
                type="password"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-sand-border bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-espresso"
                required
              />
            </div>
            {loginError && (
              <p role="alert" className="text-xs font-semibold text-risk-high">
                {loginError}
              </p>
            )}

            <div className="rounded-xl border border-dashed border-sand-border bg-sand-elevated p-3.5 space-y-2">
              <p className="text-[11px] font-mono uppercase tracking-wider text-caramel font-semibold">
                Demo access
              </p>
              <p className="text-xs text-espresso">
                Email <span className="font-mono">{DEMO_ACCOUNT.email}</span>
              </p>
              <p className="text-xs text-espresso">
                Password <span className="font-mono">{DEMO_ACCOUNT.password}</span>
              </p>
              <button
                type="button"
                disabled={loginBusy}
                onClick={() => {
                  setLoginEmail(DEMO_ACCOUNT.email);
                  setLoginPass(DEMO_ACCOUNT.password);
                  setLoginError(null);
                }}
                className="text-xs font-semibold text-caramel hover:underline disabled:opacity-60"
              >
                Fill demo login →
              </button>
            </div>

            <button
              type="submit"
              disabled={loginBusy}
              className="btn-gold btn-sheen w-full py-3 rounded-lg text-sm font-semibold disabled:opacity-60"
            >
              {loginBusy ? 'Signing in…' : 'Sign In & Continue'}
            </button>

            <div className="pt-3 border-t border-sand-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <span className="text-espresso-muted">Just looking around?</span>
              <button
                type="button"
                disabled={loginBusy}
                onClick={handleDemoLogin}
                className="font-semibold text-caramel hover:underline text-left sm:text-right disabled:opacity-60"
              >
                Open the demo workspace →
              </button>
            </div>
          </form>
        )}

        {tab === 'signup' && (
          <form
            key="signup"
            onSubmit={handleSignUp}
            className="panel-enter space-y-4"
          >
            <h2 className="font-display font-bold text-xl text-espresso">Create Account</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-espresso-medium mb-1">
                  Display Name / Nickname
                </label>
                <input
                  type="text"
                  value={signupName}
                  onChange={(e) => setSignupName(e.target.value)}
                  placeholder="Adaeze O."
                  className="w-full rounded-lg border border-sand-border bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-espresso"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-espresso-medium mb-1">
                  Country
                </label>
                <select
                  aria-label="Country"
                  value={signupCountry}
                  onChange={(e) => setSignupCountry(e.target.value as JurisdictionCode)}
                  className="w-full rounded-lg border border-sand-border bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-espresso"
                >
                  <option value="NG FCCPC">Nigeria (FCCPC)</option>
                  <option value="ZM BOZ">Zambia (BOZ)</option>
                  <option value="ZW RBZ">Zimbabwe (RBZ)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-espresso-medium mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={signupEmail}
                onChange={(e) => setSignupEmail(e.target.value)}
                placeholder="adaeze@example.com"
                className="w-full rounded-lg border border-sand-border bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-espresso"
                required
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span className="text-espresso-medium">Password</span>
                <span className={`font-mono ${strengthText}`}>{strengthLabel}</span>
              </div>
              <input
                type="password"
                value={signupPass}
                onChange={(e) => setSignupPass(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-lg border border-sand-border bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-espresso"
                required
                minLength={8}
              />
              <div className="h-1.5 w-full rounded-full bg-sand-elevated overflow-hidden mt-2">
                <div
                  className={`h-full ${strengthColor} transition-all duration-300`}
                  style={{ width: `${strengthScore}%` }}
                />
              </div>
            </div>

            {signupError && (
              <p role="alert" className="text-xs font-semibold text-risk-high">
                {signupError}
              </p>
            )}

            {signupInfo && (
              <p
                role="status"
                className="text-xs font-semibold text-risk-low p-3 rounded-lg bg-risk-low-bg border border-[#C5DFCF]"
              >
                {signupInfo}
              </p>
            )}

            <button
              type="submit"
              disabled={signupBusy}
              className="w-full py-3 rounded-lg bg-caramel hover:bg-caramel-hover text-[#FFFBF7] text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {signupBusy ? 'Creating account…' : 'Create Account & Continue'}
            </button>
          </form>
        )}

        {tab === 'preferences' && (
          <div key="preferences" className="panel-enter space-y-6">
            <div className="space-y-1">
              <h2 className="font-display font-bold text-xl text-espresso">
                Market &amp; Language
              </h2>
              <p className="text-xs text-espresso-medium leading-relaxed">
                These choices set the regulator links, the currency in examples,
                and the language of each verdict. Change them at any time.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-espresso-medium">Default market</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                {([
                  ['NG FCCPC', 'Nigeria', 'FCCPC · ₦ NGN · EN / Pidgin'],
                  ['ZM BOZ', 'Zambia', 'BOZ · K ZMW · English'],
                  ['ZW RBZ', 'Zimbabwe', 'RBZ · ZiG ZWG · English'],
                ] as const).map(([code, country, detail]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      onChangeJurisdiction(code);
                      showToast(`Market set to ${country}`);
                    }}
                    className={`p-3.5 rounded-xl text-left font-bold transition-colors ${
                      jurisdiction === code
                        ? 'border-2 border-caramel bg-sand-elevated text-espresso'
                        : 'border border-sand-border bg-[#FFFDF9] text-espresso hover:border-caramel/50'
                    }`}
                  >
                    {country}
                    <span className="block font-normal text-espresso-muted mt-0.5">
                      {detail}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-sand-elevated border border-sand-border">
              <div>
                <p className="text-xs font-semibold text-espresso">Verdict language</p>
                <p className="text-[11px] text-espresso-muted mt-0.5">
                  Applies to each new check and to the rights assistant.
                </p>
              </div>
              <div className="flex gap-1 bg-sand-card p-1 rounded-lg border border-sand-border text-xs font-semibold">
                {([
                  ['en', 'English'],
                  ['pg', 'Pidgin'],
                ] as const).map(([code, label]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onChangeDialect(code)}
                    className={`px-3 py-1 rounded transition-colors ${
                      dialect === code ? 'bg-caramel text-[#FFFBF7]' : 'text-espresso-medium'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('analyzer')}
                className="px-4 py-2.5 rounded-lg bg-caramel hover:bg-caramel-hover text-[#FFFBF7] text-xs font-semibold transition-colors"
              >
                Check a contract
              </button>
              <button
                type="button"
                onClick={() => onNavigate('method')}
                className="px-4 py-2.5 rounded-lg border border-sand-border bg-sand-elevated hover:border-caramel text-xs font-semibold text-espresso transition-colors"
              >
                How the check works
              </button>
            </div>

            <div className="p-3.5 rounded-xl border border-sand-border bg-[#FFFDF9] space-y-0.5">
              <p className="text-[11px] font-mono uppercase tracking-wider text-espresso-muted">
                Current profile
              </p>
              <p className="text-xs font-semibold text-espresso">
                {session.signedIn ? session.displayName || 'Account' : 'Not signed in'}
              </p>
              <p className="text-xs text-espresso-medium">
                {session.signedIn ? session.email : 'Sign in to keep your saved checks.'}
              </p>
              {session.signedIn && (
                <p className="text-[11px] text-espresso-muted pt-0.5">
                  {session.provider === 'supabase'
                    ? 'Synced with Supabase'
                    : backend === 'supabase'
                      ? 'Demo account on this device'
                      : 'Device-only demo mode'}
                </p>
              )}
            </div>
          </div>
        )}

        {tab === 'privacy' && (
          <div key="privacy" className="panel-enter space-y-5">
            <h2 className="font-display font-bold text-xl text-espresso">
              Privacy &amp; Data Controls
            </h2>

            <div className="space-y-3 text-sm">
              <label className="flex items-center justify-between p-3.5 rounded-xl bg-sand-elevated border border-sand-border cursor-pointer">
                <span className="font-medium text-espresso">Save checks locally</span>
                <input
                  type="checkbox"
                  checked={privacy.saveLocally}
                  onChange={(e) => {
                    onUpdatePrivacy({ ...privacy, saveLocally: e.target.checked });
                    showToast('Settings saved');
                  }}
                  className="rounded text-caramel accent-[#9A3412] w-5 h-5"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 rounded-xl bg-sand-elevated border border-sand-border cursor-pointer">
                <span className="font-medium text-espresso">Data saver mode (low bandwidth)</span>
                <input
                  type="checkbox"
                  checked={privacy.dataSaver}
                  onChange={(e) => {
                    onUpdatePrivacy({ ...privacy, dataSaver: e.target.checked });
                    showToast('Settings saved');
                  }}
                  className="rounded text-caramel accent-[#9A3412] w-5 h-5"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 rounded-xl bg-sand-elevated border border-sand-border cursor-pointer">
                <span className="font-medium text-espresso">Reduce motion</span>
                <input
                  type="checkbox"
                  checked={privacy.reduceMotion}
                  onChange={(e) => {
                    onUpdatePrivacy({ ...privacy, reduceMotion: e.target.checked });
                    showToast('Settings saved');
                  }}
                  className="rounded text-caramel accent-[#9A3412] w-5 h-5"
                />
              </label>

              <div className="flex items-center justify-between p-3.5 rounded-xl bg-sand-elevated border border-sand-border">
                <span className="font-medium text-espresso">Auto-delete saved checks after</span>
                <select
                  aria-label="Auto-delete duration"
                  value={privacy.autoDeleteDays}
                  onChange={(e) => {
                    onUpdatePrivacy({
                      ...privacy,
                      autoDeleteDays: e.target.value as PrivacySettings['autoDeleteDays'],
                    });
                    showToast('Settings saved');
                  }}
                  className="rounded-lg border border-sand-border bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-espresso"
                >
                  <option value="30">30 days</option>
                  <option value="90">90 days</option>
                  <option value="365">365 days</option>
                  <option value="never">Never</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={handleDownloadJson}
                className="px-4 py-2.5 rounded-lg bg-caramel hover:bg-caramel-hover text-[#FFFBF7] text-xs font-semibold transition-colors"
              >
                Download My Data (JSON)
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await onClearHistory();
                    showToast(
                      session.provider === 'supabase'
                        ? 'Saved checks deleted'
                        : 'Local audit history cleared'
                    );
                  } catch {
                    showToast('Could not delete the history. Try again.');
                  }
                }}
                className="px-4 py-2.5 rounded-lg bg-risk-high-bg text-risk-high border border-[#EAC5BF] text-xs font-semibold hover:bg-[#F9DFDC] transition-colors"
              >
                Delete Audit History
              </button>
            </div>
          </div>
        )}
      </section>

      {toast && (
        <div className="toast-enter fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-lg bg-espresso-dark text-[#FFFBF7] border border-bronze/35 shadow-lg text-xs font-semibold">
          <span className="material-symbols-outlined text-bronze text-[18px]">
            check_circle
          </span>
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
};
