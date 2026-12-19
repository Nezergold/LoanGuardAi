/** Browser storage helpers used by local demo mode and guest preferences. */

export const STORAGE_KEYS = {
  session: 'lg_session',
  privacy: 'lg_privacy',
  profile: 'lg_profile',
  audits: 'lg_audits',
  signals: 'lg_signals',
} as const;

/** Read JSON from local storage, and fall back to a default value. */
export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage can be blocked or full; the app keeps working in memory
  }
}

export function clearStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
}
