import React, { useState } from 'react';
import type { PageId } from '../types/loanguard';

interface PermissionsPageProps {
  onNavigate: (page: PageId) => void;
}

interface PermissionItem {
  id: string;
  icon: string;
  title: string;
  description: string;
  weight: number;
  verdict: string;
}

const PERMISSION_ITEMS: PermissionItem[] = [
  {
    id: 'contacts',
    icon: 'contacts',
    title: 'Phone Contacts',
    description:
      'Allows the app to copy your family and colleague numbers for third-party collection calls.',
    weight: 34,
    verdict: 'Refuse unless the lender gives a written reason.',
  },
  {
    id: 'sms',
    icon: 'sms',
    title: 'SMS & Bank Alerts',
    description:
      'Reads incoming bank alerts, OTPs, and personal messages stored on your device.',
    weight: 28,
    verdict: 'Never needed for a loan decision. Refuse.',
  },
  {
    id: 'photos',
    icon: 'photo_library',
    title: 'Photos & Gallery',
    description:
      'Unnecessary for loan underwriting; high risk of misuse during overdue recovery.',
    weight: 16,
    verdict: 'Not a lending requirement. Refuse.',
  },
  {
    id: 'location',
    icon: 'location_on',
    title: 'Approximate Location',
    description:
      'Standard region check for local lending jurisdiction; low risk when used alone.',
    weight: 8,
    verdict: 'Acceptable when the app asks once, in the background.',
  },
];

const STEPS = [
  {
    icon: 'checklist',
    title: 'Compare the request with the purpose',
    body: 'A lender needs your name, income and phone number. A contact list or gallery has no underwriting purpose.',
  },
  {
    icon: 'settings',
    title: 'Turn off what you do not need',
    body: 'Open phone settings, then Apps, then the lender app. Deny contacts, SMS, gallery and precise location.',
  },
  {
    icon: 'receipt_long',
    title: 'Keep a record before you accept',
    body: 'The permission list appears before the fee page. Take a screenshot and add it to your complaint evidence.',
  },
];

export const PermissionsPage: React.FC<PermissionsPageProps> = ({ onNavigate }) => {
  const [checked, setChecked] = useState<Record<string, boolean>>({
    contacts: true,
    sms: true,
    photos: true,
    location: false,
  });

  const score = Math.min(
    100,
    PERMISSION_ITEMS.reduce((sum, item) => sum + (checked[item.id] ? item.weight : 0), 0)
  );
  const tier = score >= 60 ? 'HIGH' : score >= 30 ? 'MEDIUM' : 'LOW';

  const scoreTone =
    score >= 60
      ? 'bg-risk-high-bg border-[#EAC5BF] text-risk-high'
      : score >= 30
        ? 'bg-risk-medium-bg border-[#EED4A1] text-risk-medium'
        : 'bg-risk-low-bg border-[#C5DFCF] text-risk-low';

  const requested = PERMISSION_ITEMS.filter((item) => checked[item.id]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Permission Risk Translator */}
        <section className="lg:col-span-7 bg-sand-card border border-sand-border rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sand-border pb-4">
            <div>
              <p className="text-xs font-mono uppercase text-caramel font-semibold">
                App Permission Check
              </p>
              <h1 className="font-display font-extrabold text-2xl text-espresso mt-0.5">
                What Is This App Asking For?
              </h1>
            </div>

            <div className={`px-4 py-2 rounded-xl border text-right transition-colors duration-200 ${scoreTone}`}>
              <span className="block text-[10px] font-mono uppercase text-espresso-muted">
                Privacy Risk
              </span>
              <span className="font-display font-extrabold text-xl tabular-nums">
                {score} / 100 · {tier}
              </span>
            </div>
          </div>

          <p className="text-xs text-espresso-medium leading-relaxed -mt-1">
            Tick the permissions as they appear on the lender app. The score
            updates with each one, so you can see the request as a whole.
          </p>

          <div className="space-y-3">
            {PERMISSION_ITEMS.map((item) => (
              <label
                key={item.id}
                className={`block p-4 rounded-xl border cursor-pointer transition-colors ${
                  checked[item.id]
                    ? 'bg-sand-elevated border-caramel/50'
                    : 'bg-sand-card border-sand-border hover:border-caramel/40'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span className="material-symbols-outlined text-caramel text-[22px] mt-0.5">
                      {item.icon}
                    </span>
                    <div>
                      <p className="font-display font-bold text-sm text-espresso">
                        {item.title}
                      </p>
                      <p className="text-xs text-espresso-medium mt-0.5 leading-relaxed">
                        {item.description}
                      </p>
                      <p className="text-[11px] font-mono text-espresso-muted mt-1.5 tabular-nums">
                        Weight {item.weight} · {item.verdict}
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(checked[item.id])}
                    onChange={(e) =>
                      setChecked((prev) => ({ ...prev, [item.id]: e.target.checked }))
                    }
                    className="rounded text-caramel accent-[#9A3412] w-5 h-5 mt-1 shrink-0"
                  />
                </div>
              </label>
            ))}
          </div>

          <div className="pt-3 border-t border-sand-border flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('analyzer')}
              className="btn-tactile px-4 py-2.5 rounded-lg bg-caramel hover:bg-caramel-hover text-[#FFFBF7] text-xs font-semibold"
            >
              Add this to a contract check
            </button>
            <button
              type="button"
              onClick={() => onNavigate('complaint')}
              className="btn-tactile px-4 py-2.5 rounded-lg border border-sand-border bg-sand-elevated hover:border-caramel text-xs font-semibold text-espresso"
            >
              Draft a complaint
            </button>
          </div>
        </section>

        {/* Right: Reading of the current selection */}
        <section className="lg:col-span-5 space-y-5">
          <div className="bg-sand-card border border-sand-border rounded-2xl p-6 space-y-4">
            <div>
              <p className="text-xs font-mono uppercase text-caramel font-semibold">
                Your Selection
              </p>
              <h2 className="font-display font-extrabold text-lg text-espresso mt-0.5">
                {requested.length} of {PERMISSION_ITEMS.length} requested
              </h2>
            </div>

            {requested.length === 0 ? (
              <p className="text-xs text-espresso-medium leading-relaxed p-4 rounded-xl bg-sand-elevated border border-sand-border">
                No permissions selected. A lender that asks for nothing beyond
                your name and phone number is the safer start.
              </p>
            ) : (
              <ul className="space-y-2">
                {requested.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-sand-elevated border border-sand-border text-xs"
                  >
                    <span className="flex items-center gap-2 font-semibold text-espresso">
                      <span className="material-symbols-outlined text-[16px] text-caramel">
                        {item.icon}
                      </span>
                      {item.title}
                    </span>
                    <span className="font-mono font-bold text-espresso-muted tabular-nums">
                      +{item.weight}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div className="pt-3 border-t border-sand-border">
              <p className="text-[11px] font-mono uppercase tracking-wider text-espresso-muted mb-1">
                Reading
              </p>
              <p className="text-xs text-espresso-medium leading-relaxed">
                {score >= 60
                  ? 'This set goes far beyond what underwriting needs. Contacts and message access are the two requests that cause the most harm after default.'
                  : score >= 30
                    ? 'One request has no lending purpose. Ask the lender to remove it, or deny it in phone settings before you sign.'
                    : 'This set is close to what a lender can justify. Check the fee terms next.'}
              </p>
            </div>
          </div>

          <div className="bg-espresso-dark text-[#FBF4EB] rounded-2xl p-6 space-y-4 border border-espresso">
            <div>
              <p className="text-xs font-mono uppercase text-bronze font-semibold">
                What To Do
              </p>
              <h2 className="font-display font-extrabold text-lg text-[#FFFBF7] mt-0.5">
                Three safe habits
              </h2>
            </div>
            <div className="space-y-3.5">
              {STEPS.map((step) => (
                <div key={step.title} className="flex gap-3">
                  <span className="w-8 h-8 shrink-0 rounded-lg bg-[#FFFBF7]/10 border border-[#E6D5C3]/20 text-bronze flex items-center justify-center">
                    <span className="material-symbols-outlined text-[16px]">
                      {step.icon}
                    </span>
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#FFFBF7]">{step.title}</p>
                    <p className="text-[11px] text-[#DFCCB8] leading-relaxed mt-0.5">
                      {step.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('registry')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-bronze hover:underline pt-1"
            >
              <span>See what borrowers report about lenders</span>
              <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
