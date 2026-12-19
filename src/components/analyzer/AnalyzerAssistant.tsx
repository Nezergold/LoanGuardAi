import React, { useEffect, useRef, useState } from 'react';
import type { ContractAuditRecord, Dialect } from '../../types/loanguard';
import { askRightsAssistant } from '../../lib/api/endpoints';
import { localContractReply } from '../../lib/localGuidance';

type AuditSnapshot = Omit<ContractAuditRecord, 'id' | 'createdAt'>;

interface AnalyzerAssistantProps {
  audit: AuditSnapshot;
  dialect: Dialect;
  lender: string;
  jurisdiction: string;
}

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
}

const QUICK_QUESTIONS = [
  'Explain my risk score',
  'What is the biggest risk in this contract?',
  'How do I ask the lender to change these terms?',
  'What should I do before I sign?',
];

function buildContractContext(
  audit: AuditSnapshot,
  lender: string,
  jurisdiction: string
): string {
  const permissions = [
    audit.permissions.contacts ? 'contacts' : null,
    audit.permissions.sms ? 'SMS' : null,
    audit.permissions.photos ? 'photos' : null,
  ].filter(Boolean);

  const phrases = audit.flaggedClauses
    .slice(0, 8)
    .map((c) => `"${c.phrase}"`)
    .join(', ');

  const reasons = audit.reasons
    .slice(0, 3)
    .map((r) => `${r.title}: ${r.detail}`)
    .join(' | ');

  return [
    `Lender: ${lender || audit.lender || 'Unnamed lender'}`,
    `Jurisdiction: ${jurisdiction || audit.jur}`,
    `Risk score: ${audit.score}/100 (${audit.tier} tier)`,
    `Estimated APR: ${audit.apr}% over ${audit.tenor}`,
    `Permissions requested: ${permissions.length ? permissions.join(', ') : 'none'}`,
    `Factor scores: cost & fees ${audit.factors.costAndFees}, data & permissions ${audit.factors.dataAndPermissions}, harassment risk ${audit.factors.harassmentRisk}, tenor & cooling-off ${audit.factors.tenorAndCoolingOff}`,
    phrases ? `Flagged clauses: ${phrases}` : 'Flagged clauses: none',
    reasons ? `Reviewer notes: ${reasons}` : '',
    `Verdict: ${audit.verdictEnglish}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export const AnalyzerAssistant: React.FC<AnalyzerAssistantProps> = ({
  audit,
  dialect,
  lender,
  jurisdiction,
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'init-1',
      role: 'assistant',
      text: `I have read the current review for ${
        lender || audit.lender || 'this lender'
      }. Ask me about the score, fees, flagged clauses, permissions, or what to do before you sign.`,
    },
  ]);
  const logRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const sendMessage = async (textOverride?: string) => {
    const q = (textOverride ?? input).trim();
    if (!q || loading) return;

    setInput('');
    setNotice(null);

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: q };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setLoading(true);

    const summary = {
      lender: lender || audit.lender,
      jurisdiction,
      score: audit.score,
      tier: audit.tier,
      apr: audit.apr,
      tenor: audit.tenor,
      topReason: audit.reasons[0]?.title,
      flaggedPhrases: audit.flaggedClauses.map((c) => c.phrase),
      permissions: audit.permissions,
    };

    try {
      const data = await askRightsAssistant({
        message: q,
        dialect,
        jurisdiction,
        history: updated.slice(-6),
        context: buildContractContext(audit, lender, jurisdiction),
      });

      const reply = (data.reply || '').trim();
      if (!reply) throw new Error('Empty reply');

      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: reply },
      ]);
    } catch {
      // The AI service is not available: answer from the current review.
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: localContractReply(q, dialect, summary),
        },
      ]);
      setNotice(
        'Built-in answer used. The AI answer service is not connected right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      id="analyzer-ai-assistant"
      className="bg-sand-card border border-sand-border rounded-2xl overflow-hidden"
    >
      <div className="px-6 py-4 bg-sand-elevated border-b border-sand-border flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-espresso-dark text-bronze flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[19px]">smart_toy</span>
          </div>
          <div>
            <p className="text-[11px] font-mono uppercase text-caramel font-semibold">
              Clause &amp; Fee Review · AI Assistant
            </p>
            <h2 className="font-display font-bold text-base text-espresso">
              Ask about this contract
            </h2>
          </div>
        </div>
        <span className="text-[11px] font-mono text-espresso-muted tabular-nums">
          Reviewing: {lender || audit.lender || 'Unnamed lender'} · {audit.score}/100 ·{' '}
          {audit.tier}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-8 flex flex-col border-b lg:border-b-0 lg:border-r border-sand-border">
          <div
            ref={logRef}
            className="p-5 space-y-4 overflow-y-auto bg-sand-canvas/50 h-[320px]"
          >
            {messages.map((m) =>
              m.role === 'user' ? (
                <div key={m.id} className="msg-enter flex justify-end">
                  <div className="max-w-md p-3 rounded-xl bg-caramel text-[#FFFBF7] text-sm">
                    {m.text}
                  </div>
                </div>
              ) : (
                <div key={m.id} className="msg-enter flex items-start gap-3 max-w-2xl">
                  <div className="w-8 h-8 rounded-lg bg-espresso-dark text-bronze font-display font-bold text-xs flex items-center justify-center shrink-0">
                    LG
                  </div>
                  <div className="p-3.5 rounded-xl bg-sand-card border border-sand-border text-sm text-espresso-dark leading-relaxed">
                    {m.text}
                  </div>
                </div>
              )
            )}

            {loading && (
              <div className="msg-enter flex items-start gap-3">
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
          </div>

          <div className="p-4 bg-sand-elevated border-t border-sand-border space-y-3">
            <div className="flex flex-wrap gap-2">
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={loading}
                  onClick={() => sendMessage(q)}
                  className="btn-tactile px-3 py-1.5 rounded-lg bg-sand-card border border-sand-border text-xs font-medium text-espresso hover:text-caramel hover:border-caramel/50 disabled:opacity-60"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage();
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  dialect === 'pg'
                    ? 'Ask about this contract...'
                    : 'Ask about this contract, fee or clause...'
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
        </div>

        <div className="lg:col-span-4 p-5 space-y-3 bg-sand-card">
          <p className="text-[11px] font-mono uppercase text-espresso-muted">
            What the assistant sees
          </p>
          <ul className="space-y-2 text-xs text-espresso-medium">
            <li className="flex justify-between gap-2">
              <span>Risk score</span>
              <span className="font-mono font-bold text-espresso tabular-nums">
                {audit.score}/100 · {audit.tier}
              </span>
            </li>
            <li className="flex justify-between gap-2">
              <span>Estimated APR</span>
              <span className="font-mono font-bold text-espresso tabular-nums">
                {audit.apr}% · {audit.tenor}
              </span>
            </li>
            <li className="flex justify-between gap-2">
              <span>Flagged clauses</span>
              <span className="font-mono font-bold text-espresso tabular-nums">
                {audit.flaggedClauses.length}
              </span>
            </li>
            <li className="flex justify-between gap-2">
              <span>Permissions</span>
              <span className="font-mono font-bold text-espresso tabular-nums">
                {[
                  audit.permissions.contacts ? 'Contacts' : null,
                  audit.permissions.sms ? 'SMS' : null,
                  audit.permissions.photos ? 'Photos' : null,
                ]
                  .filter(Boolean)
                  .join(', ') || 'None'}
              </span>
            </li>
          </ul>
          {audit.reasons[0] && (
            <div className="p-3 rounded-xl bg-sand-elevated border border-sand-border text-xs text-espresso-dark leading-relaxed">
              <strong className="text-caramel">{audit.reasons[0].title}:</strong>{' '}
              {audit.reasons[0].detail}
            </div>
          )}
          <p className="text-[10px] text-espresso-muted leading-relaxed">
            The assistant uses the current review only. It does not give formal legal
            advice. Never share your BVN, NIN, PIN or bank password.
          </p>
        </div>
      </div>
    </section>
  );
};
