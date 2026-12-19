import React, { useEffect, useState } from 'react';
import type { JurisdictionCode } from '../types/loanguard';
import { polishComplaintSummary, sendComplaintEmail } from '../lib/api/endpoints';
import { polishComplaintLocally } from '../lib/localGuidance';

interface ComplaintWizardPageProps {
  initialDraft?: {
    lender: string;
    jur: JurisdictionCode;
    notes: string;
  } | null;
  /** Email of the signed-in account. Used as reply-to and for copies. */
  accountEmail?: string;
}

const REGULATORS = [
  {
    id: 'ng',
    jur: 'NG FCCPC' as JurisdictionCode,
    code: 'FCCPC',
    country: 'Nigeria',
    name: 'FCCPC (Nigeria)',
    email: 'complaints@fccpc.gov.ng',
  },
  {
    id: 'zm',
    jur: 'ZM BOZ' as JurisdictionCode,
    code: 'BOZ',
    country: 'Zambia',
    name: 'BOZ (Zambia)',
    email: 'complaints@boz.zm',
  },
  {
    id: 'zw',
    jur: 'ZW RBZ' as JurisdictionCode,
    code: 'RBZ',
    country: 'Zimbabwe',
    name: 'RBZ (Zimbabwe)',
    email: 'complaints@rbz.co.zw',
  },
];

export const ComplaintWizardPage: React.FC<ComplaintWizardPageProps> = ({
  initialDraft,
  accountEmail,
}) => {
  const [selectedRegId, setSelectedRegId] = useState<'ng' | 'zm' | 'zw'>('ng');
  const [lender, setLender] = useState(initialDraft?.lender || 'QuickCash Micro-Credit Ltd');
  const [notes, setNotes] = useState(
    initialDraft?.notes ||
      'Lender deducted 15% upfront on a 7-day loan and requested phone contact-list access. Support called +234 803 555 0192 and emailed adaeze@mail.com with third-party threats.'
  );
  const [evTerms, setEvTerms] = useState(true);
  const [evPerms, setEvPerms] = useState(true);
  const [evReceipt, setEvReceipt] = useState(false);
  const [evSms, setEvSms] = useState(true);
  const [copied, setCopied] = useState(false);
  const [polishing, setPolishing] = useState(false);
  const [polishError, setPolishError] = useState<string | null>(null);
  const [polishInfo, setPolishInfo] = useState<string | null>(null);
  const [replyEmail, setReplyEmail] = useState(accountEmail || '');
  const [emailBusy, setEmailBusy] = useState<'regulator' | 'self' | null>(null);
  const [emailInfo, setEmailInfo] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  useEffect(() => {
    if (accountEmail) setReplyEmail(accountEmail);
  }, [accountEmail]);

  useEffect(() => {
    if (initialDraft) {
      setLender(initialDraft.lender);
      setNotes(initialDraft.notes);
      if (initialDraft.jur === 'ZM BOZ') setSelectedRegId('zm');
      else if (initialDraft.jur === 'ZW RBZ') setSelectedRegId('zw');
      else setSelectedRegId('ng');
    }
  }, [initialDraft]);

  const activeReg = REGULATORS.find((r) => r.id === selectedRegId) || REGULATORS[0];

  let maskedCount = 0;
  const redactedNotes = notes
    .replace(/(\+?\d[\d\s\-]{7,}\d)/g, () => {
      maskedCount++;
      return '[PHONE REDACTED]';
    })
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, () => {
      maskedCount++;
      return '[EMAIL REDACTED]';
    });

  const evidenceList = [
    evTerms && 'Marked contract excerpt',
    evPerms && 'App permission screenshot',
    evReceipt && 'Disbursement receipt',
    evSms && 'Message log',
  ].filter(Boolean) as string[];

  const plainDraftText = `TO: ${activeReg.name} Consumer Protection Desk
SUBJECT: Factual Terms & Permission Review — ${lender || 'Named Digital Lender'}

SUMMARY OF OBSERVED INDICATORS:
${redactedNotes}

ATTACHED EVIDENCE:
${evidenceList.length ? evidenceList.map((e) => `• ${e}`).join('\n') : '• None selected'}

Submitted via LoanGuard (Personal identifiers redacted).`;

  const addFact = (sentence: string) => {
    if (!notes.includes(sentence)) {
      setNotes((prev) => `${prev.trim()} ${sentence}`.trim());
    }
  };

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(plainDraftText).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleRefineSummary = async () => {
    if (polishing) return;
    setPolishing(true);
    setPolishError(null);
    setPolishInfo(null);
    try {
      const data = await polishComplaintSummary({
        regulator: activeReg.name,
        lender,
        notes,
        evidence: evidenceList,
      });
      if (data.polishedSummary) {
        setNotes(data.polishedSummary);
      }
    } catch {
      // The AI service is not available: use the built-in factual formatter.
      const local = polishComplaintLocally(notes);
      if (local) {
        setNotes(local);
        setPolishInfo(
          'Built-in formatter used. The AI wording service is not connected right now.'
        );
      } else {
        setPolishError('Add a few facts before you format the summary.');
      }
    } finally {
      setPolishing(false);
    }
  };

  const handleSendEmail = async (sendTo: 'regulator' | 'self') => {
    if (emailBusy) return;
    setEmailInfo(null);
    setEmailError(null);

    const ownEmail = replyEmail.trim();
    if (sendTo === 'self' && !/^\S+@\S+\.\S+$/.test(ownEmail)) {
      setEmailError('Add your email address to send yourself a copy.');
      return;
    }

    setEmailBusy(sendTo);
    try {
      const data = await sendComplaintEmail({
        regulator: selectedRegId,
        lender,
        draft: plainDraftText,
        sendTo,
        selfEmail: ownEmail || undefined,
      });
      setEmailInfo(
        sendTo === 'regulator'
          ? `Draft sent to ${data.to}.`
          : `Copy sent to ${data.to}.`
      );
    } catch (err: unknown) {
      setEmailError(
        err instanceof Error
          ? err.message
          : 'Could not send the email. Please try again.'
      );
    } finally {
      setEmailBusy(null);
    }
  };

  const renderHighlightedDraft = () => {
    const parts = plainDraftText.split(/(\[(?:PHONE|EMAIL) REDACTED\])/g);
    return parts.map((part, idx) =>
      part === '[PHONE REDACTED]' || part === '[EMAIL REDACTED]' ? (
        <span
          key={idx}
          className="px-1.5 py-0.5 rounded bg-risk-low/35 text-[#B8E3C6] border border-[#7FC49A]/25 font-semibold"
        >
          {part}
        </span>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      )
    );
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-sand-card border border-sand-border rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <p className="text-xs font-mono uppercase tracking-wider text-caramel font-semibold">
            Auto-Redacted Regulator Filing
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-espresso">
            Complaint Builder
          </h1>
          <p className="text-sm text-espresso-medium">
            Prepare a factual, PII-redacted complaint draft. You choose whether and when to send it.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-espresso-muted">
          <span className="text-caramel font-bold whitespace-nowrap">1. Regulator</span>
          <span>·</span>
          <span className="whitespace-nowrap">2. Evidence</span>
          <span>·</span>
          <span className="whitespace-nowrap">3. Export Draft</span>
        </div>
      </div>

      {/* Two-Column Interactive Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-6 bg-sand-card border border-sand-border rounded-2xl p-6 sm:p-7 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-espresso-medium mb-2">
              1. Select Target Regulator
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {REGULATORS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedRegId(r.id as 'ng' | 'zm' | 'zw')}
                  className={`btn-tactile p-3 rounded-lg text-left text-xs font-bold ${
                    selectedRegId === r.id
                      ? 'border-2 border-caramel bg-sand-elevated text-espresso'
                      : 'border border-sand-border bg-[#FFFDF9] text-espresso hover:border-caramel/50'
                  }`}
                >
                  {r.code}
                  <span className="block font-normal text-espresso-muted mt-0.5">{r.country}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-espresso-medium">
                2. Lender &amp; Observed Facts
              </label>
              <button
                type="button"
                disabled={polishing}
                onClick={handleRefineSummary}
                className="text-xs font-semibold text-caramel hover:underline disabled:opacity-50"
              >
                {polishing ? 'Refining wording...' : 'Format as Factual Summary'}
              </button>
            </div>

            <input
              type="text"
              value={lender}
              onChange={(e) => setLender(e.target.value)}
              className="w-full rounded-lg border border-sand-border bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-espresso"
              placeholder="Lender or app name"
            />

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => addFact('Upfront fee was deducted before payout.')}
                className="px-2.5 py-1 rounded-lg bg-sand-elevated hover:bg-caramel-soft border border-sand-border text-[11px] font-medium text-espresso"
              >
                + Upfront fee
              </button>
              <button
                type="button"
                onClick={() => addFact('App requested access to phone contacts and SMS logs.')}
                className="px-2.5 py-1 rounded-lg bg-sand-elevated hover:bg-caramel-soft border border-sand-border text-[11px] font-medium text-espresso"
              >
                + Contact access
              </button>
              <button
                type="button"
                onClick={() =>
                  addFact('Third-party recovery messages were sent to saved contacts.')
                }
                className="px-2.5 py-1 rounded-lg bg-sand-elevated hover:bg-caramel-soft border border-sand-border text-[11px] font-medium text-espresso"
              >
                + Third-party calls
              </button>
            </div>

            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-sand-border bg-[#FFFDF9] p-3 text-xs text-espresso leading-relaxed"
            />

            {polishError && <p className="text-xs text-risk-high">{polishError}</p>}
            {polishInfo && (
              <p className="text-xs text-risk-medium">{polishInfo}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-espresso-medium mb-2">
              Evidence Checklist
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <label className="flex items-center gap-2 p-2.5 rounded-lg bg-sand-elevated border border-sand-border cursor-pointer">
                <input
                  type="checkbox"
                  checked={evTerms}
                  onChange={(e) => setEvTerms(e.target.checked)}
                  className="rounded text-caramel accent-[#9A3412]"
                />
                <span>Marked contract excerpt</span>
              </label>
              <label className="flex items-center gap-2 p-2.5 rounded-lg bg-sand-elevated border border-sand-border cursor-pointer">
                <input
                  type="checkbox"
                  checked={evPerms}
                  onChange={(e) => setEvPerms(e.target.checked)}
                  className="rounded text-caramel accent-[#9A3412]"
                />
                <span>App permission screenshot</span>
              </label>
              <label className="flex items-center gap-2 p-2.5 rounded-lg bg-sand-elevated border border-sand-border cursor-pointer">
                <input
                  type="checkbox"
                  checked={evReceipt}
                  onChange={(e) => setEvReceipt(e.target.checked)}
                  className="rounded text-caramel accent-[#9A3412]"
                />
                <span>Disbursement receipt</span>
              </label>
              <label className="flex items-center gap-2 p-2.5 rounded-lg bg-sand-elevated border border-sand-border cursor-pointer">
                <input
                  type="checkbox"
                  checked={evSms}
                  onChange={(e) => setEvSms(e.target.checked)}
                  className="rounded text-caramel accent-[#9A3412]"
                />
                <span>Harassment message log</span>
              </label>
            </div>
          </div>
        </section>

        <section className="lg:col-span-6 bg-espresso-dark text-[#FBF4EB] rounded-2xl p-6 sm:p-8 border border-espresso space-y-5">
          <div className="flex items-center justify-between border-b border-[#E6D5C3]/15 pb-4">
            <div>
              <p className="text-[11px] font-mono uppercase text-bronze">
                3. Live Redacted Preview
              </p>
              <h2 className="font-display font-bold text-lg text-[#FFFBF7]">
                Ready-to-Send Regulator Draft
              </h2>
            </div>
            <span className="text-xs font-mono text-[#7FC49A] tabular-nums">
              {maskedCount} identifiers masked
            </span>
          </div>

          <div
            key={selectedRegId}
            className="panel-enter p-4 rounded-xl bg-[#1B0F0A]/45 border border-[#E6D5C3]/15 text-xs font-mono text-[#E6D5C3] leading-relaxed whitespace-pre-line"
          >
            {renderHighlightedDraft()}
          </div>

          <div>
            <label
              htmlFor="complaint-reply-email"
              className="block text-[11px] font-mono uppercase text-bronze mb-1.5"
            >
              Your email (reply-to and copy)
            </label>
            <input
              id="complaint-reply-email"
              type="email"
              value={replyEmail}
              onChange={(e) => setReplyEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-[#E6D5C3]/20 bg-[#1B0F0A]/50 px-3 py-2 text-xs text-[#FFFBF7] placeholder:text-[#DFCCB8]/50"
            />
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              disabled={emailBusy !== null}
              onClick={() => {
                void handleSendEmail('regulator');
              }}
              className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-bronze hover:bg-bronze-hover disabled:opacity-60 text-espresso-dark text-xs font-bold"
            >
              <span className="material-symbols-outlined text-[16px]">send</span>
              <span>
                {emailBusy === 'regulator' ? 'Sending…' : `Send to ${activeReg.code}`}
              </span>
            </button>
            <button
              type="button"
              disabled={emailBusy !== null}
              onClick={() => {
                void handleSendEmail('self');
              }}
              className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#FFFBF7]/10 hover:bg-[#FFFBF7]/18 disabled:opacity-60 border border-[#E6D5C3]/25 text-[#FFFBF7] text-xs font-semibold"
            >
              <span className="material-symbols-outlined text-[16px]">forward_to_inbox</span>
              <span>{emailBusy === 'self' ? 'Sending…' : 'Email Me a Copy'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#FFFBF7]/10 hover:bg-[#FFFBF7]/18 border border-[#E6D5C3]/25 text-[#FFFBF7] text-xs font-semibold"
            >
              <span className="material-symbols-outlined text-[16px]">
                {copied ? 'check' : 'content_copy'}
              </span>
              <span>{copied ? 'Copied!' : 'Copy Redacted Text'}</span>
            </button>
            <a
              href={`mailto:${activeReg.email}?subject=${encodeURIComponent(
                `Consumer Credit Review — ${lender}`
              )}&body=${encodeURIComponent(plainDraftText)}`}
              className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#FFFBF7]/10 hover:bg-[#FFFBF7]/18 border border-[#E6D5C3]/25 text-[#FFFBF7] text-xs font-semibold"
            >
              <span className="material-symbols-outlined text-[16px]">mail</span>
              <span>Open Email Draft</span>
            </a>
          </div>

          {emailInfo && (
            <p role="status" className="text-xs text-[#7FC49A]">
              {emailInfo}
            </p>
          )}
          {emailError && (
            <p role="alert" className="text-xs text-[#F0A8A0]">
              {emailError}
            </p>
          )}
        </section>
      </div>
    </div>
  );
};
