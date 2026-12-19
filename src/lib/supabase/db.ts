import type {
  CommunitySignal,
  ContractAuditRecord,
  CountryCode,
  Dialect,
  JurisdictionCode,
  PrivacySettings,
  RiskTier,
} from '../../types/loanguard';
import { requireSupabase } from './client';

/** App-level profile shape used by the settings and market controls. */
export interface UserProfile {
  displayName: string;
  country: JurisdictionCode;
  dialect: Dialect;
  privacy: PrivacySettings;
}

/** Fields that can be changed on a profile. Every field is optional. */
export interface ProfilePatch {
  displayName?: string;
  country?: JurisdictionCode;
  dialect?: Dialect;
  privacy?: PrivacySettings;
}

interface ProfileRow {
  id: string;
  display_name: string;
  country: string;
  dialect: string;
  save_checks: boolean;
  data_saver: boolean;
  reduce_motion: boolean;
  auto_delete_days: string;
}

interface AuditRow {
  id: string;
  lender: string;
  jur: string;
  apr: number | string;
  tenor: string;
  score: number;
  tier: string;
  flags: string;
  terms_text: string;
  permissions: ContractAuditRecord['permissions'];
  factors: ContractAuditRecord['factors'];
  flagged_clauses: ContractAuditRecord['flaggedClauses'];
  reasons: ContractAuditRecord['reasons'];
  verdict_english: string;
  verdict_pidgin: string;
  created_at: string;
}

interface SignalRow {
  id: string;
  title: string;
  country: string;
  quote: string;
  votes: number;
  created_at: string;
}

const JURISDICTIONS: JurisdictionCode[] = ['NG FCCPC', 'ZM BOZ', 'ZW RBZ'];

function toJurisdiction(value: unknown): JurisdictionCode {
  return JURISDICTIONS.includes(value as JurisdictionCode)
    ? (value as JurisdictionCode)
    : 'NG FCCPC';
}

function toDialect(value: unknown): Dialect {
  return value === 'pg' ? 'pg' : 'en';
}

function toAutoDelete(value: unknown): PrivacySettings['autoDeleteDays'] {
  return value === '30' || value === '90' || value === '365' || value === 'never'
    ? value
    : '90';
}

function mapProfile(row: ProfileRow): UserProfile {
  return {
    displayName: row.display_name ?? '',
    country: toJurisdiction(row.country),
    dialect: toDialect(row.dialect),
    privacy: {
      saveLocally: row.save_checks !== false,
      dataSaver: Boolean(row.data_saver),
      reduceMotion: Boolean(row.reduce_motion),
      autoDeleteDays: toAutoDelete(row.auto_delete_days),
    },
  };
}

function profileRowToPatch(patch: ProfilePatch): Record<string, unknown> {
  const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.displayName !== undefined) row.display_name = patch.displayName;
  if (patch.country !== undefined) row.country = patch.country;
  if (patch.dialect !== undefined) row.dialect = patch.dialect;
  if (patch.privacy) {
    row.save_checks = patch.privacy.saveLocally;
    row.data_saver = patch.privacy.dataSaver;
    row.reduce_motion = patch.privacy.reduceMotion;
    row.auto_delete_days = patch.privacy.autoDeleteDays;
  }
  return row;
}

/** Read the profile. Creates it first when the signup trigger has not run. */
export async function ensureProfile(user: {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}): Promise<UserProfile> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (data) return mapProfile(data as ProfileRow);

  const meta = user.user_metadata ?? {};
  const metaName =
    typeof meta.display_name === 'string' ? meta.display_name.trim() : '';
  const fallbackName = metaName || user.email?.split('@')[0] || 'Borrower';
  const fallbackCountry = toJurisdiction(meta.country);

  const { data: created, error: insertError } = await client
    .from('profiles')
    .insert({
      id: user.id,
      display_name: fallbackName,
      country: fallbackCountry,
    })
    .select('*')
    .single();

  if (insertError || !created) {
    // The account still works; the profile keeps its default values.
    return {
      displayName: fallbackName,
      country: fallbackCountry,
      dialect: 'en',
      privacy: {
        saveLocally: true,
        dataSaver: false,
        reduceMotion: false,
        autoDeleteDays: '90',
      },
    };
  }

  return mapProfile(created as ProfileRow);
}

export async function updateProfile(
  userId: string,
  patch: ProfilePatch
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('profiles')
    .upsert({ id: userId, ...profileRowToPatch(patch) }, { onConflict: 'id' });
  if (error) throw new Error(error.message);
}

function mapAudit(row: AuditRow): ContractAuditRecord {
  return {
    id: row.id,
    lender: row.lender,
    jur: toJurisdiction(row.jur),
    apr: Number(row.apr) || 0,
    tenor: row.tenor,
    score: Number(row.score) || 0,
    tier: (['LOW', 'MEDIUM', 'HIGH'].includes(row.tier)
      ? row.tier
      : 'LOW') as RiskTier,
    flags: row.flags,
    termsText: row.terms_text,
    permissions: row.permissions ?? { contacts: false, sms: false, photos: false },
    factors: row.factors ?? {
      costAndFees: 0,
      dataAndPermissions: 0,
      harassmentRisk: 0,
      tenorAndCoolingOff: 0,
    },
    flaggedClauses: Array.isArray(row.flagged_clauses) ? row.flagged_clauses : [],
    reasons: Array.isArray(row.reasons) ? row.reasons : [],
    verdictEnglish: row.verdict_english,
    verdictPidgin: row.verdict_pidgin,
    createdAt: row.created_at,
  };
}

export async function fetchAudits(userId: string): Promise<ContractAuditRecord[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('saved_audits')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => mapAudit(row as AuditRow));
}

export async function insertAudit(
  userId: string,
  record: ContractAuditRecord
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('saved_audits').insert({
    id: record.id,
    user_id: userId,
    lender: record.lender,
    jur: record.jur,
    apr: record.apr,
    tenor: record.tenor,
    score: record.score,
    tier: record.tier,
    flags: record.flags,
    terms_text: record.termsText,
    permissions: record.permissions,
    factors: record.factors,
    flagged_clauses: record.flaggedClauses,
    reasons: record.reasons,
    verdict_english: record.verdictEnglish,
    verdict_pidgin: record.verdictPidgin,
    created_at: record.createdAt,
  });
  if (error) throw new Error(error.message);
}

export async function deleteAllAudits(userId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('saved_audits')
    .delete()
    .eq('user_id', userId);
  if (error) throw new Error(error.message);
}

/** Remove saved checks older than the retention window. */
export async function pruneAudits(
  userId: string,
  cutoffIso: string
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('saved_audits')
    .delete()
    .eq('user_id', userId)
    .lt('created_at', cutoffIso);
  if (error) throw new Error(error.message);
}

function formatTimeAgo(iso: string): string {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return 'Just now';
  const seconds = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (seconds < 60) return 'Just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

function mapSignal(row: SignalRow, voted: boolean): CommunitySignal {
  return {
    id: row.id,
    title: row.title,
    country: (['NG', 'ZM', 'ZW'].includes(row.country)
      ? row.country
      : 'NG') as CountryCode,
    timeAgo: formatTimeAgo(row.created_at),
    quote: row.quote,
    votes: Number(row.votes) || 0,
    voted,
  };
}

export async function fetchSignals(
  userId: string
): Promise<CommunitySignal[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('community_signals')
    .select('*')
    .order('votes', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  const { data: voteRows } = await client
    .from('signal_votes')
    .select('signal_id')
    .eq('user_id', userId);

  const votedIds = new Set(
    ((voteRows ?? []) as { signal_id: string }[]).map((v) => v.signal_id)
  );

  return ((data ?? []) as SignalRow[]).map((row) =>
    mapSignal(row, votedIds.has(row.id))
  );
}

export async function insertSignal(
  userId: string,
  signal: { title: string; country: CountryCode; quote: string }
): Promise<CommunitySignal> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('community_signals')
    .insert({
      user_id: userId,
      title: signal.title,
      country: signal.country,
      quote: signal.quote,
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? 'Could not post the report.');
  }

  const row = data as SignalRow;
  // The author counts as the first "I saw this too" vote.
  const { data: votes } = await client.rpc('vote_signal', {
    p_signal_id: row.id,
  });

  return {
    ...mapSignal(row, true),
    votes: typeof votes === 'number' ? votes : row.votes + 1,
  };
}

/** Add one vote for this user and return the new total, or null if not signed in. */
export async function voteSignal(
  _userId: string,
  signalId: string
): Promise<number | null> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('vote_signal', {
    p_signal_id: signalId,
  });
  if (error) throw new Error(error.message);
  return typeof data === 'number' ? data : null;
}
