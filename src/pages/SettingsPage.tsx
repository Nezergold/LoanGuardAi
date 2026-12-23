import React, { useState } from 'react';
import type {
  ContractAuditRecord,
  Dialect,
  JurisdictionCode,
  PageId,
  PrivacySettings,
  UserSession,
} from '../types/loanguard';

interface SettingsPageProps {
  session: UserSession;
  privacy: PrivacySettings;
  auditRecords: ContractAuditRecord[];
  jurisdiction: JurisdictionCode;
  dialect: Dialect;
  onChangeJurisdiction: (jur: JurisdictionCode) => void;
  onChangeDialect: (d: Dialect) => void;
  onSignOut: () => Promise<void> | void;
  onUpdatePrivacy: (p: PrivacySettings) => void;
  onClearHistory: () => Promise<void> | void;
  onNavigate: (page: PageId) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  session,
  privacy,
  auditRecords,
  jurisdiction,
  dialect,
  onChangeJurisdiction,
  onChangeDialect,
  onSignOut,
  onUpdatePrivacy,
  onClearHistory,
  onNavigate,
}) => {
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const handleDownloadJson = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      account: { name: session.displayName, email: session.email },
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

  const handleSignOut = async () => {
    try {
      await onSignOut();
    } catch {
      showToast('Could not sign out. Try again.');
    }
  };

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-mono uppercase tracking-wider text-caramel font-semibold">
          Preferences
        </p>
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-espresso">
          Settings
        </h1>
        <p className="text-sm text-espresso-medium max-w-2xl leading-relaxed">
          Set your market, verdict language and data rules. Changes are saved
          as you make them.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Market & language */}
          <section className="bg-sand-card border border-sand-border rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="space-y-1">
              <h2 className="font-display font-bold text-xl text-espresso">
                Market &amp; language
              </h2>
              <p className="text-xs text-espresso-medium leading-relaxed">
                These choices set the regulator links, the currency in examples,
                and the language of each verdict.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-espresso-medium">
                Default market
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                {(
                  [
                    ['NG FCCPC', 'Nigeria', 'FCCPC · ₦ NGN · EN / Pidgin'],
                    ['ZM BOZ', 'Zambia', 'BOZ · K ZMW · English'],
                    ['ZW RBZ', 'Zimbabwe', 'RBZ · ZiG ZWG · English'],
                  ] as const
                ).map(([code, country, detail]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      onChangeJurisdiction(code);
                      showToast(`Market set to ${country}`);
                    }}
                    aria-pressed={jurisdiction === code}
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
                <p className="text-xs font-semibold text-espresso">
                  Verdict language
                </p>
                <p className="text-[11px] text-espresso-muted mt-0.5">
                  Applies to each new check and to the rights assistant.
                </p>
              </div>
              <div className="flex gap-1 bg-sand-card p-1 rounded-lg border border-sand-border text-xs font-semibold">
                {(
                  [
                    ['en', 'English'],
                    ['pg', 'Pidgin'],
                  ] as const
                ).map(([code, label]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onChangeDialect(code)}
                    aria-pressed={dialect === code}
                    className={`px-3 py-1 rounded transition-colors ${
                      dialect === code
                        ? 'bg-caramel text-[#FFFBF7]'
                        : 'text-espresso-medium'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Display & privacy */}
          <section className="bg-sand-card border border-sand-border rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="space-y-1">
              <h2 className="font-display font-bold text-xl text-espresso">
                Display &amp; privacy
              </h2>
              <p className="text-xs text-espresso-medium leading-relaxed">
                Control how the app looks and how long it keeps your checks.
              </p>
            </div>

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
                <span className="font-medium text-espresso">
                  Data saver mode (low bandwidth)
                </span>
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
                <span className="font-medium text-espresso">
                  Auto-delete saved checks after
                </span>
                <select
                  aria-label="Auto-delete duration"
                  value={privacy.autoDeleteDays}
                  onChange={(e) => {
                    onUpdatePrivacy({
                      ...privacy,
                      autoDeleteDays: e.target
                        .value as PrivacySettings['autoDeleteDays'],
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

            <div className="flex flex-wrap gap-3 pt-1">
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
          </section>
        </div>

        {/* Account summary */}
        <aside className="lg:col-span-4 bg-sand-card border border-sand-border rounded-2xl p-6 space-y-4">
          <p className="text-[11px] font-mono uppercase tracking-wider text-espresso-muted">
            Signed-in profile
          </p>
          <div>
            <p className="text-sm font-semibold text-espresso">
              {session.displayName || 'Borrower'}
            </p>
            <p className="text-xs text-espresso-medium break-all">{session.email}</p>
          </div>
          <p className="text-[11px] text-espresso-muted">
            {session.provider === 'supabase'
              ? 'Synced with Supabase'
              : 'Device-only demo mode'}
          </p>

          <div className="flex flex-col gap-2 pt-2 border-t border-sand-border">
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="px-4 py-2.5 rounded-lg bg-caramel hover:bg-caramel-hover text-[#FFFBF7] text-xs font-semibold transition-colors"
            >
              Edit profile
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-4 py-2.5 rounded-lg border border-sand-border bg-sand-elevated hover:border-caramel text-xs font-semibold text-espresso transition-colors"
            >
              Sign Out
            </button>
          </div>
        </aside>
      </div>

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
