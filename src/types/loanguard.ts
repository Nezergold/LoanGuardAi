export type PageId =
  | 'home'
  | 'analyzer'
  | 'dashboard'
  | 'assistant'
  | 'permissions'
  | 'registry'
  | 'complaint'
  | 'insights'
  | 'faq'
  | 'method'
  | 'profile'
  | 'settings';

/** Every screen the app can show: a product page or the sign-in page. */
export type RouteId = PageId | 'signin';

export type JurisdictionCode = 'NG FCCPC' | 'ZM BOZ' | 'ZW RBZ';
export type CountryCode = 'NG' | 'ZM' | 'ZW';
export type Dialect = 'en' | 'pg';
export type StrictnessMode = 'cautious' | 'balanced' | 'sensitive';
export type RiskTier = 'LOW' | 'MEDIUM' | 'HIGH';

export interface FlaggedClause {
  phrase: string;
  reasonIndex: number;
}

export interface ReasonCardData {
  title: string;
  detail: string;
}

export interface ContractAuditRecord {
  id: string;
  lender: string;
  jur: JurisdictionCode;
  apr: number;
  tenor: string;
  score: number;
  tier: RiskTier;
  flags: string;
  termsText: string;
  permissions: {
    contacts: boolean;
    sms: boolean;
    photos: boolean;
  };
  factors: {
    costAndFees: number;
    dataAndPermissions: number;
    harassmentRisk: number;
    tenorAndCoolingOff: number;
  };
  flaggedClauses: FlaggedClause[];
  reasons: ReasonCardData[];
  verdictEnglish: string;
  verdictPidgin: string;
  createdAt: string;
}

export interface LenderRegistryEntry {
  id: number;
  name: string;
  country: CountryCode;
  reg: string;
  status: string;
  tier: RiskTier;
  apr: string;
  added: string;
  removed: string;
  lastVerified: string;
  sampleTerms: string;
}

export interface CommunitySignal {
  id: string;
  title: string;
  country: CountryCode;
  timeAgo: string;
  quote: string;
  votes: number;
  voted?: boolean;
}

export interface PrivacySettings {
  saveLocally: boolean;
  dataSaver: boolean;
  reduceMotion: boolean;
  autoDeleteDays: '30' | '90' | '365' | 'never';
}

export type AuthProvider = 'guest' | 'local' | 'supabase';

export interface UserSession {
  signedIn: boolean;
  displayName: string;
  email: string;
  country: JurisdictionCode;
  userId?: string;
  provider?: AuthProvider;
}
