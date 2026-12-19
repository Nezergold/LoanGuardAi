import type {
  ContractAuditRecord,
  LenderRegistryEntry,
  CommunitySignal,
  StrictnessMode,
  JurisdictionCode,
  FlaggedClause,
  ReasonCardData,
  RiskTier,
} from '../types/loanguard';

export const ASSETS = {
  heroBorrower: '/src/assets/images/lg_hero_borrower_1797231090038.jpg',
  teamCompliance: '/src/assets/images/lg_team_compliance_1797231090363.jpg',
  shieldVisual: '/src/assets/images/lg_shield_visual_1797231091239.jpg',
};

export const SAMPLE_CONTRACTS: Record<'ng' | 'zm' | 'zw', {
  lender: string;
  jur: JurisdictionCode;
  contacts: boolean;
  sms: boolean;
  photos: boolean;
  text: string;
}> = {
  ng: {
    lender: 'QuickCash Micro-Credit',
    jur: 'NG FCCPC',
    contacts: true,
    sms: true,
    photos: false,
    text: 'Borrower agrees to a 7-day facility with a 15% upfront origination fee and 5% daily default penalty. By accepting, Borrower grants Lender full access to phone contacts, SMS logs, and authorization to notify employer upon 24-hour delinquency. No cooling-off cancellation applies.',
  },
  zm: {
    lender: 'Lusaka Bridge Capital',
    jur: 'ZM BOZ',
    contacts: false,
    sms: true,
    photos: false,
    text: 'Borrower accepts a 30-day facility with a 4% processing fee and 1% late fee after 3 grace days. Lender may send SMS reminders only to the registered borrower.',
  },
  zw: {
    lender: 'Harare SME Sovereign Trust',
    jur: 'ZW RBZ',
    contacts: false,
    sms: false,
    photos: false,
    text: 'Borrower receives a 90-day facility at 18% annual interest with zero upfront deductions, a 7-day cooling-off cancellation window, and strict data privacy.',
  },
};

export const INITIAL_AUDIT_RECORDS: ContractAuditRecord[] = [
  {
    id: 'audit-0',
    lender: 'QuickCash Micro-Credit Ltd',
    jur: 'NG FCCPC',
    apr: 245,
    tenor: '7d',
    score: 86,
    tier: 'HIGH',
    flags:
      '15% upfront origination fee, 7-day tenor, phone contact-list access, and employer notification clause.',
    termsText: SAMPLE_CONTRACTS.ng.text,
    permissions: { contacts: true, sms: true, photos: false },
    factors: {
      costAndFees: 92,
      dataAndPermissions: 95,
      harassmentRisk: 90,
      tenorAndCoolingOff: 88,
    },
    flaggedClauses: [
      { phrase: '7-day facility', reasonIndex: 0 },
      { phrase: '15% upfront origination fee', reasonIndex: 0 },
      { phrase: '5% daily default penalty', reasonIndex: 0 },
      { phrase: 'phone contacts', reasonIndex: 1 },
      { phrase: 'SMS logs', reasonIndex: 1 },
      { phrase: 'notify employer', reasonIndex: 1 },
      { phrase: 'No cooling-off cancellation', reasonIndex: 0 },
    ],
    reasons: [
      {
        title: 'Upfront Fee + Short Tenor',
        detail:
          '15% deducted before payout over 7 days produces an extreme effective APR with no cooling-off window.',
      },
      {
        title: 'Contact Harvesting',
        detail:
          'Accessing phonebooks and notifying employers violates FCCPC 2025 & NDPA 2023 rules.',
      },
    ],
    verdictEnglish:
      'HIGH RISK (86/100): Contains upfront fee deduction, 7-day repayment window, contact-list access, and third-party notification clauses.',
    verdictPidgin:
      'WAHALA DEY (86/100): Dis loan get heavy upfront fee, short 7-day time to pay back, and dem wan touch your contacts plus tell your oga.',
    createdAt: '2026-12-12T10:15:00Z',
  },
  {
    id: 'audit-1',
    lender: 'Lusaka Bridge Capital',
    jur: 'ZM BOZ',
    apr: 98,
    tenor: '30d',
    score: 48,
    tier: 'MEDIUM',
    flags:
      '4% processing fee and 1% late penalty; SMS reminders restricted to borrower only.',
    termsText: SAMPLE_CONTRACTS.zm.text,
    permissions: { contacts: false, sms: true, photos: false },
    factors: {
      costAndFees: 54,
      dataAndPermissions: 46,
      harassmentRisk: 28,
      tenorAndCoolingOff: 44,
    },
    flaggedClauses: [
      { phrase: '4% processing fee', reasonIndex: 0 },
      { phrase: '1% late fee', reasonIndex: 0 },
      { phrase: 'SMS reminders', reasonIndex: 1 },
    ],
    reasons: [
      {
        title: 'Processing & Late Fee Structure',
        detail:
          '4% processing fee over 30 days raises effective cost; verify total repayable amount before signing.',
      },
      {
        title: 'Borrower-Only SMS Scope',
        detail:
          'Reminders stay limited to the registered borrower, though SMS log access should still be declined if unnecessary.',
      },
    ],
    verdictEnglish:
      'MODERATE RISK (48/100): 30-day facility with 4% processing fee and borrower-only reminder terms.',
    verdictPidgin:
      'CHECK AM WELL (48/100): 30-day loan get 4% processing fee and 1% late fee. Dem talk say SMS reminder na only for you.',
    createdAt: '2026-12-11T15:40:00Z',
  },
  {
    id: 'audit-2',
    lender: 'Harare SME Sovereign Trust',
    jur: 'ZW RBZ',
    apr: 45,
    tenor: '90d',
    score: 18,
    tier: 'LOW',
    flags:
      'Zero upfront deductions, 7-day cooling-off window, and full statutory disclosure.',
    termsText: SAMPLE_CONTRACTS.zw.text,
    permissions: { contacts: false, sms: false, photos: false },
    factors: {
      costAndFees: 22,
      dataAndPermissions: 14,
      harassmentRisk: 12,
      tenorAndCoolingOff: 18,
    },
    flaggedClauses: [{ phrase: '7-day cooling-off cancellation window', reasonIndex: 0 }],
    reasons: [
      {
        title: 'Transparent Tenor & Cooling-Off',
        detail:
          '90-day repayment period with zero upfront deduction and an explicit 7-day cooling-off window.',
      },
      {
        title: 'Minimal Privacy Footprint',
        detail:
          'No phone contact harvesting, gallery access, or third-party shaming language detected.',
      },
    ],
    verdictEnglish:
      'LOW RISK (18/100): Transparent 90-day facility with zero upfront fees and statutory cooling-off protection.',
    verdictPidgin:
      'TERMS CLEAR (18/100): Dis 90-day loan no get upfront deduction, e get 7-day cooling-off time, and dem no ask for your contacts.',
    createdAt: '2026-12-10T09:05:00Z',
  },
];

export const LENDER_REGISTRY: LenderRegistryEntry[] = [
  {
    id: 0,
    name: 'QuickCash Micro-Credit',
    country: 'NG',
    reg: 'FCCPC',
    status: 'Not on approved list',
    tier: 'HIGH',
    apr: '245% APR',
    added:
      '"Upfront origination fee increased from 10% to 15%, plus automatic employer notification after 24-hour delinquency."',
    removed: '"Borrower may cancel within 48 hours of disbursement with zero penalty."',
    lastVerified: '12 Dec 2026',
    sampleTerms: SAMPLE_CONTRACTS.ng.text,
  },
  {
    id: 1,
    name: 'Lusaka Bridge Capital',
    country: 'ZM',
    reg: 'BOZ',
    status: 'Conditional Review',
    tier: 'MEDIUM',
    apr: '98% APR',
    added: '"Late fee of 1% per day applies after a 3-day grace window."',
    removed: '"No late fees apply during public holidays."',
    lastVerified: '11 Dec 2026',
    sampleTerms: SAMPLE_CONTRACTS.zm.text,
  },
  {
    id: 2,
    name: 'Harare SME Sovereign Trust',
    country: 'ZW',
    reg: 'RBZ',
    status: 'Licensed MFI',
    tier: 'LOW',
    apr: '45% APR',
    added: '"7-day cooling-off cancellation window added in Section 4."',
    removed: '"Paper statement fee of ZiG 20 removed."',
    lastVerified: '10 Dec 2026',
    sampleTerms: SAMPLE_CONTRACTS.zw.text,
  },
  {
    id: 3,
    name: 'Naija FairCredit Ltd',
    country: 'NG',
    reg: 'FCCPC',
    status: 'Full approval',
    tier: 'LOW',
    apr: '38% APR',
    added: '"Full NDPA 2023 data-deletion request link added."',
    removed: '"Optional marketing SMS opt-in removed."',
    lastVerified: '12 Dec 2026',
    sampleTerms:
      'Borrower receives a 60-day facility at 2.5% monthly interest with zero upfront deductions, a 5-day cooling-off cancellation right, and full NDPA 2023 data deletion rights.',
  },
];

export const INITIAL_COMMUNITY_SIGNALS: CommunitySignal[] = [
  {
    id: 'sig-1',
    title: 'Upfront Fee Deduction',
    country: 'NG',
    timeAgo: '2h ago',
    quote:
      '"App advertised ₦50,000 but disbursed ₦38,000 while demanding full ₦50,000 in 7 days."',
    votes: 42,
  },
  {
    id: 'sig-2',
    title: 'Contact-List Messaging',
    country: 'ZM',
    timeAgo: '1d ago',
    quote: '"Automated SMS sent to two saved contacts 12 hours before the due date."',
    votes: 29,
  },
  {
    id: 'sig-3',
    title: 'Employer Threat Language',
    country: 'ZW',
    timeAgo: '3d ago',
    quote:
      '"Collection agent threatened to email workplace HR if settlement was not paid within 4 hours."',
    votes: 17,
  },
];

export const FAQ_ITEMS = [
  {
    q: 'Does LoanGuard AI ever ask for my BVN, NIN, or bank details?',
    a: 'Never. LoanGuard AI is an independent consumer tool, not a lender. You only paste loan terms or select app permissions. Any phone numbers or emails in complaint drafts are automatically masked.',
  },
  {
    q: 'Why does an upfront fee make the Effective APR so high?',
    a: 'When a lender deducts 15%–20% before sending you the money over a 7-day tenor, you pay interest on money you never received. For example, deducting ₦20,000 on a ₦100,000 7-day loan means borrowing ₦80,000 for ₦20,000 cost—over 1,300% annualized.',
  },
  {
    q: 'Can a digital loan app legally call my phone contacts?',
    a: 'Under Nigeria NDPA 2023 and FCCPC 2025 rules, as well as Zambia Data Protection Act 2021 and Zimbabwe Cyber & Data Protection Act 2021, contact harvesting and third-party shaming are restricted.',
  },
  {
    q: 'Can I read the risk verdict in Nigerian Pidgin?',
    a: 'Yes. Both the 6-Factor Contract Analyzer and AI Regulatory Assistant include a one-tap English / Pidgin dialect switch.',
  },
  {
    q: 'Does LoanGuard AI issue loans or label companies as scams?',
    a: 'No. We never issue credit or use defamatory labels. We surface deterministic clause highlights, effective cost math, and statutory indicators so borrowers can make informed decisions.',
  },
];

export const REGULATOR_DATA = {
  ng: {
    code: 'NG FCCPC' as JurisdictionCode,
    label: 'Nigeria',
    title: 'Nigeria • FCCPC & NDPC',
    body: 'Digital lenders are regulated under FCCPC 2025 regulations; contact harvesting and third-party shaming violate the Nigeria Data Protection Act (NDPA) 2023.',
    portal: 'Portal: fccpc.gov.ng • ndpc.gov.ng',
    email: 'complaints@fccpc.gov.ng',
    regName: 'FCCPC (Nigeria)',
  },
  zm: {
    code: 'ZM BOZ' as JurisdictionCode,
    label: 'Zambia',
    title: 'Zambia • Bank of Zambia (BOZ)',
    body: 'Consumer credit & data protection are overseen by the Bank of Zambia (BOZ), CCPC, and the Data Protection Act 2021 prohibiting unauthorized contact scraping.',
    portal: 'Portal: boz.zm • ccpc.org.zm',
    email: 'complaints@boz.zm',
    regName: 'BOZ (Zambia)',
  },
  zw: {
    code: 'ZW RBZ' as JurisdictionCode,
    label: 'Zimbabwe',
    title: 'Zimbabwe • Reserve Bank (RBZ)',
    body: 'Microfinance supervision operates under the Reserve Bank of Zimbabwe (RBZ) with privacy oversight under the Cyber & Data Protection Act 2021.',
    portal: 'Portal: rbz.co.zw • potraz.gov.zw',
    email: 'complaints@rbz.co.zw',
    regName: 'RBZ (Zimbabwe)',
  },
};

export function runDeterministicAudit(params: {
  lender: string;
  jur: JurisdictionCode;
  strictness: StrictnessMode;
  termsText: string;
  permissions: { contacts: boolean; sms: boolean; photos: boolean };
}): Omit<ContractAuditRecord, 'id' | 'createdAt'> {
  const raw = params.termsText;
  const costMatches =
    raw.match(
      /(\d+[- ]day\s+facility|\d+%\s+upfront\s+origination\s+fee|\d+%\s+processing\s+fee|\d+%\s+daily\s+default\s+penalty|\d+%\s+late\s+fee|no\s+cooling-off\s+cancellation|upfront\s+deductions?|7-day\s+cooling-off\s+cancellation\s+window)/gi
    ) || [];
  const dataMatches =
    raw.match(
      /(phone\s+contacts|sms\s+logs|sms\s+reminders|notify\s+employer|24-hour\s+delinquency|third[- ]party|gallery|photos)/gi
    ) || [];

  const seen = new Set<string>();
  const flaggedClauses: FlaggedClause[] = [];

  costMatches.forEach((phrase) => {
    const key = phrase.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      flaggedClauses.push({ phrase, reasonIndex: 0 });
    }
  });
  dataMatches.forEach((phrase) => {
    const key = phrase.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      flaggedClauses.push({ phrase, reasonIndex: 1 });
    }
  });

  const hasContacts = params.permissions.contacts || /contacts|phonebook/i.test(raw);
  const hasSms = params.permissions.sms || /sms/i.test(raw);
  const hasPhotos = params.permissions.photos || /photo|gallery/i.test(raw);
  const hasHarassment = /employer|third[- ]party|shaming|notify/i.test(raw);
  const hasShortTenor = /\b(7|14)[- ]day|no\s+cooling-off/i.test(raw);
  const hasCoolingOffSafe = /zero\s+upfront|cooling-off\s+cancellation\s+window/i.test(raw);

  let base = 18 + flaggedClauses.length * 8 + (hasContacts ? 14 : 0) + (hasSms ? 8 : 0) + (hasPhotos ? 10 : 0);
  if (hasCoolingOffSafe && !hasContacts && !hasHarassment) {
    base = Math.min(base, 22);
  }
  if (params.strictness === 'cautious') base -= 8;
  if (params.strictness === 'sensitive') base += 8;

  const score = Math.max(12, Math.min(96, base));
  const tier: RiskTier = score >= 70 ? 'HIGH' : score >= 40 ? 'MEDIUM' : 'LOW';

  const costAndFees = hasCoolingOffSafe
    ? 22
    : Math.min(98, Math.max(24, score + (/upfront|penalty/i.test(raw) ? 6 : -4)));
  const dataAndPermissions = hasContacts
    ? Math.min(98, score + 9)
    : hasSms || hasPhotos
      ? Math.min(82, Math.max(32, score))
      : 16;
  const harassmentRisk = hasHarassment || hasContacts ? Math.min(96, score + 4) : 16;
  const tenorAndCoolingOff = hasShortTenor ? Math.min(95, score + 2) : hasCoolingOffSafe ? 18 : 38;

  const daysMatch = raw.match(/(\d+)[- ]day/i);
  const daysNum = daysMatch ? Math.max(1, Number(daysMatch[1])) : 30;
  const tenor = `${daysNum}d`;
  const feeMatch = raw.match(/(\d+)%\s*(?:upfront|processing)/i);
  const feePct = feeMatch ? Number(feeMatch[1]) : tier === 'HIGH' ? 15 : tier === 'MEDIUM' ? 4 : 0;
  const estimatedApr =
    feePct > 0
      ? Math.min(1800, Math.round((feePct / Math.max(1, 100 - feePct)) * (365 / daysNum) * 100))
      : tier === 'HIGH'
        ? 245
        : tier === 'MEDIUM'
          ? 98
          : 38;

  const reasons: ReasonCardData[] = [
    {
      title: 'Upfront Fee + Short Tenor',
      detail:
        score >= 70
          ? 'Upfront deductions combined with a short repayment window produce a high effective APR and limit cooling-off options.'
          : score >= 40
            ? 'Moderate fee and late-charge clauses detected; verify total net payout before accepting.'
            : 'Clear repayment duration with low or zero upfront fee indicators.',
    },
    {
      title: 'Data & Recovery Scope',
      detail:
        hasContacts || hasHarassment
          ? 'Requesting phonebooks, SMS logs, or third-party notification violates FCCPC / NDPA / BOZ / RBZ privacy rules.'
          : 'No third-party contact harvesting or workplace notification clauses detected.',
    },
  ];

  const verdictEnglish =
    score >= 70
      ? `HIGH RISK (${score}/100): Contains upfront fee deduction, short repayment window, or intrusive contact-list/recovery clauses.`
      : score >= 40
        ? `MODERATE RISK (${score}/100): Scored across processing fees, repayment tenor, and permission scope.`
        : `LOW RISK (${score}/100): Transparent terms with minimal privacy exposure and clear repayment conditions.`;

  const verdictPidgin =
    score >= 70
      ? `WAHALA DEY (${score}/100): Dis loan get heavy upfront fee, short time to pay back, or dem wan touch your contacts.`
      : score >= 40
        ? `CHECK AM WELL (${score}/100): Some fee or reminder clause dey inside—check total money wey you go pay back before you sign.`
        : `TERMS CLEAR (${score}/100): Terms look clean, no upfront trap or contact-list wahala inside.`;

  return {
    lender: params.lender || 'Unnamed Digital Lender',
    jur: params.jur,
    apr: estimatedApr,
    tenor,
    score,
    tier,
    flags:
      flaggedClauses.map((c) => c.phrase).join(', ') ||
      'Standard terms scanned with minimal risk indicators.',
    termsText: raw,
    permissions: params.permissions,
    factors: {
      costAndFees,
      dataAndPermissions,
      harassmentRisk,
      tenorAndCoolingOff,
    },
    flaggedClauses,
    reasons,
    verdictEnglish,
    verdictPidgin,
  };
}
