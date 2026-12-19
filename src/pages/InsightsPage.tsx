import React, { useState } from 'react';

export const InsightsPage: React.FC = () => {
  const [period, setPeriod] = useState<'30d' | '90d'>('30d');

  const metrics =
    period === '30d'
      ? {
          contactsPct: '52%',
          tenorBenchmark: '45 Days',
          bars: [
            { label: 'Hidden Upfront Deductions', pct: 64, color: 'bg-caramel', textCls: 'text-caramel' },
            { label: 'Phonebook & SMS Access', pct: 52, color: 'bg-risk-high', textCls: 'text-risk-high' },
            { label: 'Short 7-Day Tenor Traps', pct: 41, color: 'bg-risk-medium', textCls: 'text-risk-medium' },
            { label: 'No Cooling-Off Window', pct: 33, color: 'bg-espresso', textCls: 'text-espresso' },
          ],
        }
      : {
          contactsPct: '58%',
          tenorBenchmark: '30 Days',
          bars: [
            { label: 'Hidden Upfront Deductions', pct: 69, color: 'bg-caramel', textCls: 'text-caramel' },
            { label: 'Phonebook & SMS Access', pct: 58, color: 'bg-risk-high', textCls: 'text-risk-high' },
            { label: 'Short 7-Day Tenor Traps', pct: 46, color: 'bg-risk-medium', textCls: 'text-risk-medium' },
            { label: 'No Cooling-Off Window', pct: 37, color: 'bg-espresso', textCls: 'text-espresso' },
          ],
        };

  return (
    <div className="space-y-8">
      {/* Insights Header */}
      <section className="bg-espresso-dark text-[#FBF4EB] rounded-2xl p-7 sm:p-10 border border-espresso flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono uppercase tracking-wider text-bronze font-semibold">
            Anonymised Market Signals
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-[#FFFBF7]">
            Market Risk Insights &amp; Clause Trends
          </h1>
          <p className="text-sm text-[#DFCCB8]">
            Aggregated, privacy-safe indicators across digital credit markets in Nigeria, Zambia, and Zimbabwe.
          </p>
        </div>

        <div className="flex gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPeriod('30d')}
            className={`btn-tactile px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap ${
              period === '30d'
                ? 'bg-bronze text-espresso-dark'
                : 'bg-[#FFFBF7]/10 text-[#E6D5C3] hover:bg-[#FFFBF7]/18'
            }`}
          >
            Last 30 Days
          </button>
          <button
            type="button"
            onClick={() => setPeriod('90d')}
            className={`btn-tactile px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap ${
              period === '90d'
                ? 'bg-bronze text-espresso-dark'
                : 'bg-[#FFFBF7]/10 text-[#E6D5C3] hover:bg-[#FFFBF7]/18'
            }`}
          >
            Last 90 Days
          </button>
        </div>
      </section>

      {/* 3 KPI Row */}
      <div key={period} className="panel-enter grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-sand-card border border-sand-border rounded-xl p-6">
          <p className="text-xs font-mono uppercase text-espresso-muted">Most Flagged Clause</p>
          <p className="font-display font-extrabold text-2xl text-caramel mt-1">
            Upfront Fee Deduction
          </p>
          <p className="text-xs text-espresso-medium mt-1">
            Appears in {metrics.bars[0].pct}% of high-risk checks
          </p>
        </div>

        <div className="bg-sand-card border border-sand-border rounded-xl p-6">
          <p className="text-xs font-mono uppercase text-espresso-muted">Contact-List Requests</p>
          <p className="font-display font-extrabold text-2xl text-risk-high mt-1 tabular-nums">
            {metrics.contactsPct}
          </p>
          <p className="text-xs text-espresso-medium mt-1">
            Down 6% after FCCPC enforcement
          </p>
        </div>

        <div className="bg-sand-card border border-sand-border rounded-xl p-6">
          <p className="text-xs font-mono uppercase text-espresso-muted">Median Safe Tenor</p>
          <p className="font-display font-extrabold text-2xl text-risk-low mt-1 tabular-nums">
            {metrics.tenorBenchmark}
          </p>
          <p className="text-xs text-espresso-medium mt-1">Compliant tier benchmark</p>
        </div>
      </div>

      {/* Top Flagged Categories + Market Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-7 bg-sand-card border border-sand-border rounded-2xl p-6 sm:p-7 space-y-5">
          <h2 className="font-display font-bold text-lg text-espresso">
            Top Flagged Risk Categories
          </h2>
          <div className="space-y-4 text-xs">
            {metrics.bars.map((bar) => (
              <div key={bar.label}>
                <div className="flex justify-between mb-1">
                  <span className="font-semibold">{bar.label}</span>
                  <span className={`font-mono font-bold tabular-nums ${bar.textCls}`}>
                    {bar.pct}%
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-sand-elevated overflow-hidden">
                  <div
                    className={`bar-grow h-full ${bar.color} rounded-full`}
                    style={{ width: `${bar.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 bg-sand-elevated border border-sand-border rounded-2xl p-6 sm:p-7 space-y-4">
          <h2 className="font-display font-bold text-lg text-espresso">
            Regional Share (Anonymised)
          </h2>
          <div className="space-y-3 text-xs">
            <div className="p-4 rounded-xl bg-sand-card border border-sand-border flex items-center justify-between">
              <span className="font-bold text-espresso">Nigeria · FCCPC</span>
              <span className="font-mono font-bold text-caramel tabular-nums">58%</span>
            </div>
            <div className="p-4 rounded-xl bg-sand-card border border-sand-border flex items-center justify-between">
              <span className="font-bold text-espresso">Zambia · BOZ</span>
              <span className="font-mono font-bold text-caramel tabular-nums">24%</span>
            </div>
            <div className="p-4 rounded-xl bg-sand-card border border-sand-border flex items-center justify-between">
              <span className="font-bold text-espresso">Zimbabwe · RBZ</span>
              <span className="font-mono font-bold text-caramel tabular-nums">18%</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
