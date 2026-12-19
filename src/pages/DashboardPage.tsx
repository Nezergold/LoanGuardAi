import React, { useEffect, useState } from 'react';
import type { ContractAuditRecord, JurisdictionCode, PageId } from '../types/loanguard';
import { ASSETS } from '../data/seedData';

interface DashboardPageProps {
  records: ContractAuditRecord[];
  onInspectInAnalyzer: (record: ContractAuditRecord) => void;
  onNavigate: (page: PageId) => void;
}

type MarketFilter = 'ALL' | JurisdictionCode;

export const DashboardPage: React.FC<DashboardPageProps> = ({
  records,
  onInspectInAnalyzer,
  onNavigate,
}) => {
  const [market, setMarket] = useState<MarketFilter>('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    records.slice(0, 2).map((r) => r.id)
  );
  const [drawerRecord, setDrawerRecord] = useState<ContractAuditRecord | null>(null);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (!drawerRecord) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerRecord(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerRecord]);

  const filtered =
    market === 'ALL' ? records : records.filter((r) => r.jur === market);

  const highCount = filtered.filter((r) => r.tier === 'HIGH').length;
  const meanApr = filtered.length
    ? Math.round(filtered.reduce((acc, r) => acc + r.apr, 0) / filtered.length)
    : 0;

  const toggleCompare = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const comparedRecords = selectedIds
    .map((id) => records.find((r) => r.id === id))
    .filter((r): r is ContractAuditRecord => Boolean(r));

  return (
    <div className="space-y-8">
      {/* Executive Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-espresso-dark text-[#FBF4EB] rounded-2xl p-6 sm:p-8 border border-espresso">
        <div className="lg:col-span-8 space-y-3">
          <p className="text-xs font-mono uppercase tracking-wider text-bronze font-semibold">
            Saved Checks &amp; Comparison
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-[#FFFBF7]">
            Audit Ledger &amp; Contract Comparison
          </h1>
          <p className="text-sm text-[#DFCCB8] max-w-2xl">
            Review audited loan agreements across Nigeria, Zambia, and Zimbabwe, and compare up to three contracts side by side.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            {(['ALL', 'NG FCCPC', 'ZM BOZ', 'ZW RBZ'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMarket(m)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  market === m
                    ? 'bg-bronze text-espresso-dark'
                    : 'bg-[#FFFBF7]/10 text-[#E6D5C3] hover:bg-[#FFFBF7]/18'
                }`}
              >
                {m === 'ALL' ? 'All Markets' : m}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4">
          {!imgError ? (
            <img
              src={ASSETS.shieldVisual}
              alt="Consumer protection shield"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-44 object-cover rounded-xl border border-bronze/30"
            />
          ) : (
            <div className="w-full h-44 rounded-xl border border-bronze/30 bg-[#1B0F0A]/40 flex items-center justify-center text-xs font-mono text-bronze">
              Audit Ledger
            </div>
          )}
        </div>
      </div>

      {/* 4-KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-sand-card border border-sand-border rounded-xl p-5">
          <p className="text-xs font-mono uppercase text-espresso-muted">Audited Contracts</p>
          <p className="font-display font-extrabold text-3xl text-espresso mt-1 tabular-nums">
            {filtered.length}
          </p>
        </div>
        <div className="bg-sand-card border border-sand-border rounded-xl p-5">
          <p className="text-xs font-mono uppercase text-espresso-muted">High-Risk Flagged</p>
          <p className="font-display font-extrabold text-3xl text-risk-high mt-1 tabular-nums">
            {highCount}
          </p>
        </div>
        <div className="bg-sand-card border border-sand-border rounded-xl p-5">
          <p className="text-xs font-mono uppercase text-espresso-muted">Mean Effective APR</p>
          <p className="font-display font-extrabold text-3xl text-caramel mt-1 tabular-nums">
            {meanApr}%
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('registry')}
          className="text-left bg-sand-card border border-sand-border hover:border-caramel rounded-xl p-5 transition-colors"
        >
          <p className="text-xs font-mono uppercase text-espresso-muted">Watchlist Status</p>
          <p className="font-display font-extrabold text-3xl text-risk-low mt-1">Active</p>
        </button>
      </div>

      {/* Audit Ledger Table */}
      <div className="bg-sand-card border border-sand-border rounded-2xl overflow-hidden">
        <div className="px-6 py-4 bg-sand-elevated border-b border-sand-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-display font-bold text-base text-espresso">Audit Ledger</h2>
          <span className="text-xs font-mono text-espresso-muted">
            Select up to 3 to compare · Click Inspect for details
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-espresso">No audited contracts in this view.</p>
            <p className="text-xs text-espresso-muted">
              Scan a loan agreement in the Contract Analyzer to add it to your ledger.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('analyzer')}
              className="px-4 py-2 rounded-lg bg-caramel hover:bg-caramel-hover text-[#FFFBF7] text-xs font-semibold transition-colors"
            >
              Open Contract Analyzer
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-sand-border bg-sand-canvas/60 text-xs font-mono uppercase text-espresso-muted">
                  <th className="py-3 px-4">Compare</th>
                  <th className="py-3 px-4">Lender</th>
                  <th className="py-3 px-4">Jurisdiction</th>
                  <th className="py-3 px-4">Effective APR</th>
                  <th className="py-3 px-4">Tenor</th>
                  <th className="py-3 px-4">Risk Verdict</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-border">
                {filtered.map((c) => {
                  const statusTone =
                    c.tier === 'HIGH'
                      ? 'text-risk-high'
                      : c.tier === 'MEDIUM'
                        ? 'text-risk-medium'
                        : 'text-risk-low';
                  const isChecked = selectedIds.includes(c.id);
                  return (
                    <tr key={c.id} className="hover:bg-sand-elevated/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <input
                          type="checkbox"
                          aria-label={`Compare ${c.lender}`}
                          checked={isChecked}
                          onChange={() => toggleCompare(c.id)}
                          className="rounded text-caramel accent-[#9A3412] w-4 h-4"
                        />
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-espresso">{c.lender}</td>
                      <td className="py-3.5 px-4 font-mono text-xs text-caramel">{c.jur}</td>
                      <td className="py-3.5 px-4 font-mono font-bold tabular-nums">{c.apr}%</td>
                      <td className="py-3.5 px-4 tabular-nums">{c.tenor}</td>
                      <td className={`py-3.5 px-4 text-xs font-mono font-semibold tabular-nums ${statusTone}`}>
                        {c.score}/100 · {c.tier}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => setDrawerRecord(c)}
                          className="text-xs font-semibold text-caramel hover:underline"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Side-by-Side Compare Strip */}
      <section className="bg-sand-elevated border border-sand-border rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-sm text-espresso">
            Side-by-Side Contract Comparison
          </h3>
          <span className="text-xs font-mono text-caramel font-semibold tabular-nums">
            {comparedRecords.length} of 3 selected
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {comparedRecords.length === 0 ? (
            <p className="text-xs text-espresso-muted md:col-span-3">
              Check any contract above to compare side by side.
            </p>
          ) : (
            comparedRecords.map((c) => (
              <div
                key={c.id}
                className="panel-enter p-4 rounded-xl bg-sand-card border border-sand-border space-y-1.5 text-xs"
              >
                <div className="flex justify-between font-bold text-espresso gap-2">
                  <span className="truncate">{c.lender}</span>
                  <span className="text-caramel font-mono tabular-nums shrink-0">
                    {c.score}/100
                  </span>
                </div>
                <p className="font-mono text-[11px] text-espresso-muted tabular-nums">
                  {c.jur} · {c.apr}% APR · {c.tenor}
                </p>
                <p className="text-espresso-medium leading-relaxed">{c.flags}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Slide-Over Detail Drawer */}
      {drawerRecord && (
        <>
          <div
            onClick={() => setDrawerRecord(null)}
            className="backdrop-enter fixed inset-0 z-50 bg-espresso-dark/45 backdrop-blur-[1px]"
          />
          <aside className="drawer-enter fixed top-0 right-0 z-50 h-full w-full max-w-md bg-sand-card border-l border-sand-border shadow-xl flex flex-col justify-between p-6">
            <div className="space-y-5 overflow-y-auto">
              <div className="flex items-center justify-between border-b border-sand-border pb-4">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-caramel font-semibold">
                    Clause Summary
                  </span>
                  <h3 className="font-display font-extrabold text-lg text-espresso mt-0.5">
                    {drawerRecord.lender}
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="Close drawer"
                  onClick={() => setDrawerRecord(null)}
                  className="p-1.5 rounded-lg bg-sand-elevated hover:bg-sand-border text-espresso"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl bg-sand-elevated border border-sand-border">
                  <p className="text-[10px] font-mono uppercase text-espresso-muted">APR</p>
                  <p className="font-display font-bold text-base text-caramel mt-0.5 tabular-nums">
                    {drawerRecord.apr}%
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-sand-elevated border border-sand-border">
                  <p className="text-[10px] font-mono uppercase text-espresso-muted">Tenor</p>
                  <p className="font-display font-bold text-base text-espresso mt-0.5 tabular-nums">
                    {drawerRecord.tenor}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-sand-elevated border border-sand-border">
                  <p className="text-[10px] font-mono uppercase text-espresso-muted">Score</p>
                  <p className="font-display font-bold text-base text-risk-high mt-0.5 tabular-nums">
                    {drawerRecord.score}/100
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-mono uppercase text-espresso-muted">
                  Detected Statutory Flags
                </p>
                <p className="p-4 rounded-xl bg-[#FFFDF9] border border-sand-border text-xs leading-relaxed text-espresso-dark">
                  {drawerRecord.flags}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-sand-border flex gap-3">
              <button
                type="button"
                onClick={() => {
                  const rec = drawerRecord;
                  setDrawerRecord(null);
                  onInspectInAnalyzer(rec);
                }}
                className="flex-1 text-center py-2.5 rounded-lg bg-caramel hover:bg-caramel-hover text-[#FFFBF7] text-xs font-semibold transition-colors"
              >
                Open in Analyzer
              </button>
              <button
                type="button"
                onClick={() => setDrawerRecord(null)}
                className="px-4 py-2.5 rounded-lg border border-sand-border bg-sand-elevated text-xs font-semibold text-espresso"
              >
                Close
              </button>
            </div>
          </aside>
        </>
      )}
    </div>
  );
};
