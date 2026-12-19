import React, { useState } from 'react';
import type { PageId } from '../types/loanguard';
import { ASSETS } from '../data/seedData';
import { Counter, Reveal, TiltCard, useSpotlight } from '../components/ui/Motion';

interface HomePageProps {
  onNavigate: (page: PageId) => void;
}

const TICKER = [
  'FCCPC Digital Lending Rules 2025',
  'NDPA 2023',
  'Bank of Zambia Consumer Credit',
  'RBZ Microfinance Act',
  'Data Protection Act 2021',
  'Cyber & Data Protection Act 2021',
  'Effective APR Benchmark',
  'Licensed Lender Register',
];

const HERO_STATS = [
  { value: 6, suffix: '', label: 'Risk factors checked' },
  { value: 3, suffix: '', label: 'Markets covered' },
  { value: 0, suffix: '', label: 'IDs we ask for' },
];

const SCAN_FACTORS = [
  {
    icon: 'payments',
    tag: 'Cost',
    title: 'Upfront fees and penalties',
    body: 'Deductions taken before payout, daily default charges and rollover fees, converted to a true yearly rate.',
  },
  {
    icon: 'phonelink_lock',
    tag: 'Privacy',
    title: 'App permissions requested',
    body: 'Contact lists, SMS logs, gallery access and location: what the lender asks for, and why it matters.',
  },
  {
    icon: 'campaign',
    tag: 'Conduct',
    title: 'Recovery and contact rules',
    body: 'Employer notices, third-party calls and shaming language that consumer rules usually restrict.',
  },
  {
    icon: 'schedule',
    tag: 'Tenor',
    title: 'Repayment window',
    body: 'A seven-day loan costs far more than the same fee spread over a month. We show both sides.',
  },
  {
    icon: 'receipt_long',
    tag: 'Disclosure',
    title: 'Hidden charges',
    body: 'Processing, insurance and service fees buried in the wording, pulled out into plain language.',
  },
  {
    icon: 'verified_user',
    tag: 'Status',
    title: 'Regulator standing',
    body: 'Licence marks, watchlist changes and term edits across Nigeria, Zambia and Zimbabwe.',
  },
];

const STEPS = [
  {
    step: '01',
    tag: 'Account & Region',
    title: 'Open your workspace',
    body: 'Create a profile or use the demo account. Choose Nigeria, Zambia or Zimbabwe and your reading language.',
    icon: 'travel_explore',
    page: 'settings' as PageId,
  },
  {
    step: '02',
    tag: 'Contract & Permissions',
    title: 'Run the six-factor check',
    body: 'Paste the agreement, tick the permissions the app asked for, and read the marked clauses with margin notes.',
    icon: 'highlight',
    page: 'analyzer' as PageId,
  },
  {
    step: '03',
    tag: 'Ledger & Filing',
    title: 'Compare, save, file',
    body: 'Keep the result in your ledger, compare lenders side by side, and export a redacted complaint draft.',
    icon: 'gavel',
    page: 'complaint' as PageId,
  },
];

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const [imgError, setImgError] = useState(false);
  const [cardPaused, setCardPaused] = useState(false);

  const [currency, setCurrency] = useState<'NGN' | 'ZMW' | 'ZWG'>('NGN');
  const [principal, setPrincipal] = useState(100000);
  const [feePct, setFeePct] = useState(20);
  const [days, setDays] = useState(7);

  const spotlight = useSpotlight();

  const sym = currency === 'NGN' ? '₦' : currency === 'ZMW' ? 'K' : 'ZiG ';
  const received = Math.round(principal * (1 - feePct / 100));
  const extraCost = principal - received;
  const perDay = Math.round(extraCost / Math.max(1, days));
  const apr =
    received > 0
      ? Math.round((extraCost / received) * (365 / Math.max(1, days)) * 100)
      : 0;

  const gaugeRadius = 54;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeProgress = Math.min(1, apr / 600);
  const gaugeColor = apr >= 200 ? '#B91C1C' : apr >= 80 ? '#B45309' : '#2F6B48';

  const scrollToSteps = () => {
    document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-16">
      {/* Hero */}
      <section
        ref={spotlight.ref}
        onMouseMove={spotlight.onMouseMove}
        className="hero-shell"
      >
        <div className="aurora-blob aurora-blob-1" aria-hidden="true" />
        <div className="aurora-blob aurora-blob-2" aria-hidden="true" />
        <div className="aurora-blob aurora-blob-3" aria-hidden="true" />
        <div className="hero-grid" aria-hidden="true" />

        <div className="relative z-[2] grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 p-7 sm:p-12 flex flex-col justify-between gap-10">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#F2C879]/12 border border-[#F2C879]/28">
                <span className="pulse-dot w-1.5 h-1.5 rounded-full bg-[#7BD8A0]" aria-hidden="true" />
                <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#F2C879]">
                  Consumer credit review · NG · ZM · ZW
                </span>
              </div>

              <h1 className="text-[2.15rem] sm:text-5xl lg:text-[3.5rem] font-extrabold leading-[1.05] tracking-tight text-[#FFFCF8] [text-wrap:balance]">
                Know the <span className="gold-text">real cost</span> before you sign.
              </h1>

              <p className="text-base sm:text-[17px] text-[#EBDAC6] leading-relaxed max-w-xl">
                LoanGuard reads a digital loan agreement, marks the clauses that
                cost you money, and shows the true yearly rate — in plain English
                or Nigerian Pidgin. No BVN. No bank PIN.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('settings')}
                  className="btn-gold btn-sheen btn-tactile group inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold whitespace-nowrap"
                >
                  <span>Sign In or Create Account</span>
                  <span className="material-symbols-outlined text-[18px] transition-transform duration-200 group-hover:translate-x-1">
                    arrow_forward
                  </span>
                </button>
                <button
                  type="button"
                  onClick={scrollToSteps}
                  className="btn-ghost-gold inline-flex items-center gap-2 px-5 py-3.5 rounded-xl text-sm font-semibold whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[18px]">play_circle</span>
                  <span>See how it works</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#E3CFB6]">
                <span className="inline-flex items-center gap-2">
                  <span className="material-symbols-outlined text-[17px] text-[#E0A458]">lock</span>
                  Text stays on this device
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="material-symbols-outlined text-[17px] text-[#E0A458]">translate</span>
                  English &amp; Pidgin verdicts
                </span>
              </div>
            </div>

            <div className="space-y-6">
              <div className="hero-rule" aria-hidden="true" />
              <div className="grid grid-cols-3 gap-4 max-w-md">
                {HERO_STATS.map((stat) => (
                  <div key={stat.label}>
                    <p className="font-display text-xl sm:text-2xl font-extrabold text-[#F7DCA6] tabular-nums">
                      <Counter value={stat.value} suffix={stat.suffix} />
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-[#D8C0A6] mt-0.5 leading-snug">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 3D card stage */}
          <div className="lg:col-span-5 relative min-h-[440px] lg:min-h-full p-8 flex flex-col items-center justify-center border-t lg:border-t-0 lg:border-l border-[#F2C879]/12 overflow-hidden">
            <div className="orbit-ring w-[430px] h-[430px] top-1/2 left-1/2 -ml-[215px] -mt-[215px]" aria-hidden="true" />
            <div className="orbit-ring orbit-ring-reverse w-[310px] h-[310px] top-1/2 left-1/2 -ml-[155px] -mt-[155px]" aria-hidden="true" />
            <div className="absolute inset-0 atm-spotlight opacity-80" aria-hidden="true" />
            <div className="scan-line absolute inset-x-10 top-1/3" aria-hidden="true" />

            <div className="relative z-[2] atm-stage w-full max-w-[350px] flex flex-col items-center">
              <div className={`atm-float w-full ${cardPaused ? 'is-paused' : ''}`}>
                <button
                  type="button"
                  aria-label={cardPaused ? 'Resume card rotation' : 'Pause card rotation'}
                  onClick={() => setCardPaused((p) => !p)}
                  className="block w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F2C879] rounded-[16px]"
                >
                  <div
                    className={`atm-card-3d w-full aspect-[1.586/1] rounded-[16px] ${
                      cardPaused ? 'is-paused' : ''
                    }`}
                  >
                    <div className="atm-card-core atm-card-core-3" aria-hidden="true" />
                    <div className="atm-card-core atm-card-core-2" aria-hidden="true" />
                    <div className="atm-card-core atm-card-core-1" aria-hidden="true" />

                    <div className="atm-card-face atm-card-front atm-surface-front p-5 sm:p-6 flex flex-col justify-between text-espresso-dark">
                      <div className="atm-sheen" aria-hidden="true" />

                      <div className="relative flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-md bg-espresso-dark text-[#F5D68B] flex items-center justify-center">
                            <span
                              className="material-symbols-outlined text-[16px]"
                              style={{ fontVariationSettings: "'FILL' 1" }}
                            >
                              verified_user
                            </span>
                          </span>
                          <div>
                            <p className="font-display font-extrabold text-sm leading-none tracking-tight text-espresso-dark">
                              LoanGuard
                            </p>
                            <p className="text-[9px] font-mono uppercase tracking-[0.16em] text-espresso font-semibold mt-0.5">
                              Consumer Shield
                            </p>
                          </div>
                        </div>

                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          className="w-5 h-5 text-espresso-dark/80"
                          aria-hidden="true"
                        >
                          <path d="M8.5 14.5A3.5 3.5 0 0 0 8.5 9.5" />
                          <path d="M12 17a7 7 0 0 0 0-10" />
                          <path d="M15.5 19.5a10.5 10.5 0 0 0 0-15" />
                        </svg>
                      </div>

                      <div className="relative space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="atm-chip-gold w-11 h-8 rounded-md p-1 flex items-center justify-center">
                            <svg
                              viewBox="0 0 36 26"
                              fill="none"
                              stroke="#6E4514"
                              strokeWidth="1.2"
                              className="w-full h-full opacity-75"
                              aria-hidden="true"
                            >
                              <rect x="2" y="2" width="32" height="22" rx="3" />
                              <line x1="12" y1="2" x2="12" y2="24" />
                              <line x1="24" y1="2" x2="24" y2="24" />
                              <line x1="2" y1="9" x2="12" y2="9" />
                              <line x1="2" y1="17" x2="12" y2="17" />
                              <line x1="24" y1="9" x2="34" y2="9" />
                              <line x1="24" y1="17" x2="34" y2="17" />
                            </svg>
                          </div>
                          <span className="text-[10px] font-mono uppercase tracking-wider text-espresso-dark/80 font-semibold">
                            Net Payout Check
                          </span>
                        </div>

                        <p className="font-mono font-bold text-sm sm:text-base tracking-[0.2em] text-espresso-dark tabular-nums">
                          •••• &nbsp;•••• &nbsp;•••• &nbsp;4829
                        </p>
                      </div>

                      <div className="relative flex items-end justify-between">
                        <div>
                          <p className="text-[9px] font-mono uppercase tracking-wider text-espresso/85">
                            Zero-KYC Protection
                          </p>
                          <p className="font-display font-bold text-xs text-espresso-dark">
                            TERMS VERIFIED FIRST
                          </p>
                        </div>
                        <div className="flex items-center -space-x-2" aria-hidden="true">
                          <span className="w-6 h-6 rounded-full bg-[#B96A2C]/85 border border-[#F6D78A]/65" />
                          <span className="w-6 h-6 rounded-full bg-[#E8B85F]/90 border border-[#FFF3D1]/65" />
                        </div>
                      </div>
                    </div>

                    <div className="atm-card-face atm-card-back atm-surface-back py-4 flex flex-col justify-between text-espresso-dark">
                      <div className="atm-sheen" aria-hidden="true" />

                      <div className="relative h-9 w-full bg-espresso-dark/95 mt-1" />

                      <div className="relative px-5 space-y-2">
                        <div className="flex items-center justify-between gap-3 bg-[#FFFCF8]/90 rounded px-3 py-1.5 border border-[#E6D5C3]">
                          <span className="text-[10px] font-mono font-semibold tracking-wider text-espresso-dark">
                            NO BVN · NO PIN · NO CONTACTS
                          </span>
                          <span className="font-mono font-bold text-xs text-caramel tabular-nums">
                            SAFE
                          </span>
                        </div>
                        <p className="text-[10px] leading-snug text-espresso-dark/85">
                          Always check upfront fees, effective APR, and app permissions before
                          accepting any disbursement.
                        </p>
                      </div>

                      <div className="relative px-5 flex items-center justify-between text-[10px] font-mono text-espresso-dark/85">
                        <span>NG FCCPC · ZM BOZ · ZW RBZ</span>
                        <span className="w-6 h-4 rounded-sm atm-chip-gold inline-block" aria-hidden="true" />
                      </div>
                    </div>
                  </div>
                </button>
              </div>

              <div
                className={`atm-shadow w-3/4 h-3.5 rounded-full bg-[#120905]/70 blur-md mt-7 ${
                  cardPaused ? 'is-paused' : ''
                }`}
                aria-hidden="true"
              />
              <div className="card-reflection" aria-hidden="true" />
              <p className="mt-1 text-[11px] font-mono text-[#D8C0A6]/85">
                {cardPaused ? 'Paused — click the card to resume' : 'Click the card to pause the rotation'}
              </p>
            </div>

            <div className="hidden sm:flex float-y absolute top-8 right-6 chip-dark items-center gap-2 px-3 py-2 rounded-xl">
              <span className="material-symbols-outlined text-[15px] text-[#7BD8A0]">shield</span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#F7DCA6]">
                6-Factor Scan
              </span>
            </div>
            <div className="hidden sm:flex float-y-slow absolute bottom-14 left-5 chip-dark items-center gap-2 px-3 py-2 rounded-xl">
              <span className="material-symbols-outlined text-[15px] text-[#E0A458]">
                document_scanner
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#F7DCA6]">
                Clause Reader
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Regulator ticker */}
      <div className="marquee -mt-8">
        <div className="marquee-track py-3">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex items-center gap-12 pr-12" aria-hidden={copy === 1}>
              {TICKER.map((item) => (
                <span
                  key={`${copy}-${item}`}
                  className="flex items-center gap-3 whitespace-nowrap text-[11px] font-mono uppercase tracking-[0.2em] text-espresso-medium"
                >
                  <span className="w-1 h-1 rounded-full bg-caramel" aria-hidden="true" />
                  {item}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* What the scan checks */}
      <section className="space-y-7">
        <Reveal>
          <div className="max-w-3xl space-y-2.5">
            <p className="section-eyebrow">Six-factor review</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-espresso leading-[1.1] [text-wrap:balance]">
              Every agreement is read the same way
            </h2>
            <p className="text-sm text-espresso-medium leading-relaxed">
              The scan looks at cost, permissions, conduct, tenor, disclosure and
              regulator status. Each result points to the exact sentence it came
              from, so you can check it yourself.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {SCAN_FACTORS.map((factor, i) => (
            <Reveal key={factor.title} delay={i * 70}>
              <article className="factor-tile h-full p-6 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#F7DCA6] to-[#C97A32] text-[#2A1810] flex items-center justify-center shadow-[0_8px_18px_-12px_rgba(122,59,29,0.95)]">
                    <span className="material-symbols-outlined text-[19px]">{factor.icon}</span>
                  </span>
                  <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-caramel/80 font-semibold">
                    {factor.tag}
                  </span>
                </div>
                <h3 className="font-display font-bold text-[15px] text-espresso">
                  {factor.title}
                </h3>
                <p className="text-xs leading-relaxed text-espresso-medium">
                  {factor.body}
                </p>
                <div className="mt-auto pt-3 border-t border-sand-border/80">
                  <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-espresso-muted">
                    Included in every scan
                  </span>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="space-y-7 scroll-mt-24">
        <Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-2.5">
              <p className="section-eyebrow">How it works</p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-espresso leading-[1.1] [text-wrap:balance]">
                Three steps from fine print to a clear decision
              </h2>
              <p className="text-sm text-espresso-medium leading-relaxed max-w-2xl">
                Built to surface exact contract clauses, daily borrowing cost and
                statutory rules, so you decide with facts instead of pressure.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('method')}
                className="group inline-flex items-center gap-1.5 text-xs font-semibold text-caramel hover:underline pt-1"
              >
                <span>Read the full scoring method</span>
                <span className="material-symbols-outlined text-[15px] transition-transform duration-200 group-hover:translate-x-0.5">
                  arrow_forward
                </span>
              </button>
            </div>

            <div className="lg:col-span-5">
              {!imgError ? (
                <div className="group relative rounded-2xl overflow-hidden border border-sand-border bg-sand-card shadow-[0_24px_50px_-34px_rgba(63,28,14,0.75)]">
                  <img
                    src={ASSETS.heroBorrower}
                    alt="Borrower reviewing digital loan terms on a phone"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-44 object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-espresso-dark/55 via-transparent to-transparent" />
                  <p className="absolute bottom-3 left-4 text-[10px] font-mono uppercase tracking-[0.18em] text-[#F7DCA6]">
                    Read first, borrow second
                  </p>
                </div>
              ) : (
                <div className="h-44 rounded-2xl border border-sand-border bg-sand-elevated flex items-center justify-center text-xs font-semibold text-caramel">
                  Independent consumer review
                </div>
              )}
            </div>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STEPS.map((card, i) => (
            <Reveal key={card.step} delay={i * 90}>
              <TiltCard className="h-full">
                <button
                  type="button"
                  onClick={() => onNavigate(card.page)}
                  className="premium-card group relative block w-full h-full text-left p-6 space-y-3.5 overflow-hidden"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#F7DCA6] to-[#C97A32] text-[#2A1810] flex items-center justify-center shadow-[0_6px_14px_-8px_rgba(122,59,29,0.9)]">
                        <span className="material-symbols-outlined text-[18px]">{card.icon}</span>
                      </span>
                      <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-caramel">
                        {card.step}. {card.tag}
                      </p>
                    </div>
                    <span className="material-symbols-outlined text-[16px] text-caramel/50 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-caramel">
                      arrow_forward
                    </span>
                  </div>

                  <h3 className="font-display font-bold text-base text-espresso tilt-lift">
                    {card.title}
                  </h3>
                  <p className="text-xs text-espresso-medium leading-relaxed">{card.body}</p>
                </button>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Calculator */}
      <section className="space-y-6">
        <Reveal>
          <div className="rounded-3xl border border-sand-border bg-gradient-to-br from-[#FFFDFA] via-[#FAF3E8] to-[#EFDDC8] p-6 sm:p-10 shadow-[0_30px_70px_-50px_rgba(63,28,14,0.8)]">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="section-eyebrow">True cost calculator</p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-espresso mt-1.5 [text-wrap:balance]">
                  See what a short-term loan really costs
                </h2>
                <p className="text-sm text-espresso-medium mt-1.5 max-w-xl">
                  Move the sliders. The gauge shows the effective yearly rate, not
                  the flat fee the lender quotes.
                </p>
              </div>

              <select
                aria-label="Select loan currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as 'NGN' | 'ZMW' | 'ZWG')}
                className="rounded-xl border border-sand-border bg-sand-card px-3.5 py-2.5 text-xs font-semibold text-espresso self-start sm:self-auto"
              >
                <option value="NGN">Nigeria (₦ NGN)</option>
                <option value="ZMW">Zambia (K ZMW)</option>
                <option value="ZWG">Zimbabwe (ZiG ZWG)</option>
              </select>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mt-8">
              <div className="lg:col-span-5 space-y-6">
                {[
                  {
                    label: 'Principal',
                    value: `${sym}${principal.toLocaleString()}`,
                    min: 10000,
                    max: 500000,
                    step: 5000,
                    current: principal,
                    set: setPrincipal,
                  },
                  {
                    label: 'Upfront Fee',
                    value: `${feePct}%`,
                    min: 0,
                    max: 40,
                    step: 1,
                    current: feePct,
                    set: setFeePct,
                  },
                  {
                    label: 'Days to Repay',
                    value: `${days} days`,
                    min: 3,
                    max: 180,
                    step: 1,
                    current: days,
                    set: setDays,
                  },
                ].map((slider) => (
                  <div key={slider.label}>
                    <div className="flex justify-between items-baseline text-xs font-semibold mb-2">
                      <span className="text-espresso">{slider.label}</span>
                      <span className="font-mono text-caramel tabular-nums text-sm">
                        {slider.value}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={slider.min}
                      max={slider.max}
                      step={slider.step}
                      value={slider.current}
                      aria-label={slider.label}
                      onChange={(e) => slider.set(Number(e.target.value))}
                      className="warm-slider w-full"
                    />
                  </div>
                ))}
              </div>

              <div className="lg:col-span-7">
                <div className="premium-card rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-5 gap-6 items-center">
                  <div className="sm:col-span-2 flex flex-col items-center">
                    <div className="relative w-[136px] h-[136px]">
                      <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
                        <circle
                          cx="64"
                          cy="64"
                          r={gaugeRadius}
                          fill="none"
                          stroke="#E7D6C2"
                          strokeWidth="10"
                        />
                        <circle
                          cx="64"
                          cy="64"
                          r={gaugeRadius}
                          fill="none"
                          stroke={gaugeColor}
                          strokeWidth="10"
                          strokeLinecap="round"
                          className="apr-gauge-ring"
                          strokeDasharray={gaugeCircumference}
                          strokeDashoffset={gaugeCircumference * (1 - gaugeProgress)}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-display font-extrabold text-lg text-espresso tabular-nums leading-none">
                          {apr.toLocaleString()}%
                        </span>
                        <span className="text-[9px] uppercase tracking-wider text-espresso-muted mt-1">
                          Effective APR
                        </span>
                      </div>
                    </div>
                    <span
                      className={`mt-3 text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                        apr >= 200
                          ? 'bg-risk-high-bg text-risk-high'
                          : apr >= 80
                            ? 'bg-risk-medium-bg text-risk-medium'
                            : 'bg-risk-low-bg text-risk-low'
                      }`}
                    >
                      {apr >= 200 ? 'Very high cost' : apr >= 80 ? 'High cost' : 'Moderate cost'}
                    </span>
                  </div>

                  <div className="sm:col-span-3 grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-espresso-muted">
                        You Receive
                      </p>
                      <p className="font-display font-extrabold text-lg text-espresso mt-0.5">
                        <Counter value={received} prefix={sym} />
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-espresso-muted">
                        You Repay
                      </p>
                      <p className="font-display font-extrabold text-lg text-caramel mt-0.5">
                        <Counter value={principal} prefix={sym} />
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-espresso-muted">
                        Extra Cost
                      </p>
                      <p className="font-display font-extrabold text-lg text-risk-high mt-0.5">
                        <Counter value={extraCost} prefix={sym} />
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-espresso-muted">
                        Per Day
                      </p>
                      <p className="font-display font-extrabold text-lg text-espresso-dark mt-0.5">
                        <Counter value={perDay} prefix={sym} />
                      </p>
                    </div>
                  </div>

                  <div className="sm:col-span-5 space-y-1.5 pt-4 border-t border-sand-border">
                    <div className="flex justify-between text-[11px] font-mono text-espresso-muted">
                      <span>Disbursed vs. Upfront Fee</span>
                      <span className="tabular-nums">
                        {100 - feePct}% received · {feePct}% fee
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-sand-elevated overflow-hidden flex">
                      <div
                        className="h-full bg-gradient-to-r from-espresso to-cocoa transition-all duration-500 ease-out"
                        style={{ width: `${100 - feePct}%` }}
                      />
                      <div
                        className="h-full bg-gradient-to-r from-amber to-cognac transition-all duration-500 ease-out"
                        style={{ width: `${feePct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Closing band */}
      <Reveal>
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2A1810] via-[#241610] to-[#140B07] border border-[#F2C879]/20 px-6 sm:px-10 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#E0A458]/20 blur-3xl" aria-hidden="true" />
          <div className="relative space-y-1.5">
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#F2C879]">
              Start with one agreement
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#FFFCF8] [text-wrap:balance]">
              Check the terms before you accept them.
            </h2>
            <p className="text-sm text-[#E7D6C4] max-w-xl">
              Create an account to save checks, or open the demo workspace to look
              around first.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="btn-gold btn-sheen relative inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold whitespace-nowrap"
          >
            <span>Create your account</span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </button>
        </section>
      </Reveal>
    </div>
  );
};
