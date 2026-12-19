import React, { useState } from 'react';
import type { PageId, RouteId } from '../types/loanguard';
import type { AuthResult } from '../lib/auth/demoAccount';
import type { AuthBackend, SignUpInput } from '../hooks/useAuth';
import { PAGE_TITLES } from '../constants/navigation';
import { LoginForm } from '../components/auth/LoginForm';
import { SignUpForm } from '../components/auth/SignUpForm';

interface AuthPageProps {
  /** Page the visitor wanted to open before the redirect. Null for a direct visit. */
  nextPage: PageId | null;
  backend: AuthBackend;
  onAuthenticate: (email: string, password: string) => Promise<AuthResult>;
  onSignUp: (input: SignUpInput) => Promise<AuthResult>;
  onSignedIn: () => void;
  onNavigate: (page: RouteId) => void;
}

type AuthTab = 'signin' | 'signup';

/**
 * Sign-in and create-account page.
 * Every protected page sends guests here; after sign-in they go to the page
 * they asked for.
 */
export const AuthPage: React.FC<AuthPageProps> = ({
  nextPage,
  backend,
  onAuthenticate,
  onSignUp,
  onSignedIn,
  onNavigate,
}) => {
  const [tab, setTab] = useState<AuthTab>('signin');
  const targetTitle = PAGE_TITLES[nextPage ?? 'dashboard'] ?? 'workspace';

  const tabClass = (key: AuthTab) =>
    `px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
      tab === key
        ? 'bg-caramel text-[#FFFBF7] shadow-[0_8px_18px_-12px_rgba(122,59,29,1)]'
        : 'bg-sand-elevated text-espresso-medium hover:text-caramel'
    }`;

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
      <div className="lg:col-span-5 hero-shell rounded-2xl p-8 flex flex-col justify-between gap-8 text-[#FBF6EF]">
        <div className="space-y-4">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F2C879]/12 border border-[#F2C879]/30 text-[11px] font-mono uppercase tracking-wider text-[#F7DCA6]">
            <span className="pulse-dot" /> Members workspace
          </span>
          <h1 className="font-display font-extrabold text-3xl leading-tight">
            Sign in or create an account to open the{' '}
            <span className="gold-text">{targetTitle}</span>
          </h1>
          <p className="text-sm text-[#E7D6C4] leading-relaxed">
            {nextPage
              ? `After sign-in we take you straight to the ${targetTitle}. Your account keeps saved checks, lender reports and complaint drafts in one place.`
              : 'Your account keeps saved contract checks, the lender watchlist and regulator drafts in one place.'}
          </p>
        </div>

        <ul className="space-y-2.5 text-xs text-[#EFE1D0]">
          {[
            'Six-factor contract checks with clause highlights',
            'Saved audit ledger and side-by-side comparison',
            'Lender watchlist and market risk trends',
            'Complaint builder with masked personal details',
          ].map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span className="material-symbols-outlined text-[16px] text-[#F2C879]">
                check
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="self-start text-xs font-semibold text-[#F7DCA6] hover:text-[#F2C879]"
        >
          ← Back to the welcome page
        </button>
      </div>

      <div className="lg:col-span-7 bg-sand-card border border-sand-border rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand-border pb-4 mb-5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab('signin')}
              className={tabClass('signin')}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setTab('signup')}
              className={tabClass('signup')}
            >
              Create Account
            </button>
          </div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-espresso-muted">
            {backend === 'supabase' ? 'Supabase account' : 'Demo mode'}
          </span>
        </div>

        {tab === 'signin' ? (
          <div className="panel-enter space-y-4">
            <div>
              <h2 className="font-display font-bold text-xl text-espresso">
                Welcome back
              </h2>
              <p className="text-xs text-espresso-muted mt-1">
                Sign in with your account, or use the demo account below to
                explore the workspace.
              </p>
            </div>
            <LoginForm
              submitLabel="Sign In & Continue"
              onAuthenticate={onAuthenticate}
              onSuccess={onSignedIn}
            />
          </div>
        ) : (
          <div className="panel-enter space-y-4">
            <div>
              <h2 className="font-display font-bold text-xl text-espresso">
                Create your account
              </h2>
              <p className="text-xs text-espresso-muted mt-1">
                {backend === 'supabase'
                  ? 'Your profile and saved checks are stored in your own Supabase project.'
                  : 'Your profile is stored on this device only. Add Supabase keys to store it online.'}
              </p>
            </div>
            <SignUpForm
              onSignUp={onSignUp}
              onSuccess={onSignedIn}
              submitLabel="Create Account & Continue"
            />
          </div>
        )}
      </div>
    </section>
  );
};
