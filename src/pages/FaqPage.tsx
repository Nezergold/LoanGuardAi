import React, { useState } from 'react';
import { FAQ_ITEMS } from '../data/seedData';

export const FaqPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [topic, setTopic] = useState('Missed hidden fee clause');
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const filteredFaqs = FAQ_ITEMS.filter(
    (item) =>
      item.q.toLowerCase().includes(query.toLowerCase()) ||
      item.a.toLowerCase().includes(query.toLowerCase())
  );

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    setSubmitted(true);
    setNote('');
    setTimeout(() => setSubmitted(false), 2600);
  };

  return (
    <div className="space-y-8">
      {/* Help Banner */}
      <section className="rounded-2xl bg-espresso-dark text-[#FBF4EB] p-8 sm:p-10 border border-espresso">
        <div className="max-w-2xl space-y-4">
          <p className="text-xs font-mono uppercase tracking-wider text-bronze font-semibold">
            Borrower Help Centre
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#FFFBF7]">
            Clear Answers Before You Borrow
          </h1>
          <p className="text-sm text-[#DFCCB8] leading-relaxed">
            Search plain-language guides on upfront fees, phone permission risks, and how to file a factual regulator report.
          </p>
          <div className="relative pt-1">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#DFCCB8]/70 text-[18px]">
              search
            </span>
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpenIdx(0);
              }}
              placeholder="Search FAQ (e.g. BVN, Pidgin, upfront fee, FCCPC)..."
              className="w-full pl-10 pr-4 py-3 rounded-lg bg-[#1B0F0A]/45 border border-[#E6D5C3]/20 text-sm text-[#FFFBF7] placeholder:text-[#DFCCB8]/55 focus:border-bronze focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Two-Column FAQ + Clause Feedback */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-7 space-y-3">
          {filteredFaqs.length === 0 ? (
            <p className="text-xs text-espresso-muted p-5 bg-sand-card border border-sand-border rounded-xl">
              No matching FAQ entries.
            </p>
          ) : (
            filteredFaqs.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div
                  key={item.q}
                  className="bg-sand-card border border-sand-border rounded-xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between text-left gap-3"
                  >
                    <span className="font-display font-bold text-sm text-espresso">{item.q}</span>
                    <span
                      className={`material-symbols-outlined text-caramel text-[20px] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    >
                      expand_more
                    </span>
                  </button>
                  {isOpen && (
                    <div className="panel-enter px-5 pb-4 text-xs text-espresso-medium leading-relaxed border-t border-sand-border/60 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </section>

        <section className="lg:col-span-5 bg-sand-card border border-sand-border rounded-2xl p-6 sm:p-7 space-y-5">
          <div className="flex items-center gap-3 border-b border-sand-border pb-4">
            <div className="w-10 h-10 rounded-lg bg-caramel text-[#FFFBF7] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">bug_report</span>
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-espresso">
                Report a Missed Clause
              </h2>
              <p className="text-xs text-espresso-muted">
                Help improve our English &amp; Pidgin rules
              </p>
            </div>
          </div>

          <form onSubmit={handleReportSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-espresso-medium mb-1">
                Topic
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-lg border border-sand-border bg-[#FFFDF9] px-3 py-2 text-xs text-espresso"
              >
                <option>Missed hidden fee clause</option>
                <option>False positive highlight</option>
                <option>Pidgin translation feedback</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-espresso-medium mb-1">
                Clause or Note (no personal info)
              </label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Paste the generic contract wording..."
                className="w-full rounded-lg border border-sand-border bg-[#FFFDF9] p-3 text-xs text-espresso"
                required
              />
            </div>

            <button
              type="submit"
              className="btn-tactile w-full py-2.5 rounded-lg bg-caramel hover:bg-caramel-hover text-[#FFFBF7] text-xs font-semibold"
            >
              {submitted ? 'Feedback Logged — Thank You!' : 'Submit Anonymous Feedback'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
