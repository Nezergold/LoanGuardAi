import { useEffect, useState } from 'react';
import { readStorage, writeStorage } from '../lib/storage/localStore';

/** State that is saved to local storage on every change. */
export function usePersistentState<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => readStorage(key, fallback));

  useEffect(() => {
    writeStorage(key, value);
  }, [key, value]);

  return [value, setValue] as const;
}
