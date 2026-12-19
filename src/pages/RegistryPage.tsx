import React, { useState } from 'react';
import type {
  CommunitySignal,
  CountryCode,
  JurisdictionCode,
  LenderRegistryEntry,
} from '../types/loanguard';
import { LENDER_REGISTRY } from '../data/seedData';

interface RegistryPageProps {
  onRescanLender: (payload: {
    lender: string;
    jur: JurisdictionCode;
    termsText: string;
  }) => void;
  signals: CommunitySignal[];
  onVoteSignal: (id: string) => void;
  onAddSignal: (
    signal: Omit<CommunitySignal, 'id' | 'timeAgo' | 'votes'>
  ) => Promise<void>;
}

const COUNTRY_TO_JUR: Record<CountryCode, JurisdictionCode> = {
  NG: 'NG FCCPC',
  ZM: 'ZM BOZ',
  ZW: 'ZW RBZ',
};

export const RegistryPage: React.FC<RegistryPageProps> = ({
  onRescanLender,
  signals,
  onVoteSignal,
  onAddSignal,
}) => {
  const [search, setSearch] = useState('');
  const [country, setCountry] = useState<'ALL' | CountryCode>('ALL');
  const [selectedDiff, setSelectedDiff] = useState<LenderRegistryEntry>(LENDER_REGISTRY[0]);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCountry, setNewCountry] = useState<CountryCode>('NG');
  const [newQuote, setNewQuote] = useState('');
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);

  const handleSubmitSignal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (posting) return;
    if (!newTitle.trim() || !newQuote.trim()) {
      setPostError('Add a short pattern name and what happened.');
      return;
    }
    setPostError(null);
    setPosting(true);
    try {
      await onAddSignal({
        title: newTitle.trim(),
        country: newCountry,
        quote: `"${newQuote.trim().replace(/^"|"$/g, '')}"`,
      });
      setNewTitle('');
      setNewQuote('');
      setShowAddForm(false);
    } catch (err: unknown) {
      setPostError(
        err instanceof Error
          ? err.message
          : 'Could not post the report. Check your connection and try again.'
      );
    } finally {
      setPosting(false);
    }
  };

  const filtered = LENDER_REGISTRY.filter(
    (l) =>
      (country === 'ALL' || l.country === country) &&
      l.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Search Banner */}
      <section className="bg-espresso-dark text-[#FBF4EB] rounded-2xl p-7 sm:p-10 border border-espresso space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-wider text-bronze font-semibold">
              Lender Watchlist · Reference Directory
            </p>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[#FFFBF7]">
              Check a Lender &amp; Track Term Changes
            </h1>
            <p className="text-sm text-[#DFCCB8]">
              Verify whether a digital lender appears in sample regulatory records and spot silent clause changes before you re-borrow.
            </p>
          </div>

          <a
            href="https://fccpc.gov.ng"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-bronze hover:bg-bronze-hover text-espresso-dark text-xs font-bold shrink-0 transition-colors"
          >
            <span>Open Official FCCPC Register</span>
            <span className="material-symbols-outlined text-[16px]">open_in_new</span>
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-7 relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#DFCCB8]/70 text-[18px]">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search lender name (e.g. QuickCash, Lusaka Bridge, Harare SME)..."
              className="w-full pl-10 pr-4 py-3 rounded-lg bg-[#1B0F0A]/45 border border-[#E6D5C3]/20 text-sm text-[#FFFBF7] placeholder:text-[#DFCCB8]/55 focus:border-bronze focus:outline-none"
            />
          </div>

          <div className="md:col-span-5 flex flex-wrap gap-2 items-center">
            {([
              ['ALL', 'All'],
              ['NG', 'Nigeria'],
              ['ZM', 'Zambia'],
              ['ZW', 'Zimbabwe'],
            ] as const).map(([code, label]) => (
              <button
                key={code}
                type="button"
                onClick={() => setCountry(code)}
                className={`px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                  country === code
                    ? 'bg-bronze text-espresso-dark'
                    : 'bg-[#FFFBF7]/10 text-[#E6D5C3] hover:bg-[#FFFBF7]/18'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Split: Lender Cards + Watchlist Clause Diff */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-espresso">Lender Directory</h2>
            <span className="text-xs font-mono text-espresso-muted tabular-nums">
              {filtered.length} lenders shown
            </span>
          </div>

          <div className="space-y-4">
            {filtered.length === 0 ? (
              <p className="text-xs text-espresso-muted p-6 bg-sand-card border border-sand-border rounded-xl">
                No matching lenders found for your current search filter.
              </p>
            ) : (
              filtered.map((l) => {
                const statusTone =
                  l.tier === 'HIGH'
                    ? 'text-risk-high'
                    : l.tier === 'MEDIUM'
                      ? 'text-risk-medium'
                      : 'text-risk-low';
                const isSelected = selectedDiff.id === l.id;
                return (
                  <div
                    key={l.id}
                    className={`bg-sand-card rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                      isSelected
                        ? 'border-2 border-caramel'
                        : 'border border-sand-border'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display font-bold text-base text-espresso">{l.name}</h3>
                        <span className="text-xs font-mono text-caramel">
                          {l.country} · {l.reg}
                        </span>
                      </div>
                      <p className="text-xs text-espresso-medium">
                        {l.status} · <span className="font-mono font-semibold tabular-nums">{l.apr}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className={`text-xs font-mono font-bold ${statusTone}`}>
                        {l.tier} RISK
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedDiff(l)}
                        className="btn-tactile px-3.5 py-1.5 rounded-lg bg-sand-elevated hover:bg-caramel hover:text-[#FFFBF7] border border-sand-border text-xs font-semibold text-espresso whitespace-nowrap"
                      >
                        View Diff
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Watchlist Clause Diff */}
        <section className="lg:col-span-5 bg-sand-card border border-sand-border rounded-2xl p-6 space-y-5">
          <div key={selectedDiff.id} className="panel-enter space-y-5">
            <div className="flex items-center justify-between border-b border-sand-border pb-4 gap-2">
              <div>
                <p className="text-[11px] font-mono uppercase text-caramel font-semibold">
                  Watchlist Term Diff
                </p>
                <h2 className="font-display font-extrabold text-lg text-espresso">
                  {selectedDiff.name}
                </h2>
              </div>
              <span className="text-xs font-mono font-bold text-risk-high whitespace-nowrap">
                Terms Changed
              </span>
            </div>

          <p className="text-xs text-espresso-medium leading-relaxed">
            When you re-check a lender on your watchlist, LoanGuard compares the normalised clause fingerprint against your saved check.
          </p>

          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-xl bg-risk-high-bg/75 border border-[#EAC5BF] space-y-1">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-risk-high">
                <span className="material-symbols-outlined text-[15px]">add_circle</span>
                <span>Added Clause (New Risk)</span>
              </div>
              <p className="text-espresso-dark leading-relaxed">{selectedDiff.added}</p>
            </div>

            <div className="p-3.5 rounded-xl bg-sand-elevated border border-sand-border space-y-1">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-espresso-muted">
                <span className="material-symbols-outlined text-[15px]">remove_circle</span>
                <span>Removed Clause</span>
              </div>
              <p className="text-espresso-muted line-through leading-relaxed">
                {selectedDiff.removed}
              </p>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between text-[11px] font-mono text-espresso-muted border-t border-sand-border">
            <span>Last verified: {selectedDiff.lastVerified}</span>
            <button
              type="button"
              onClick={() =>
                onRescanLender({
                  lender: selectedDiff.name,
                  jur: COUNTRY_TO_JUR[selectedDiff.country],
                  termsText: selectedDiff.sampleTerms,
                })
              }
              className="text-caramel font-semibold hover:underline"
            >
              Re-scan Terms →
            </button>
          </div>
          </div>
        </section>
      </div>

      {/* Borrower reports: what users met with these lenders */}
      <section className="bg-espresso-dark text-[#FBF4EB] rounded-2xl p-6 sm:p-8 border border-espresso space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <p className="text-xs font-mono uppercase text-bronze font-semibold">
              Borrower Reports
            </p>
            <h2 className="font-display font-extrabold text-xl text-[#FFFBF7] mt-0.5">
              Patterns reported by other borrowers
            </h2>
            <p className="text-xs text-[#DFCCB8] leading-relaxed mt-1 max-w-2xl">
              Tap “I saw this too” when a report matches your experience. Names,
              phone numbers and account details are removed before a report is
              saved.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setPostError(null);
              setShowAddForm((s) => !s);
            }}
            className="px-3.5 py-2 rounded-lg bg-[#FFFBF7]/10 hover:bg-[#FFFBF7]/18 border border-[#E6D5C3]/25 text-xs font-semibold text-bronze whitespace-nowrap transition-colors shrink-0"
          >
            {showAddForm ? 'Cancel' : '+ Add report'}
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleSubmitSignal}
            className="panel-enter p-4 rounded-xl bg-[#1B0F0A]/45 border border-[#E6D5C3]/20 space-y-3"
          >
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Pattern (e.g. Hidden rollover)"
                className="col-span-2 rounded-lg border border-[#E6D5C3]/20 bg-[#1B0F0A]/60 px-3 py-2 text-xs text-[#FFFBF7] placeholder:text-[#DFCCB8]/50"
                required
              />
              <select
                aria-label="Market"
                value={newCountry}
                onChange={(e) => setNewCountry(e.target.value as CountryCode)}
                className="rounded-lg border border-[#E6D5C3]/20 bg-[#1B0F0A]/60 px-2.5 py-2 text-xs text-[#FFFBF7]"
              >
                <option value="NG">NG</option>
                <option value="ZM">ZM</option>
                <option value="ZW">ZW</option>
              </select>
            </div>
            <textarea
              rows={2}
              value={newQuote}
              onChange={(e) => setNewQuote(e.target.value)}
              placeholder="Describe what happened without names, phone numbers, or account info..."
              className="w-full rounded-lg border border-[#E6D5C3]/20 bg-[#1B0F0A]/60 px-3 py-2 text-xs text-[#FFFBF7] placeholder:text-[#DFCCB8]/50"
              required
            />
            {postError && (
              <p role="alert" className="text-xs font-semibold text-[#F7B4AA]">
                {postError}
              </p>
            )}
            <button
              type="submit"
              disabled={posting}
              className="w-full py-2 rounded-lg bg-bronze hover:bg-bronze-hover text-espresso-dark text-xs font-bold transition-colors disabled:opacity-60"
            >
              {posting ? 'Posting…' : 'Post anonymous report'}
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {signals.map((sig) => (
            <div
              key={sig.id}
              className="panel-enter p-4 rounded-xl bg-[#FFFBF7]/[0.05] border border-[#E6D5C3]/15 space-y-2.5"
            >
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="font-bold text-bronze truncate">{sig.title}</span>
                <span className="font-mono text-[11px] text-[#DFCCB8]/70 whitespace-nowrap">
                  {sig.country} · {sig.timeAgo}
                </span>
              </div>
              <p className="text-xs text-[#E6D5C3] leading-relaxed">{sig.quote}</p>
              <button
                type="button"
                onClick={() => onVoteSignal(sig.id)}
                className={`btn-tactile inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-[11px] font-mono tabular-nums ${
                  sig.voted
                    ? 'bg-bronze text-espresso-dark border-bronze font-bold'
                    : 'bg-bronze/15 hover:bg-bronze/25 border-bronze/35 text-bronze'
                }`}
              >
                <span className="material-symbols-outlined text-[14px]">thumb_up</span>
                <span>I saw this too ({sig.votes})</span>
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
