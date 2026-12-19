import React from 'react';
import type { PageId } from '../types/loanguard';
import { Reveal } from '../components/ui/Motion';

interface MethodPageProps {
  onNavigate: (page: PageId) => void;
}

const PIPELINE = [
  {
    step: '01',
    icon: 'content_paste',
    title: 'Read the wording',
    body: 'The agreement text is split into sentences. Each sentence is compared with a library of fee, permission and conduct patterns for the chosen market.',
  },
  {
    step: '02',
    icon: 'straighten',
    title: 'Weigh each factor',
    body: 'Every match adds points to one of four factor scores. Weight depends on the clause type and on your review strictness setting.',
  },
  {
    step: '03',
    icon: 'insights',
    title: 'Combine to one score',
    body: 'The factor scores roll up into a 0 to 100 risk score. Bands are set per market, so a Zambian loan is judged against Zambian rules.',
  },
  {
    step: '04',
    icon: 'fact_check',
    title: 'Show the evidence',
    body: 'The score is only a summary. Every flagged clause keeps its original sentence and a plain-language note, so you can check the reason yourself.',
  },
];

const FACTORS = [
  {
    name: 'Cost and fees',
    weight: '30 points',
    detail: 'Upfront deduction, daily default charge, rollover fee, insurance and service fees. Converted to an effective yearly rate.',
  },
  {
    name: 'Data and permissions',
    weight: '25 points',
    detail: 'Contact list, SMS and bank-alert access, photo gallery and location. Permissions with no underwriting purpose score higher.',
  },
  {
    name: 'Recovery conduct',
    weight: '25 points',
    detail: 'Employer notices, calls to saved contacts, shaming messages and third-party collection wording.',
  },
  {
    name: 'Tenor and cooling-off',
    weight: '20 points',
    detail: 'Repayment window, rollover rules and whether you can cancel inside the legal cooling-off period.',
  },
];

const BANDS = [
  {
    range: '0 – 39',
    label: 'Low risk',
    tone: 'text-risk-low',
    dot: 'bg-risk-low',
    body: 'Terms look close to standard practice for the market. Check the quoted rate and tenor before you accept.',
  },
  {
    range: '40 – 69',
    label: 'Medium risk',
    tone: 'text-risk-medium',
    dot: 'bg-risk-medium',
    body: 'One or two clauses need attention. Ask the lender to explain or remove them in writing.',
  },
  {
    range: '70 – 100',
    label: 'High risk',
    tone: 'text-risk-high',
    dot: 'bg-risk-high',
    body: 'Cost or conduct terms fall well outside common practice. Compare another lender before you sign.',
  },
];

const SOURCES = [
  {
    icon: 'gavel',
    title: 'Published rules',
    body: 'FCCPC digital lending rules (Nigeria), BOZ consumer credit guidance (Zambia) and RBZ microfinance rules (Zimbabwe).',
  },
  {
    icon: 'public',
    title: 'Regulator registers',
    body: 'Licence status and public enforcement notices. We link to the official register instead of copying it.',
  },
  {
    icon: 'description',
    title: 'Agreement wording',
    body: 'Only the text you paste, and only on this device when you keep local saving on. No BVN, no PIN, no ID scans.',
  },
  {
    icon: 'groups',
    title: 'Borrower reports',
    body: 'Anonymous patterns reported by other users. They change the lender watchlist, never your personal score.',
  },
];

export const MethodPage: React.FC<MethodPageProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-14">
      <section className="rounded-3xl overflow-hidden border border-[#F2C879]/20 bg-gradient-to-br from-[#2A1810] via-[#241610] to-[#140B07] px-6 sm:px-10 py-10 sm:py-14 relative">
        <div
          className="absolute -top-24 -right-16 w-72 h-72 rounded-full bg-[#E0A458]/20 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative max-w-3xl space-y-4">
          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#F2C879]">
            Published method · Version 2026.1
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#FFFCF8] leading-[1.1] [text-wrap:balance]">
            How LoanGuard reads a loan agreement
          </h1>
          <p className="text-sm sm:text-base text-[#E7D6C4] leading-relaxed max-w-2xl">
            The same four steps run on every check. No hidden model, no credit
            decision about you. The output is a risk summary with the exact
            sentences that produced it.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('analyzer')}
              className="btn-gold btn-sheen inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold"
            >
              <span>Run a check</span>
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('faq')}
              className="btn-ghost-gold inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold"
            >
              Read the FAQ
            </button>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div className="max-w-3xl space-y-2">
          <p className="section-eyebrow">The pipeline</p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-espresso [text-wrap:balance]">
            Four steps, in the same order every time
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PIPELINE.map((item, i) => (
            <Reveal key={item.step} delay={i * 70}>
              <article className="premium-card h-full p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#F7DCA6] to-[#C97A32] text-[#2A1810] flex items-center justify-center shadow-[0_8px_18px_-12px_rgba(122,59,29,0.95)]">
                    <span className="material-symbols-outlined text-[19px]">{item.icon}</span>
                  </span>
                  <span className="font-mono text-[11px] font-bold tracking-wider text-espresso-muted">
                    {item.step}
                  </span>
                </div>
                <h3 className="font-display font-bold text-[15px] text-espresso">{item.title}</h3>
                <p className="text-xs leading-relaxed text-espresso-medium">{item.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-sand-card border border-sand-border rounded-2xl overflow-hidden">
          <div className="px-6 py-4 bg-sand-elevated border-b border-sand-border">
            <h2 className="font-display font-bold text-base text-espresso">
              What carries weight in the score
            </h2>
            <p className="text-xs text-espresso-muted mt-0.5">
              Weights apply to the standard review. Strict mode raises the weight of conduct clauses.
            </p>
          </div>
          <ul className="divide-y divide-sand-border">
            {FACTORS.map((factor) => (
              <li key={factor.name} className="px-6 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div className="space-y-1">
                  <p className="font-display font-bold text-sm text-espresso">{factor.name}</p>
                  <p className="text-xs text-espresso-medium leading-relaxed max-w-md">
                    {factor.detail}
                  </p>
                </div>
                <span className="text-[11px] font-mono font-bold text-caramel whitespace-nowrap sm:pt-0.5">
                  {factor.weight}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <h2 className="font-display font-bold text-base text-espresso px-1">What each band means</h2>
          {BANDS.map((band) => (
            <div key={band.range} className="factor-tile p-5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className={`inline-flex items-center gap-2 text-xs font-mono font-bold ${band.tone}`}>
                  <span className={`w-2 h-2 rounded-full ${band.dot}`} aria-hidden="true" />
                  {band.label}
                </span>
                <span className="font-mono text-[11px] text-espresso-muted tabular-nums">
                  {band.range}
                </span>
              </div>
              <p className="text-xs text-espresso-medium leading-relaxed">{band.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-6">
        <div className="max-w-3xl space-y-2">
          <p className="section-eyebrow">Inputs</p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-espresso [text-wrap:balance]">
            Where the information comes from
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {SOURCES.map((source) => (
            <div key={source.title} className="bg-sand-card border border-sand-border rounded-2xl p-5 flex gap-4">
              <span className="w-10 h-10 shrink-0 rounded-xl bg-sand-elevated border border-sand-border text-caramel flex items-center justify-center">
                <span className="material-symbols-outlined text-[19px]">{source.icon}</span>
              </span>
              <div className="space-y-1">
                <h3 className="font-display font-bold text-sm text-espresso">{source.title}</h3>
                <p className="text-xs text-espresso-medium leading-relaxed">{source.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-sand-border bg-sand-elevated p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-2">
          <p className="section-eyebrow">Limits</p>
          <h2 className="text-xl sm:text-2xl font-extrabold text-espresso">
            What the check cannot do
          </h2>
          <ul className="space-y-1.5 text-xs text-espresso-medium leading-relaxed pt-1">
            <li>• It does not give legal advice or a court-ready ruling.</li>
            <li>• It cannot confirm that a lender holds a current licence. Use the official register.</li>
            <li>• It does not see your account history, income or credit record.</li>
            <li>• It reads the text you paste. Terms sent later by a lender are not covered.</li>
          </ul>
        </div>
        <div className="lg:col-span-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('registry')}
            className="btn-tactile w-full text-left px-4 py-3 rounded-xl bg-sand-card border border-sand-border hover:border-caramel text-xs font-semibold text-espresso flex items-center justify-between gap-3"
          >
            <span>Check the lender directory</span>
            <span className="material-symbols-outlined text-[17px] text-caramel">arrow_forward</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('complaint')}
            className="btn-tactile w-full text-left px-4 py-3 rounded-xl bg-sand-card border border-sand-border hover:border-caramel text-xs font-semibold text-espresso flex items-center justify-between gap-3"
          >
            <span>Draft a regulator complaint</span>
            <span className="material-symbols-outlined text-[17px] text-caramel">arrow_forward</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="btn-tactile w-full text-left px-4 py-3 rounded-xl bg-sand-card border border-sand-border hover:border-caramel text-xs font-semibold text-espresso flex items-center justify-between gap-3"
          >
            <span>Set your market and language</span>
            <span className="material-symbols-outlined text-[17px] text-caramel">arrow_forward</span>
          </button>
        </div>
      </section>
    </div>
  );
};
