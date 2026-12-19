import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  ContractAuditRecord,
  Dialect,
  FlaggedClause,
  JurisdictionCode,
  PageId,
  StrictnessMode,
} from '../types/loanguard';
import {
  ASSETS,
  SAMPLE_CONTRACTS,
  runDeterministicAudit,
} from '../data/seedData';
import { ApiError } from '../lib/api/client';
import { analyzeContract } from '../lib/api/endpoints';
import { AnalyzerAssistant } from '../components/analyzer/AnalyzerAssistant';

const MAX_FILES = 5;
const MAX_FILE_MB = 10;
const ACCEPTED_FILES = 'image/*,.pdf,.doc,.docx,.txt,.csv,.rtf';

interface AttachedFile {
  id: string;
  name: string;
  size: number;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface AnalyzerPageProps {
  initialRecord?: ContractAuditRecord | null;
  defaultJurisdiction: JurisdictionCode;
  defaultDialect: Dialect;
  onSaveAudit: (record: ContractAuditRecord) => Promise<void> | void;
  onStartComplaint: (draft: { lender: string; jur: JurisdictionCode; notes: string }) => void;
  onNavigate: (page: PageId) => void;
}

function buildHighlightedSegments(
  text: string,
  clauses: FlaggedClause[]
): Array<{ text: string; flagged: boolean; reasonIndex: number; order: number }> {
  if (!clauses.length) {
    return [{ text, flagged: false, reasonIndex: 0, order: 0 }];
  }

  const lower = text.toLowerCase();
  const spans: Array<{ start: number; end: number; reasonIndex: number }> = [];

  for (const clause of clauses) {
    const target = clause.phrase.trim();
    if (!target) continue;
    const idx = lower.indexOf(target.toLowerCase());
    if (idx !== -1) {
      const overlaps = spans.some((s) => !(idx + target.length <= s.start || idx >= s.end));
      if (!overlaps) {
        spans.push({ start: idx, end: idx + target.length, reasonIndex: clause.reasonIndex });
      }
    }
  }

  spans.sort((a, b) => a.start - b.start);

  const segments: Array<{ text: string; flagged: boolean; reasonIndex: number; order: number }> = [];
  let cursor = 0;
  let order = 0;

  for (const sp of spans) {
    if (sp.start > cursor) {
      segments.push({
        text: text.slice(cursor, sp.start),
        flagged: false,
        reasonIndex: 0,
        order: 0,
      });
    }
    segments.push({
      text: text.slice(sp.start, sp.end),
      flagged: true,
      reasonIndex: sp.reasonIndex,
      order: order++,
    });
    cursor = sp.end;
  }

  if (cursor < text.length) {
    segments.push({
      text: text.slice(cursor),
      flagged: false,
      reasonIndex: 0,
      order: 0,
    });
  }

  return segments;
}

export const AnalyzerPage: React.FC<AnalyzerPageProps> = ({
  initialRecord,
  defaultJurisdiction,
  defaultDialect,
  onSaveAudit,
  onStartComplaint,
  onNavigate,
}) => {
  const [lender, setLender] = useState(
    initialRecord?.lender || SAMPLE_CONTRACTS.ng.lender
  );
  const [jur, setJur] = useState<JurisdictionCode>(
    initialRecord?.jur || defaultJurisdiction || 'NG FCCPC'
  );
  const [strictness, setStrictness] = useState<StrictnessMode>('balanced');
  const [termsText, setTermsText] = useState(
    initialRecord?.termsText || SAMPLE_CONTRACTS.ng.text
  );
  const [permContacts, setPermContacts] = useState(
    initialRecord ? initialRecord.permissions.contacts : true
  );
  const [permSms, setPermSms] = useState(
    initialRecord ? initialRecord.permissions.sms : true
  );
  const [permPhotos, setPermPhotos] = useState(
    initialRecord ? initialRecord.permissions.photos : false
  );

  const [dialect, setDialect] = useState<Dialect>(defaultDialect);
  const [focusedReason, setFocusedReason] = useState<number | null>(null);
  const [marksAnimated, setMarksAnimated] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [scanNotice, setScanNotice] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saving, setSaving] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [attachments, setAttachments] = useState<AttachedFile[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [auditResult, setAuditResult] = useState<Omit<ContractAuditRecord, 'id' | 'createdAt'>>(
    () =>
      initialRecord ||
      runDeterministicAudit({
        lender: SAMPLE_CONTRACTS.ng.lender,
        jur: SAMPLE_CONTRACTS.ng.jur,
        strictness: 'balanced',
        termsText: SAMPLE_CONTRACTS.ng.text,
        permissions: { contacts: true, sms: true, photos: false },
      })
  );

  useEffect(() => {
    if (initialRecord) {
      setLender(initialRecord.lender);
      setJur(initialRecord.jur);
      setTermsText(initialRecord.termsText);
      setPermContacts(initialRecord.permissions.contacts);
      setPermSms(initialRecord.permissions.sms);
      setPermPhotos(initialRecord.permissions.photos);
      setAuditResult(initialRecord);
    }
  }, [initialRecord]);

  const segments = useMemo(
    () => buildHighlightedSegments(auditResult.termsText, auditResult.flaggedClauses),
    [auditResult]
  );

  const flaggedCount = segments.filter((s) => s.flagged).length;

  const triggerHighlightAnimation = () => {
    setMarksAnimated(false);
    setTimeout(() => setMarksAnimated(true), 40);
  };

  const runLocalScan = (
    override?: Partial<{
      lender: string;
      jur: JurisdictionCode;
      strictness: StrictnessMode;
      termsText: string;
      contacts: boolean;
      sms: boolean;
      photos: boolean;
    }>
  ) => {
    setScanNotice(null);
    const next = runDeterministicAudit({
      lender: override?.lender ?? lender,
      jur: override?.jur ?? jur,
      strictness: override?.strictness ?? strictness,
      termsText: override?.termsText ?? termsText,
      permissions: {
        contacts: override?.contacts ?? permContacts,
        sms: override?.sms ?? permSms,
        photos: override?.photos ?? permPhotos,
      },
    });
    setAuditResult(next);
    triggerHighlightAnimation();
  };

  const runFullScan = async () => {
    runLocalScan();
    setScanning(true);
    setScanNotice(null);
    try {
      const data = await analyzeContract({
        lender,
        jurisdiction: jur,
        strictness,
        termsText,
        permissions: {
          contacts: permContacts,
          sms: permSms,
          photos: permPhotos,
        },
      });

      const numericScore = Number(data.score) || 50;

      const tier =
        data.tier === 'HIGH' || data.tier === 'MEDIUM' || data.tier === 'LOW'
          ? data.tier
          : numericScore >= 70
            ? 'HIGH'
            : numericScore >= 40
              ? 'MEDIUM'
              : 'LOW';

      setAuditResult({
        lender: lender || 'Unnamed Digital Lender',
        jur,
        apr: Number(data.estimatedApr) || 120,
        tenor: data.tenorLabel || '30d',
        score: Math.max(1, Math.min(99, numericScore)),
        tier,
        flags: data.statutoryFlagsSummary || 'Analyzed across 6 statutory factors.',
        termsText,
        permissions: { contacts: permContacts, sms: permSms, photos: permPhotos },
        factors: {
          costAndFees: Number(data.factors?.costAndFees) || 50,
          dataAndPermissions: Number(data.factors?.dataAndPermissions) || 40,
          harassmentRisk: Number(data.factors?.harassmentRisk) || 40,
          tenorAndCoolingOff: Number(data.factors?.tenorAndCoolingOff) || 40,
        },
        flaggedClauses: Array.isArray(data.flaggedClauses) ? data.flaggedClauses : [],
        reasons:
          Array.isArray(data.reasons) && data.reasons.length
            ? data.reasons.slice(0, 2)
            : auditResult.reasons,
        verdictEnglish: data.verdictEnglish || auditResult.verdictEnglish,
        verdictPidgin: data.verdictPidgin || auditResult.verdictPidgin,
      });
      triggerHighlightAnimation();
    } catch (err: unknown) {
      const isKeyMissing =
        err instanceof ApiError &&
        err.status === 503 &&
        /GEMINI_API_KEY/i.test(err.message);
      setScanNotice(
        isKeyMissing
          ? 'Standard on-device check used. The AI review service is not set up yet.'
          : 'Extended AI review is not available right now. The standard on-device check is shown.'
      );
    } finally {
      setScanning(false);
    }
  };

  const loadSample = (key: 'ng' | 'zm' | 'zw') => {
    const s = SAMPLE_CONTRACTS[key];
    setLender(s.lender);
    setJur(s.jur);
    setPermContacts(s.contacts);
    setPermSms(s.sms);
    setPermPhotos(s.photos);
    setTermsText(s.text);
    runLocalScan({
      lender: s.lender,
      jur: s.jur,
      termsText: s.text,
      contacts: s.contacts,
      sms: s.sms,
      photos: s.photos,
    });
  };

  const handleAttachFiles = (fileList: FileList | null) => {
    if (!fileList || !fileList.length) return;
    const incoming = Array.from(fileList);
    const tooBig = incoming.find((f) => f.size > MAX_FILE_MB * 1024 * 1024);
    if (tooBig) {
      setScanNotice(`${tooBig.name} is larger than ${MAX_FILE_MB} MB. Choose a smaller file.`);
      return;
    }
    const room = MAX_FILES - attachments.length;
    if (room <= 0) {
      setScanNotice(`You can attach up to ${MAX_FILES} files to one check.`);
      return;
    }
    const accepted = incoming.slice(0, room);
    setAttachments((prev) => [
      ...prev,
      ...accepted.map((f) => ({
        id: `${f.name}-${f.size}-${Math.random().toString(36).slice(2, 8)}`,
        name: f.name,
        size: f.size,
      })),
    ]);

    const textFile = accepted.find((f) => /\.(txt|csv|md)$/i.test(f.name));
    if (textFile) {
      const reader = new FileReader();
      reader.onload = () => {
        const content = String(reader.result || '').trim();
        if (content) {
          setTermsText((prev) => (prev.trim() ? `${prev.trim()}\n\n${content}` : content));
        }
      };
      reader.readAsText(textFile);
      setScanNotice('Text file added to the agreement box. Check the wording before you run the review.');
      return;
    }

    setScanNotice(
      `${accepted.length} file${accepted.length > 1 ? 's' : ''} attached. Type the key fee or clause words in the box so they are checked too.`
    );
  };

  const handleSaveToLedger = async () => {
    if (saving) return;
    const newRecord: ContractAuditRecord = {
      ...auditResult,
      id: `audit-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setSaving(true);
    setScanNotice(null);
    try {
      await onSaveAudit(newRecord);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2400);
    } catch (err: unknown) {
      setScanNotice(
        err instanceof Error
          ? err.message
          : 'Could not save to the ledger. Check your connection and try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const score = auditResult.score;
  const gaugeColor =
    score >= 70 ? '#B91C1C' : score >= 40 ? '#B45309' : '#2F6B48';
  const verdictTextClass =
    score >= 70
      ? 'text-risk-high'
      : score >= 40
        ? 'text-risk-medium'
        : 'text-risk-low';
  const dashOffset = (226.2 * (1 - score / 100)).toFixed(1);

  const factorList = [
    { label: 'Cost & Fees', val: auditResult.factors.costAndFees },
    { label: 'Data & Permissions', val: auditResult.factors.dataAndPermissions },
    { label: 'Harassment Risk', val: auditResult.factors.harassmentRisk },
    { label: 'Tenor & Cooling-Off', val: auditResult.factors.tenorAndCoolingOff },
  ];

  const currency = jur === 'ZM BOZ' ? 'K' : jur === 'ZW RBZ' ? 'US$' : '₦';
  const tenorDays = Math.max(1, Number((auditResult.tenor.match(/(\d+)/) || [])[1] || 30));
  const costPer100 = (auditResult.apr * tenorDays) / 365;
  const repayOn10k = 10000 * (1 + costPer100 / 100);
  const hasCoolingOff = !/no\s+cooling-off/i.test(termsText);

  const comparisonRows = [
    {
      label: 'Cost of credit (APR)',
      current: `${auditResult.apr}%`,
      safe: 'Under 60%',
      ok: auditResult.apr <= 60,
    },
    {
      label: 'Repayment time',
      current: auditResult.tenor,
      safe: '30d or longer',
      ok: tenorDays >= 30,
    },
    {
      label: 'Fee taken before payout',
      current: /upfront|origination/i.test(termsText) ? 'Yes' : 'No',
      safe: 'None',
      ok: !/upfront|origination/i.test(termsText),
    },
    {
      label: 'Phone contacts and SMS',
      current: permContacts || permSms ? 'Requested' : 'Not requested',
      safe: 'Not requested',
      ok: !permContacts && !permSms,
    },
    {
      label: 'Photos and gallery',
      current: permPhotos ? 'Requested' : 'Not requested',
      safe: 'Not requested',
      ok: !permPhotos,
    },
    {
      label: 'Cooling-off window',
      current: hasCoolingOff ? 'Stated' : 'None stated',
      safe: 'Stated',
      ok: hasCoolingOff,
    },
  ];

  const riskTiles = [
    {
      label: 'Risk score',
      value: `${score} / 100`,
      tone: verdictTextClass,
      note: `${auditResult.tier} tier across 6 factors`,
    },
    {
      label: `Cost per ${currency}100 borrowed`,
      value: `${currency}${costPer100.toFixed(1)}`,
      tone: costPer100 >= 10 ? 'text-risk-high' : costPer100 >= 5 ? 'text-risk-medium' : 'text-risk-low',
      note: `${auditResult.apr}% APR over ${auditResult.tenor}`,
    },
    {
      label: `Est. repay on ${currency}10,000`,
      value: `${currency}${Math.round(repayOn10k).toLocaleString('en-US')}`,
      tone: 'text-espresso',
      note: 'Ask the lender to confirm',
    },
  ];

  const advice =
    score >= 70
      ? {
          title: 'Do not sign as it stands',
          titleTone: 'text-[#F0A8A0]',
          subtitle:
            'This offer carries high risk on fees, repayment time and data access. Choose another lender, or ask this one to change the terms in writing.',
          points: [
            'Ask the lender to remove the fee taken before payout and to state the full amount you will repay.',
            'Refuse contacts, SMS and gallery access. A lender does not need them to decide a loan.',
            'Compare at least one other lender before you accept any money.',
          ],
        }
      : score >= 40
        ? {
            title: 'Proceed only after the terms change',
            titleTone: 'text-bronze',
            subtitle:
              'Some terms go beyond what is fair. Get the lender to confirm the total repayable and to drop the extra requests before you sign.',
            points: [
              'Ask for the total repayable in writing, then compare it with the amount you receive.',
              'Decline any permission that has no purpose for a loan decision.',
              'Check the fee list against the regulator limits for this market.',
            ],
          }
        : {
            title: 'Terms look safe to proceed',
            titleTone: 'text-[#9FDCB5]',
            subtitle:
              'The cost, repayment time and data requests sit close to the safer benchmark. Keep a record of the terms before you sign.',
            points: [
              'Confirm the total repayable and the due dates with the lender.',
              'Save this check to your ledger and keep the signed copy.',
              'Read the terms again if the lender sends a new version.',
            ],
          };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-sand-card border border-sand-border rounded-2xl p-6">
        <div className="lg:col-span-8 space-y-2">
          <p className="text-xs font-mono uppercase tracking-wider text-caramel font-semibold">
            Clause &amp; Fee Review
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-espresso">
            6-Factor Contract Analyzer &amp; Marker Reader
          </h1>
          <p className="text-sm text-espresso-medium">
            Paste loan terms and select requested app permissions. Risky clauses are highlighted in marker yellow with plain-language margin reasons.
          </p>
        </div>

        <div className="lg:col-span-4">
          {!imgError ? (
            <img
              src={ASSETS.teamCompliance}
              alt="Compliance specialists reviewing loan terms with a marker pen"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-28 object-cover rounded-xl border border-sand-border"
            />
          ) : (
            <div className="w-full h-28 rounded-xl border border-sand-border bg-sand-elevated flex items-center justify-center text-xs font-semibold text-caramel">
              Marker-Pen Clause Review
            </div>
          )}
        </div>
      </div>

      {/* AI assistant for the current contract review */}
      <AnalyzerAssistant
        audit={auditResult}
        dialect={dialect}
        lender={lender}
        jurisdiction={jur}
      />

      {scanNotice && (
        <div className="p-3.5 rounded-xl bg-risk-medium-bg border border-[#EED4A1] text-xs text-espresso-dark flex items-center justify-between gap-3">
          <span>{scanNotice}</span>
          <button
            type="button"
            onClick={() => setScanNotice(null)}
            className="font-semibold text-caramel hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Three-Pane Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Pane 1: Input & Permissions */}
        <div className="lg:col-span-4 bg-sand-card border border-sand-border rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-sand-border pb-3">
            <h2 className="font-display font-bold text-sm text-espresso whitespace-nowrap">
              1. Enter Terms
            </h2>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => loadSample('ng')}
                className="px-2 py-1 rounded bg-sand-elevated hover:bg-caramel-soft text-[11px] font-semibold text-caramel whitespace-nowrap"
              >
                Example NG
              </button>
              <button
                type="button"
                onClick={() => loadSample('zm')}
                className="px-2 py-1 rounded bg-sand-elevated hover:bg-caramel-soft text-[11px] font-semibold text-espresso-medium whitespace-nowrap"
              >
                Example ZM
              </button>
              <button
                type="button"
                onClick={() => loadSample('zw')}
                className="px-2 py-1 rounded bg-sand-elevated hover:bg-caramel-soft text-[11px] font-semibold text-risk-low whitespace-nowrap"
              >
                Example ZW
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-espresso-medium mb-1">
              Lender &amp; Market
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={lender}
                onChange={(e) => setLender(e.target.value)}
                className="rounded-lg border border-sand-border bg-[#FFFDF9] px-2.5 py-2 text-xs text-espresso"
                placeholder="Lender name"
              />
              <select
                aria-label="Jurisdiction"
                value={jur}
                onChange={(e) => setJur(e.target.value as JurisdictionCode)}
                className="rounded-lg border border-sand-border bg-[#FFFDF9] px-2.5 py-2 text-xs text-espresso"
              >
                <option value="NG FCCPC">NG FCCPC</option>
                <option value="ZM BOZ">ZM BOZ</option>
                <option value="ZW RBZ">ZW RBZ</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold text-espresso-medium">
              Review Strictness
            </label>
            <div className="flex gap-1 bg-sand-elevated p-0.5 rounded-lg border border-sand-border text-[11px] font-semibold">
              {(['cautious', 'balanced', 'sensitive'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setStrictness(m);
                    runLocalScan({ strictness: m });
                  }}
                  className={`px-2 py-0.5 rounded capitalize transition-colors ${
                    strictness === m ? 'bg-caramel text-[#FFFBF7]' : 'text-espresso-medium'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="block text-xs font-semibold text-espresso-medium">
                Agreement text or lender message
              </label>
              <span className="text-[10px] font-mono text-espresso-muted tabular-nums">
                {termsText.trim().length} characters
              </span>
            </div>
            <textarea
              rows={7}
              value={termsText}
              onChange={(e) => setTermsText(e.target.value)}
              className="w-full rounded-lg border border-sand-border bg-[#FFFDF9] p-2.5 text-xs text-espresso leading-relaxed"
              placeholder="Paste the loan terms, fee list, or a message from the lender here. You can also type your own notes, then attach a photo or PDF of the contract page."
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                handleAttachFiles(e.dataTransfer.files);
              }}
              className={`mt-2 rounded-lg border border-dashed p-3 flex items-center gap-3 transition-colors ${
                dragActive
                  ? 'border-caramel bg-caramel-soft'
                  : 'border-sand-border bg-sand-elevated/60 hover:border-caramel/60'
              }`}
            >
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Attach photos, PDFs or files"
                className="btn-tactile w-9 h-9 shrink-0 rounded-lg bg-sand-card border border-sand-border text-caramel flex items-center justify-center hover:border-caramel"
              >
                <span className="material-symbols-outlined text-[18px]">attach_file</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-left flex-1"
              >
                <span className="block text-[11px] font-bold text-espresso">
                  Attach photos, PDFs or files
                </span>
                <span className="block text-[10px] text-espresso-muted leading-snug">
                  Drag and drop here, or click to browse. Up to {MAX_FILES} files,{' '}
                  {MAX_FILE_MB} MB each.
                </span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={ACCEPTED_FILES}
                onChange={(e) => {
                  handleAttachFiles(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </div>

            {attachments.length > 0 && (
              <ul className="mt-2 space-y-1.5">
                {attachments.map((file) => (
                  <li
                    key={file.id}
                    className="flex items-center gap-2 p-2 rounded-lg bg-sand-card border border-sand-border text-[11px]"
                  >
                    <span className="material-symbols-outlined text-[15px] text-caramel shrink-0">
                      {/\.(png|jpe?g|gif|webp|heic)$/i.test(file.name)
                        ? 'image'
                        : /\.pdf$/i.test(file.name)
                          ? 'picture_as_pdf'
                          : 'description'}
                    </span>
                    <span className="flex-1 truncate text-espresso font-medium" title={file.name}>
                      {file.name}
                    </span>
                    <span className="font-mono text-espresso-muted tabular-nums shrink-0">
                      {formatBytes(file.size)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) => prev.filter((f) => f.id !== file.id))
                      }
                      title={`Remove ${file.name}`}
                      className="text-espresso-muted hover:text-risk-high shrink-0"
                    >
                      <span className="material-symbols-outlined text-[15px]">close</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold text-espresso-medium mb-1.5">
              Permissions Requested
            </p>
            <div className="flex flex-wrap gap-2 text-xs">
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sand-elevated border border-sand-border cursor-pointer">
                <input
                  type="checkbox"
                  checked={permContacts}
                  onChange={(e) => setPermContacts(e.target.checked)}
                  className="rounded text-caramel accent-[#9A3412]"
                />
                <span>Contacts</span>
              </label>
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sand-elevated border border-sand-border cursor-pointer">
                <input
                  type="checkbox"
                  checked={permSms}
                  onChange={(e) => setPermSms(e.target.checked)}
                  className="rounded text-caramel accent-[#9A3412]"
                />
                <span>SMS</span>
              </label>
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sand-elevated border border-sand-border cursor-pointer">
                <input
                  type="checkbox"
                  checked={permPhotos}
                  onChange={(e) => setPermPhotos(e.target.checked)}
                  className="rounded text-caramel accent-[#9A3412]"
                />
                <span>Photos</span>
              </label>
            </div>
          </div>

          <button
            type="button"
            disabled={scanning}
            onClick={runFullScan}
            className="btn-tactile w-full py-3 rounded-lg bg-caramel hover:bg-caramel-hover disabled:opacity-60 text-[#FFFBF7] text-xs font-bold"
          >
            {scanning ? 'Reviewing Clauses...' : 'Check Contract Terms'}
          </button>
        </div>

        {/* Pane 2: Signature Marker-Pen Reader */}
        <div className="lg:col-span-4 relative overflow-hidden bg-sand-card border border-sand-border rounded-2xl p-5 space-y-4">
          {scanning && (
            <div className="absolute top-0 inset-x-0 h-[3px] bg-sand-elevated overflow-hidden">
              <div className="scan-bar-sweep h-full w-1/2 bg-gradient-to-r from-transparent via-caramel to-transparent" />
            </div>
          )}

          <div className="flex items-center justify-between border-b border-sand-border pb-3 gap-2">
            <h2 className="font-display font-bold text-sm text-espresso">2. Marked Terms Reader</h2>
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-mono text-caramel font-semibold tabular-nums">
                {flaggedCount} clauses flagged
              </span>
              {flaggedCount > 0 && (
                <button
                  type="button"
                  onClick={triggerHighlightAnimation}
                  title="Replay marker highlight"
                  className="text-espresso-muted hover:text-caramel transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">ink_highlighter</span>
                </button>
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FFFDF9] border border-sand-border text-xs leading-loose text-espresso-dark font-sans">
            {segments.map((seg, idx) =>
              seg.flagged ? (
                <mark
                  key={idx}
                  onClick={() => setFocusedReason(seg.reasonIndex)}
                  style={{ transitionDelay: `${seg.order * 110}ms` }}
                  className={`mark-highlight ${marksAnimated ? 'is-on' : ''}`}
                >
                  {seg.text}
                </mark>
              ) : (
                <React.Fragment key={idx}>{seg.text}</React.Fragment>
              )
            )}
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-mono uppercase text-espresso-muted">
              Margin Explanations (click highlight to focus)
            </p>
            {auditResult.reasons.map((r, i) => (
              <div
                key={i}
                onClick={() => setFocusedReason(i)}
                className={`p-3 rounded-xl text-xs text-espresso-dark transition-all duration-150 cursor-pointer ${
                  focusedReason === i
                    ? 'bg-risk-medium-bg border-2 border-caramel ring-2 ring-caramel/20'
                    : 'bg-sand-elevated border border-sand-border hover:border-caramel/50'
                }`}
              >
                <strong className="text-caramel">{r.title}:</strong> {r.detail}
              </div>
            ))}
          </div>
        </div>

        {/* Pane 3: 6-Factor Score & Dialect Verdict */}
        <div className="lg:col-span-4 bg-sand-card border border-sand-border rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-sand-border pb-3">
            <h2 className="font-display font-bold text-sm text-espresso">3. Risk Summary</h2>
            <span className={`text-xs font-mono font-bold tabular-nums ${verdictTextClass}`}>
              {score} / 100 · {auditResult.tier}
            </span>
          </div>

          <div className="flex items-center gap-4 p-3 rounded-xl bg-sand-elevated border border-sand-border">
            <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 84 84">
                <circle cx="42" cy="42" r="36" fill="none" stroke="#E5D5C2" strokeWidth="7" />
                <circle
                  className="gauge-ring"
                  cx="42"
                  cy="42"
                  r="36"
                  fill="none"
                  stroke={gaugeColor}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray="226.2"
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <span className="absolute font-display font-extrabold text-base text-espresso tabular-nums">
                {score}
              </span>
            </div>

            <div className="space-y-1.5 flex-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-espresso-medium">Language:</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setDialect('en')}
                    className={`px-2 py-0.5 rounded font-semibold ${
                      dialect === 'en'
                        ? 'bg-[#FFFDF9] text-caramel border border-sand-border'
                        : 'text-espresso-medium'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setDialect('pg')}
                    className={`px-2 py-0.5 rounded font-semibold ${
                      dialect === 'pg'
                        ? 'bg-[#FFFDF9] text-caramel border border-sand-border'
                        : 'text-espresso-medium'
                    }`}
                  >
                    Pidgin
                  </button>
                </div>
              </div>
              <p className="text-[11px] font-mono text-espresso-muted tabular-nums">
                Est. {auditResult.apr}% APR · {auditResult.tenor} tenor
              </p>
            </div>
          </div>

          <p
            key={dialect}
            className="panel-enter p-3.5 rounded-xl bg-sand-canvas border border-sand-border text-xs leading-relaxed text-espresso-dark"
          >
            {dialect === 'pg' ? auditResult.verdictPidgin : auditResult.verdictEnglish}
          </p>

          <div className="space-y-2.5 text-xs">
            {factorList.map((f) => {
              const barColor =
                f.val >= 70 ? 'bg-risk-high' : f.val >= 40 ? 'bg-risk-medium' : 'bg-risk-low';
              return (
                <div key={f.label}>
                  <div className="flex justify-between mb-1">
                    <span>{f.label}</span>
                    <span className="font-mono font-bold tabular-nums">{f.val}/100</span>
                  </div>
                  <div className="h-2 rounded-full bg-sand-elevated overflow-hidden">
                    <div
                      className={`factor-bar h-full ${barColor} rounded-full`}
                      style={{ width: `${f.val}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-sand-border flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                void handleSaveToLedger();
              }}
              className="btn-tactile flex-1 py-2 px-3 rounded-lg bg-espresso-dark hover:bg-espresso text-[#FFFBF7] text-xs font-semibold whitespace-nowrap disabled:opacity-60"
            >
              {saving
                ? 'Saving…'
                : savedNotice
                  ? 'Saved to Ledger ✓'
                  : 'Save to Audit Ledger'}
            </button>
            <button
              type="button"
              onClick={() => {
                onStartComplaint({
                  lender,
                  jur,
                  notes: termsText,
                });
                onNavigate('complaint');
              }}
              className="btn-tactile flex-1 py-2 px-3 rounded-lg border border-sand-border bg-sand-elevated hover:border-caramel text-xs font-semibold text-espresso whitespace-nowrap"
            >
              Draft Complaint →
            </button>
          </div>
        </div>
      </div>

      {/* Offer comparison & proceed advice */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-sand-card border border-sand-border rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand-border pb-3">
            <div>
              <p className="text-xs font-mono uppercase text-caramel font-semibold">
                Side-by-Side Comparison
              </p>
              <h2 className="font-display font-extrabold text-lg text-espresso mt-0.5">
                This offer against a safer loan
              </h2>
            </div>
            <span className="text-[11px] font-mono text-espresso-muted tabular-nums">
              {comparisonRows.filter((r) => r.ok).length} of {comparisonRows.length} within
              safe range
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {riskTiles.map((tile) => (
              <div
                key={tile.label}
                className="p-3.5 rounded-xl bg-sand-elevated border border-sand-border"
              >
                <p className="text-[10px] font-mono uppercase text-espresso-muted leading-tight">
                  {tile.label}
                </p>
                <p className={`font-display font-extrabold text-lg mt-1 tabular-nums ${tile.tone}`}>
                  {tile.value}
                </p>
                <p className="text-[10px] text-espresso-muted mt-0.5 leading-snug">
                  {tile.note}
                </p>
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-xl border border-sand-border">
            <div className="grid grid-cols-12 gap-2 px-3 py-2 bg-sand-elevated text-[10px] font-mono uppercase text-espresso-muted">
              <span className="col-span-6">Clause or fee</span>
              <span className="col-span-3">This offer</span>
              <span className="col-span-3">Safer benchmark</span>
            </div>
            {comparisonRows.map((row, idx) => (
              <div
                key={row.label}
                className={`grid grid-cols-12 gap-2 px-3 py-2.5 text-xs items-center ${
                  idx % 2 ? 'bg-[#FFFDF9]' : 'bg-sand-card'
                }`}
              >
                <span className="col-span-6 text-espresso font-medium">{row.label}</span>
                <span
                  className={`col-span-3 flex items-center gap-1 font-semibold ${
                    row.ok ? 'text-risk-low' : 'text-risk-high'
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">
                    {row.ok ? 'check_circle' : 'cancel'}
                  </span>
                  <span className="truncate" title={row.current}>
                    {row.current}
                  </span>
                </span>
                <span className="col-span-3 text-espresso-medium">{row.safe}</span>
              </div>
            ))}
          </div>

          <p className="text-[10px] text-espresso-muted leading-relaxed">
            Money figures use the stated interest rate and repayment time. Ask the lender for
            the exact total repayable before you sign. Benchmarks follow the consumer credit
            limits of FCCPC, BOZ and RBZ.
          </p>
        </div>

        <div className="lg:col-span-5 bg-espresso-dark text-[#FBF4EB] rounded-2xl p-6 space-y-4 border border-espresso">
          <div className="border-b border-[#E6D5C3]/15 pb-3">
            <p className="text-xs font-mono uppercase text-bronze font-semibold">
              Should you proceed?
            </p>
            <h2 className={`font-display font-extrabold text-xl mt-1 ${advice.titleTone}`}>
              {advice.title}
            </h2>
            <p className="text-xs text-[#DFCCB8] mt-1 leading-relaxed">{advice.subtitle}</p>
          </div>

          <ul className="space-y-2.5">
            {advice.points.map((point) => (
              <li key={point} className="flex gap-2.5 text-xs text-[#E6D5C3] leading-relaxed">
                <span className="material-symbols-outlined text-[15px] text-bronze shrink-0 mt-0.5">
                  arrow_right
                </span>
                <span>{point}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('registry')}
              className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-bronze hover:bg-bronze-hover text-espresso-dark text-xs font-bold"
            >
              <span>Compare other lenders</span>
              <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('complaint')}
              className="btn-tactile px-3.5 py-2 rounded-lg bg-[#FFFBF7]/10 hover:bg-[#FFFBF7]/18 border border-[#E6D5C3]/25 text-[#FFFBF7] text-xs font-semibold"
            >
              Draft a complaint
            </button>
          </div>
        </div>
      </section>

    </div>
  );
};
