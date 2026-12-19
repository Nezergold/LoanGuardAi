import type { Dialect, JurisdictionCode } from '../types/loanguard';

/**
 * Built-in answers and formatters used when the AI service is not available
 * (for example, when GEMINI_API_KEY is not set). They keep the rights desk and
 * the complaint builder useful without a network call.
 */

interface GuidanceTopic {
  match: RegExp;
  en: string;
  pg: string;
}

const TOPICS: GuidanceTopic[] = [
  {
    match: /contact|phonebook|phone book|sms|message|employer|third[- ]party|harass|family|friend/i,
    en: 'A lender may ask for your name, phone number and income details. It does not need your contact list, SMS inbox or gallery. If an app asks for contacts, deny it in phone settings, take a screenshot, and note the date. In Nigeria, FCCPC 2025 Digital Lending Regulations and NDPA 2023 restrict sharing your contacts; Zambia (BOZ directives, Data Protection Act 2021) and Zimbabwe (RBZ microfinance rules, Cyber & Data Protection Act 2021) also limit third-party contact. You can add this to a complaint with the regulator.',
    pg: 'Lender fit ask for your name, phone number and income. E no need your contact list, SMS or gallery. If the app ask for contacts, deny am for phone settings, snap screenshot, and write down the date. For Nigeria, FCCPC 2025 Digital Lending Regulations and NDPA 2023 no allow dem share your contacts; Zambia and Zimbabwe get their own rules too. You can put this inside complaint to the regulator.',
  },
  {
    match: /upfront|fee|apr|interest|expensive|cheap|rate|percent|%|15%|cost|repay|borrow|charge/i,
    en: 'An upfront fee is taken from the money before you receive it, so you pay for money you never got. A 15% fee on a 7-day loan works out to well over 700% a year. A safer loan has an effective APR under 60%, a tenor of 30 days or longer, and no fee taken before payout. Use the Contract Analyzer to see the true yearly rate and the total amount you will repay.',
    pg: 'Upfront fee dey come out from the money before dem give you, so you dey pay for money you never collect. 15% fee on 7-day loan mean well pass 700% for one year. Better loan get APR under 60%, time to pay back from 30 days, and no fee before payout. Use Contract Analyzer to see the true yearly rate and total amount you go pay back.',
  },
  {
    match: /complain|complaint|report|fccpc|boz|rbz|regulator|file|submit|report am/i,
    en: 'Keep the loan agreement, screenshots of permissions, receipts and any messages. Write the dates and amounts you saw. Use the Complaint Builder to prepare a draft with your phone number and email masked. Send it to the right regulator: FCCPC for Nigeria (complaints@fccpc.gov.ng), BOZ for Zambia (complaints@boz.zm), or RBZ for Zimbabwe (complaints@rbz.co.zw).',
    pg: 'Keep the loan agreement, screenshot of permissions, receipt and any message. Write the date and amount you see. Use Complaint Builder to make draft wey hide your phone number and email. Send am to the correct regulator: FCCPC for Nigeria (complaints@fccpc.gov.ng), BOZ for Zambia (complaints@boz.zm), or RBZ for Zimbabwe (complaints@rbz.co.zw).',
  },
  {
    match: /permission|gallery|photo|location|access|app ask|data/i,
    en: 'A lender needs your identity, income and phone number to decide a loan. Contacts, SMS, gallery and precise location are not needed for underwriting. Open phone settings, then Apps, then the lender app, and deny those permissions. Note what the app asked for before you accept the terms; it is useful evidence.',
    pg: 'Lender need your identity, income and phone number to decide loan. Contacts, SMS, gallery and exact location no be necessary for the decision. Open phone settings, then Apps, then the lender app, and deny those permissions. Write down wetin the app ask for before you accept; e go help as evidence.',
  },
  {
    match: /cooling|cancel|refund|change my mind|withdraw/i,
    en: 'A cooling-off window lets you cancel the loan shortly after you accept it without a penalty. Look for the number of days in the agreement. If the contract says no cooling-off applies, mark that clause in the Analyzer and include it in your complaint.',
    pg: 'Cooling-off window mean you fit cancel the loan small time after you accept without penalty. Check how many days dey inside the agreement. If the contract talk say no cooling-off, mark that clause for Analyzer and add am inside your complaint.',
  },
  {
    match: /default|late|penalty|rollover|threat|shame|post|debt|overdue/i,
    en: 'A penalty for late payment must be stated in the agreement. A lender may send you a reminder, but it must not call your contacts, post your name or threaten your workplace. Keep a log of every message and the dates. Add the messages to your evidence and report the conduct to the regulator.',
    pg: 'Any penalty for late payment must dey inside the agreement. Lender fit remind you, but e no suppose call your contacts, post your name or threaten your workplace. Keep record of every message and the date. Add the messages to your evidence and report the conduct to the regulator.',
  },
];

const FALLBACK = {
  en: 'I can help with loan fees, upfront deductions, app permissions, contact-list access, cooling-off windows and regulator complaints. Say the clause or fee that worries you, or open the Contract Analyzer to check the full agreement.',
  pg: 'I fit help you with loan fee, upfront deduction, app permissions, contact-list access, cooling-off and complaint to regulator. Talk the clause or fee wey worry you, or open Contract Analyzer to check the full agreement.',
};

/** Answer a rights question from the built-in guide. */
export function localGuidanceReply(
  question: string,
  dialect: Dialect,
  _jurisdiction?: JurisdictionCode
): string {
  const topic = TOPICS.find((item) => item.match.test(question));
  return dialect === 'pg'
    ? (topic?.pg ?? FALLBACK.pg)
    : (topic?.en ?? FALLBACK.en);
}

export interface ContractAssistantSummary {
  lender: string;
  jurisdiction: string;
  score: number;
  tier: string;
  apr: number;
  tenor: string;
  topReason?: string;
  flaggedPhrases: string[];
  permissions: { contacts: boolean; sms: boolean; photos: boolean };
}

/** Answer a question about the contract in the analyzer from the current review. */
export function localContractReply(
  question: string,
  dialect: Dialect,
  summary: ContractAssistantSummary
): string {
  const q = question.toLowerCase();
  const pg = dialect === 'pg';
  const reason = summary.topReason
    ? pg
      ? ` Main wahala: ${summary.topReason}.`
      : ` Main concern: ${summary.topReason}.`
    : '';

  if (/score|risk|tier|rating|safe|danger|result/i.test(q)) {
    const level =
      summary.score >= 70 ? 'high' : summary.score >= 40 ? 'medium' : 'low';
    if (pg) {
      return `This offer score ${summary.score}/100, so e dey ${level} risk (${summary.tier} tier).${reason} ${
        summary.score >= 40
          ? 'Ask the lender to change the bad terms before you sign.'
          : 'The terms look close to safe. Still read am well before you sign.'
      }`;
    }
    return `This offer scores ${summary.score}/100, which is ${level} risk (${summary.tier} tier).${reason} ${
      summary.score >= 40
        ? 'Ask the lender to change the risky terms before you sign.'
        : 'The terms look close to the safer benchmark. Still read them before you sign.'
    }`;
  }

  if (/fee|apr|interest|cost|expensive|cheap|repay|rate|percent|%|charge/i.test(q)) {
    if (pg) {
      return `The review estimate ${summary.apr}% APR over ${summary.tenor}.${reason} Ask the lender for the exact total you go pay back before you sign.`;
    }
    return `The review estimates ${summary.apr}% APR over ${summary.tenor}.${reason} Ask the lender for the exact total repayable before you sign.`;
  }

  if (/permission|contact|sms|photo|gallery|data|privacy/i.test(q)) {
    const asked = [
      summary.permissions.contacts ? 'contacts' : null,
      summary.permissions.sms ? 'SMS' : null,
      summary.permissions.photos ? 'photos' : null,
    ].filter(Boolean) as string[];

    if (!asked.length) {
      return pg
        ? 'This app no ask for contacts, SMS or photos. That one good. Keep am like that.'
        : 'This app does not ask for contacts, SMS or photos. That is good. Keep it that way.';
    }
    const list = asked.join(', ');
    if (pg) {
      return `This app ask for ${list}. Lender no need contacts, SMS or photos to decide loan. Deny dem for phone settings and note the date.`;
    }
    return `This app asks for ${list}. A lender does not need contacts, SMS or photos to decide a loan. Deny them in phone settings and note the date.`;
  }

  if (/sign|proceed|next|advice|should i|what now|do before/i.test(q)) {
    if (summary.score >= 70) {
      return pg
        ? `No sign as e stand.${reason} Compare another lender, or ask this one to change the terms in writing.`
        : `Do not sign as it stands.${reason} Compare another lender, or ask this one to change the terms in writing.`;
    }
    if (summary.score >= 40) {
      return pg
        ? `Only sign after the terms change.${reason} Get the total repayable in writing first.`
        : `Sign only after the terms change.${reason} Get the total repayable in writing first.`;
    }
    return pg
      ? 'The terms look safe to proceed. Save this check to your ledger and keep a signed copy.'
      : 'The terms look safe to proceed. Save this check to your ledger and keep a signed copy.';
  }

  return localGuidanceReply(question, dialect);
}

/**
 * Turn free notes into a short, factual summary with phone numbers and emails
 * masked. Used when the AI polish service is not available.
 */
export function polishComplaintLocally(notes: string): string {
  const redacted = notes
    .replace(/(\+?\d[\d\s-]{7,}\d)/g, '[PHONE REDACTED]')
    .replace(
      /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
      '[EMAIL REDACTED]'
    )
    .replace(/\s+/g, ' ')
    .trim();

  if (!redacted) return '';

  const sentences = redacted
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3)
    .map((s) => (/[.!?]$/.test(s) ? s : `${s}.`));

  return `The borrower reports the following observed facts. ${sentences.join(
    ' '
  )} The borrower asks the regulator to review these terms and permissions, and to confirm whether they meet current consumer credit rules.`;
}
