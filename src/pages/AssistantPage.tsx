import React, { useRef, useState } from 'react';
import type { Dialect, PageId } from '../types/loanguard';
import { REGULATOR_DATA } from '../data/seedData';
import { askRightsAssistant } from '../lib/api/endpoints';
import { localGuidanceReply } from '../lib/localGuidance';

interface AssistantPageProps {
  defaultDialect: Dialect;
  onNavigate: (page: PageId) => void;
}

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
}

export const AssistantPage: React.FC<AssistantPageProps> = ({
  defaultDialect,
  onNavigate,
}) => {
  const [lang, setLang] = useState<Dialect>(defaultDialect);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      role: 'assistant',
      text: 'Hello! Ask me about hidden upfront fees, contact-list permissions, or how to file a factual complaint with FCCPC, BOZ, or RBZ.',
    },
  ]);

  const [regTab, setRegTab] = useState<'ng' | 'zm' | 'zw'>('ng');
  const [piiInput, setPiiInput] = useState('Call +234 803 555 0192 or adaeze@mail.com');
  const logRef = useRef<HTMLDivElement | null>(null);

  const maskedPreview = piiInput
    .replace(/(\+?\d[\d\s\-]{7,}\d)/g, '[PHONE REDACTED]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[EMAIL REDACTED]');

  const sendMessage = async (textOverride?: string) => {
    const q = (textOverride ?? input).trim();
    if (!q || loading) return;

    setInput('');
    setErrorMsg(null);
    setNotice(null);

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: q };
    const updatedHistory = [...messages, userMsg];
    setMessages(updatedHistory);
    setLoading(true);

    setTimeout(() => {
      if (logRef.current) {
        logRef.current.scrollTop = logRef.current.scrollHeight;
      }
    }, 30);

    try {
      const data = await askRightsAssistant({
        message: q,
        dialect: lang,
        jurisdiction: REGULATOR_DATA[regTab].title,
        history: updatedHistory,
      });

      const replyMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply || 'Please rephrase your question about borrower rights or loan terms.',
      };
      setMessages((prev) => [...prev, replyMsg]);
    } catch {
      // The AI service is not available: answer from the built-in guide.
      const replyMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: localGuidanceReply(q, lang),
      };
      setMessages((prev) => [...prev, replyMsg]);
      setNotice(
        'Built-in borrower guide answer used. The AI answer service is not connected right now.'
      );
    } finally {
      setLoading(false);
      setTimeout(() => {
        if (logRef.current) {
          logRef.current.scrollTop = logRef.current.scrollHeight;
        }
      }, 40);
    }
  };

  const activeReg = REGULATOR_DATA[regTab];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Left: Dual-Dialect Regulatory Desk */}
      <section className="lg:col-span-7 bg-sand-card border border-sand-border rounded-2xl overflow-hidden flex flex-col min-h-[580px]">
        <div className="px-6 py-4 bg-sand-elevated border-b border-sand-border flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-mono uppercase text-caramel font-semibold">
              Consumer Credit Desk
            </p>
            <h1 className="font-display font-bold text-lg text-espresso">
              Regulatory Rights Assistant
            </h1>
          </div>

          <div className="flex gap-1 bg-sand-card border border-sand-border p-1 rounded-lg text-xs font-semibold shrink-0">
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2.5 py-1 rounded transition-colors ${
                lang === 'en' ? 'bg-caramel text-[#FFFBF7]' : 'text-espresso-medium'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLang('pg')}
              className={`px-2.5 py-1 rounded transition-colors ${
                lang === 'pg' ? 'bg-caramel text-[#FFFBF7]' : 'text-espresso-medium'
              }`}
            >
              Pidgin
            </button>
          </div>
        </div>

        <div ref={logRef} className="flex-1 p-6 space-y-4 overflow-y-auto bg-sand-canvas/50">
          {messages.map((m) =>
            m.role === 'user' ? (
              <div key={m.id} className="msg-enter flex justify-end">
                <div className="max-w-md p-3.5 rounded-xl bg-caramel text-[#FFFBF7] text-sm">
                  {m.text}
                </div>
              </div>
            ) : (
              <div key={m.id} className="msg-enter flex items-start gap-3 max-w-xl">
                <div className="w-8 h-8 rounded-lg bg-espresso-dark text-bronze font-display font-bold text-xs flex items-center justify-center shrink-0">
                  LG
                </div>
                <div className="p-4 rounded-xl bg-sand-card border border-sand-border text-sm text-espresso-dark leading-relaxed">
                  {m.text}
                </div>
              </div>
            )
          )}

          {messages.length <= 1 && !loading && (
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
              {[
                {
                  q: 'What can a lender legally ask me for?',
                  a: 'Documents and permissions a lender may request, and what the rules forbid.',
                },
                {
                  q: 'Is a 7-day loan with a 20% fee expensive?',
                  a: 'Compare the flat fee with the true yearly rate before you accept.',
                },
                {
                  q: 'How do I file a complaint with FCCPC?',
                  a: 'The steps, the details to keep, and the address to send them to.',
                },
                {
                  q: 'My lender is calling my contacts. What now?',
                  a: 'What the NDPA and conduct rules say, and the reply to send.',
                },
              ].map((card) => (
                <button
                  key={card.q}
                  type="button"
                  onClick={() => sendMessage(card.q)}
                  className="btn-tactile text-left rounded-xl border border-sand-border bg-sand-card p-4 hover:border-caramel/60 hover:shadow-[0_16px_30px_-24px_rgba(92,42,20,0.9)] transition-all"
                >
                  <span className="material-symbols-outlined text-[17px] text-caramel">
                    help
                  </span>
                  <p className="mt-1 text-xs font-semibold text-espresso leading-snug">
                    {card.q}
                  </p>
                  <p className="mt-1 text-[11px] text-espresso-muted leading-relaxed">
                    {card.a}
                  </p>
                </button>
              ))}
            </div>
          )}

          {loading && (
            <div className="msg-enter flex items-start gap-3 max-w-xl">
              <div className="w-8 h-8 rounded-lg bg-espresso-dark text-bronze font-display font-bold text-xs flex items-center justify-center shrink-0">
                LG
              </div>
              <div className="px-4 py-3 rounded-xl bg-sand-card border border-sand-border flex items-center gap-1.5">
                <span className="typing-dot w-2 h-2 rounded-full bg-caramel" />
                <span className="typing-dot w-2 h-2 rounded-full bg-caramel" />
                <span className="typing-dot w-2 h-2 rounded-full bg-caramel" />
              </div>
            </div>
          )}

          {notice && (
            <div className="p-3 rounded-lg bg-risk-medium-bg border border-[#EED4A1] text-xs text-risk-medium">
              {notice}
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-lg bg-risk-high-bg border border-[#EAC5BF] text-xs text-risk-high">
              {errorMsg}
            </div>
          )}
        </div>

        <div className="p-4 bg-sand-elevated border-t border-sand-border space-y-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => sendMessage('Can a loan app call my contacts?')}
              className="btn-tactile px-3 py-1.5 rounded-lg bg-sand-card border border-sand-border text-xs font-medium hover:text-caramel hover:border-caramel/50"
            >
              Can they call my contacts?
            </button>
            <button
              type="button"
              onClick={() => sendMessage('What does a 15% upfront fee mean for my APR?')}
              className="btn-tactile px-3 py-1.5 rounded-lg bg-sand-card border border-sand-border text-xs font-medium hover:text-caramel hover:border-caramel/50"
            >
              15% upfront fee?
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                lang === 'pg'
                  ? 'Ask about loan clause or your right...'
                  : 'Ask about a clause or borrower right...'
              }
              className="flex-1 rounded-lg border border-sand-border bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-espresso"
            />
            <button
              type="submit"
              disabled={loading}
              className="btn-tactile px-5 py-2.5 rounded-lg bg-caramel hover:bg-caramel-hover disabled:opacity-60 text-[#FFFBF7] text-xs font-semibold"
            >
              Send
            </button>
          </form>
        </div>
      </section>

      {/* Right: Know Your Rights & Auto-Redacted Complaint Preview */}
      <section className="lg:col-span-5 space-y-6">
        <div className="bg-sand-card border border-sand-border rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-caramel font-semibold">
                Official Regulators
              </p>
              <h2 className="font-display font-extrabold text-xl text-espresso">
                Know Your Rights
              </h2>
            </div>

            <div className="flex gap-1 bg-sand-elevated p-1 rounded-lg border border-sand-border text-xs font-semibold">
              {(['ng', 'zm', 'zw'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setRegTab(k)}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    regTab === k ? 'bg-caramel text-[#FFFBF7]' : 'text-espresso-medium'
                  }`}
                >
                  {REGULATOR_DATA[k].label}
                </button>
              ))}
            </div>
          </div>

          <div
            key={regTab}
            className="panel-enter p-4 rounded-xl bg-sand-elevated border border-sand-border text-xs text-espresso-medium space-y-2"
          >
            <p className="font-display font-bold text-espresso text-sm">{activeReg.title}</p>
            <p className="leading-relaxed">{activeReg.body}</p>
            <p className="font-mono text-[11px] text-caramel">{activeReg.portal}</p>
          </div>
        </div>

        <div className="bg-espresso-dark text-[#FBF4EB] rounded-2xl p-6 space-y-3 border border-espresso">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[#FFFBF7]">
              Auto-Redacted Complaint Preview
            </h3>
            <span className="text-[11px] font-mono text-[#7FC49A]">PII Masked</span>
          </div>

          <input
            type="text"
            value={piiInput}
            onChange={(e) => setPiiInput(e.target.value)}
            className="w-full rounded-lg border border-[#E6D5C3]/20 bg-[#1B0F0A]/50 px-3 py-2 text-xs font-mono text-[#FFFBF7] placeholder:text-[#DFCCB8]/50"
            placeholder="Test phone or email redaction..."
          />

          <div className="text-xs font-mono text-[#E6D5C3] bg-[#1B0F0A]/40 p-3 rounded-lg border border-[#E6D5C3]/15 leading-relaxed space-y-1">
            <p>Subject: Consumer Credit Terms Review — QuickCash Micro-Credit</p>
            <p>Excerpt: “{maskedPreview}”</p>
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => onNavigate('complaint')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-bronze hover:underline"
            >
              <span>Open Complaint Builder</span>
              <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('analyzer')}
              className="text-xs font-semibold text-[#DFCCB8] hover:text-[#FFFBF7]"
            >
              Open Analyzer
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
