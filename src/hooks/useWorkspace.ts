import { useEffect, useState } from 'react';
import type {
  CommunitySignal,
  ContractAuditRecord,
  Dialect,
  JurisdictionCode,
  PrivacySettings,
  UserSession,
} from '../types/loanguard';
import {
  INITIAL_AUDIT_RECORDS,
  INITIAL_COMMUNITY_SIGNALS,
  runDeterministicAudit,
} from '../data/seedData';
import { readStorage, STORAGE_KEYS, writeStorage } from '../lib/storage/localStore';
import {
  deleteAllAudits,
  ensureProfile,
  fetchAudits,
  fetchSignals,
  insertAudit,
  insertSignal,
  pruneAudits,
  voteSignal,
  type ProfilePatch,
} from '../lib/supabase/db';

const DEFAULT_PRIVACY: PrivacySettings = {
  saveLocally: true,
  dataSaver: false,
  reduceMotion: false,
  autoDeleteDays: '90',
};

interface LocalProfile {
  country: JurisdictionCode;
  dialect: Dialect;
}

const DEFAULT_LOCAL_PROFILE: LocalProfile = {
  country: 'NG FCCPC',
  dialect: 'en',
};

function loadList<T>(key: string, fallback: T[]): T[] {
  const saved = readStorage<unknown>(key, null);
  return Array.isArray(saved) ? (saved as T[]) : fallback;
}

function filterByRetention(
  records: ContractAuditRecord[],
  retentionDays: PrivacySettings['autoDeleteDays']
): ContractAuditRecord[] {
  if (retentionDays === 'never') return records;

  const cutoff = Date.now() - Number(retentionDays) * 86_400_000;
  return records.filter((record) => {
    const savedAt = Date.parse(record.createdAt);
    return Number.isNaN(savedAt) || savedAt >= cutoff;
  });
}

function loadLocalAudits(
  retentionDays: PrivacySettings['autoDeleteDays']
): ContractAuditRecord[] {
  return filterByRetention(
    loadList<ContractAuditRecord>(STORAGE_KEYS.audits, INITIAL_AUDIT_RECORDS),
    retentionDays
  );
}

/**
 * Workspace data for the signed-in session.
 *
 * Remote accounts (Supabase) load and save through `lib/supabase/db.ts`.
 * Guest and local demo sessions keep data in the browser.
 */
export function useWorkspace(
  session: UserSession,
  updateProfile: (patch: ProfilePatch) => Promise<void>
) {
  const isRemote = session.provider === 'supabase' && Boolean(session.userId);

  const [privacy, setPrivacy] = useState<PrivacySettings>(() =>
    readStorage<PrivacySettings>(STORAGE_KEYS.privacy, DEFAULT_PRIVACY)
  );

  // Local demo mode: market and verdict language survive a reload.
  const [localProfile] = useState<LocalProfile>(() =>
    readStorage<LocalProfile>(STORAGE_KEYS.profile, {
      ...DEFAULT_LOCAL_PROFILE,
      country: session.country || DEFAULT_LOCAL_PROFILE.country,
    })
  );
  const [defaultJurisdiction, setDefaultJurisdiction] = useState<JurisdictionCode>(
    () => localProfile.country || 'NG FCCPC'
  );
  const [defaultDialect, setDefaultDialect] = useState<Dialect>(() =>
    localProfile.dialect === 'pg' ? 'pg' : 'en'
  );

  const [auditRecords, setAuditRecords] = useState<ContractAuditRecord[]>(() =>
    loadLocalAudits(
      readStorage<PrivacySettings>(STORAGE_KEYS.privacy, DEFAULT_PRIVACY)
        .autoDeleteDays
    )
  );
  const [signals, setSignals] = useState<CommunitySignal[]>(() =>
    loadList<CommunitySignal>(STORAGE_KEYS.signals, INITIAL_COMMUNITY_SIGNALS)
  );

  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);

  const [analyzerPrefill, setAnalyzerPrefill] =
    useState<ContractAuditRecord | null>(null);
  const [complaintPrefill, setComplaintPrefill] = useState<{
    lender: string;
    jur: JurisdictionCode;
    notes: string;
  } | null>(null);

  /* ---------------------- Display preferences ---------------------- */

  useEffect(() => {
    document.documentElement.classList.toggle('data-saver', privacy.dataSaver);
  }, [privacy.dataSaver]);

  useEffect(() => {
    document.documentElement.classList.toggle(
      'reduce-motion',
      privacy.reduceMotion
    );
  }, [privacy.reduceMotion]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.privacy, privacy);
  }, [privacy]);

  // Market and verdict language are stored online for accounts, and in the
  // browser for guest and local demo sessions.
  useEffect(() => {
    if (isRemote) return;
    const next: LocalProfile = {
      country: defaultJurisdiction,
      dialect: defaultDialect,
    };
    writeStorage(STORAGE_KEYS.profile, next);
  }, [isRemote, defaultJurisdiction, defaultDialect]);

  // Browser data is used only for guest and local demo sessions.
  useEffect(() => {
    if (isRemote) return;
    if (privacy.saveLocally) {
      writeStorage(STORAGE_KEYS.audits, auditRecords);
      writeStorage(STORAGE_KEYS.signals, signals);
    } else {
      writeStorage(STORAGE_KEYS.audits, []);
    }
  }, [isRemote, privacy.saveLocally, auditRecords, signals]);

  /* ----------------------- Load for the session -------------------- */

  useEffect(() => {
    let cancelled = false;

    if (!isRemote || !session.userId) {
      const storedPrivacy = readStorage<PrivacySettings>(
        STORAGE_KEYS.privacy,
        DEFAULT_PRIVACY
      );
      setAuditRecords(loadLocalAudits(storedPrivacy.autoDeleteDays));
      setSignals(
        loadList<CommunitySignal>(STORAGE_KEYS.signals, INITIAL_COMMUNITY_SIGNALS)
      );
      setDataLoading(false);
      setDataError(null);
      return;
    }

    const userId = session.userId;
    const email = session.email;
    setDataLoading(true);
    setDataError(null);

    (async () => {
      try {
        const [profile, audits, remoteSignals] = await Promise.all([
          ensureProfile({ id: userId, email }).catch(() => null),
          fetchAudits(userId),
          fetchSignals(userId),
        ]);
        if (cancelled) return;

        if (profile) {
          setPrivacy(profile.privacy);
          setDefaultJurisdiction(profile.country);
          setDefaultDialect(profile.dialect);
        }

        const retention = profile?.privacy.autoDeleteDays ?? '90';
        const visibleAudits = filterByRetention(audits, retention);
        if (retention !== 'never' && visibleAudits.length !== audits.length) {
          const cutoff = new Date(
            Date.now() - Number(retention) * 86_400_000
          ).toISOString();
          void pruneAudits(userId, cutoff).catch(() => undefined);
        }

        setAuditRecords(visibleAudits);
        setSignals(remoteSignals);
      } catch (err: unknown) {
        if (!cancelled) {
          setDataError(
            err instanceof Error
              ? `Could not load your saved data: ${err.message}`
              : 'Could not load your saved data. Check your connection and reload.'
          );
        }
      } finally {
        if (!cancelled) setDataLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isRemote, session.userId, session.email]);

  /* ---------------------------- Handlers --------------------------- */

  const persistProfile = (patch: ProfilePatch) => {
    if (!isRemote) return;
    setProfileNotice(null);
    updateProfile(patch).catch(() => {
      setProfileNotice(
        'Could not save that preference online. It applies for this session only.'
      );
    });
  };

  const handleUpdatePrivacy = (next: PrivacySettings) => {
    setPrivacy(next);
    persistProfile({ privacy: next });
  };

  const handleChangeJurisdiction = (jur: JurisdictionCode) => {
    setDefaultJurisdiction(jur);
    persistProfile({ country: jur });
  };

  const handleChangeDialect = (dialect: Dialect) => {
    setDefaultDialect(dialect);
    persistProfile({ dialect });
  };

  const handleSaveAudit = async (record: ContractAuditRecord) => {
    setAuditRecords((prev) => [record, ...prev]);
    if (isRemote && session.userId) {
      try {
        await insertAudit(session.userId, record);
      } catch (err: unknown) {
        setAuditRecords((prev) => prev.filter((r) => r.id !== record.id));
        throw new Error(
          err instanceof Error
            ? `Could not save to your ledger: ${err.message}`
            : 'Could not save to your ledger. Check your connection.'
        );
      }
    }
  };

  const handleClearHistory = async () => {
    if (isRemote && session.userId) {
      await deleteAllAudits(session.userId);
    }
    setAuditRecords([]);
  };

  const handleInspectInAnalyzer = (record: ContractAuditRecord) => {
    setAnalyzerPrefill(record);
  };

  const buildRescanPrefill = (payload: {
    lender: string;
    jur: JurisdictionCode;
    termsText: string;
  }): ContractAuditRecord => {
    const computed = runDeterministicAudit({
      lender: payload.lender,
      jur: payload.jur,
      strictness: 'balanced',
      termsText: payload.termsText,
      permissions: {
        contacts: /contacts/i.test(payload.termsText),
        sms: /sms/i.test(payload.termsText),
        photos: false,
      },
    });
    return {
      ...computed,
      id: `rescan-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
  };

  const handleVoteSignal = (id: string) => {
    const target = signals.find((s) => s.id === id);
    if (!target || target.voted) return;

    setSignals((prev) =>
      prev.map((s) => (s.id === id ? { ...s, votes: s.votes + 1, voted: true } : s))
    );

    if (isRemote && session.userId) {
      voteSignal(session.userId, id)
        .then((total) => {
          if (typeof total === 'number') {
            setSignals((prev) =>
              prev.map((s) => (s.id === id ? { ...s, votes: total } : s))
            );
          }
        })
        .catch(() => {
          setSignals((prev) =>
            prev.map((s) =>
              s.id === id
                ? { ...s, votes: target.votes, voted: target.voted }
                : s
            )
          );
        });
    }
  };

  const handleAddSignal = async (
    signal: Omit<CommunitySignal, 'id' | 'timeAgo' | 'votes'>
  ) => {
    if (isRemote && session.userId) {
      const created = await insertSignal(session.userId, signal);
      setSignals((prev) => [created, ...prev]);
      return;
    }
    setSignals((prev) => [
      {
        ...signal,
        id: `sig-${Date.now()}`,
        timeAgo: 'Just now',
        votes: 1,
        voted: true,
      },
      ...prev,
    ]);
  };

  return {
    isRemote,
    privacy,
    defaultJurisdiction,
    defaultDialect,
    auditRecords,
    signals,
    dataLoading,
    dataError,
    dismissDataError: () => setDataError(null),
    profileNotice,
    dismissProfileNotice: () => setProfileNotice(null),
    analyzerPrefill,
    setAnalyzerPrefill,
    complaintPrefill,
    setComplaintPrefill,
    updatePrivacy: handleUpdatePrivacy,
    changeJurisdiction: handleChangeJurisdiction,
    changeDialect: handleChangeDialect,
    saveAudit: handleSaveAudit,
    clearHistory: handleClearHistory,
    inspectInAnalyzer: handleInspectInAnalyzer,
    rescanLender: buildRescanPrefill,
    voteSignal: handleVoteSignal,
    addSignal: handleAddSignal,
  };
}

export type Workspace = ReturnType<typeof useWorkspace>;
