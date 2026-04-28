import { createLogger } from './logger';

const log = createLogger('storage');

export type StorageArea = 'sync' | 'local' | 'session';

const area = (name: StorageArea): chrome.storage.StorageArea => chrome.storage[name];

export async function getItem<T = unknown>(
  key: string,
  scope: StorageArea = 'sync',
): Promise<T | null> {
  try {
    const result = await area(scope).get(key);
    return (result?.[key] as T | undefined) ?? null;
  } catch (err) {
    log.error(`getItem(${key})`, err);
    return null;
  }
}

export async function setItem<T>(key: string, value: T, scope: StorageArea = 'sync'): Promise<void> {
  try {
    await area(scope).set({ [key]: value });
  } catch (err) {
    log.error(`setItem(${key})`, err);
    throw err instanceof Error ? err : new Error(String(err));
  }
}

export async function removeItem(key: string, scope: StorageArea = 'sync'): Promise<void> {
  try {
    await area(scope).remove(key);
  } catch (err) {
    log.error(`removeItem(${key})`, err);
  }
}

export function watchItem<T>(
  key: string,
  scope: StorageArea,
  handler: (value: T | null) => void,
): () => void {
  const listener = (
    changes: { [k: string]: chrome.storage.StorageChange },
    areaName: chrome.storage.AreaName,
  ) => {
    if (areaName !== scope) return;
    const change = changes[key];
    if (change) handler((change.newValue as T | undefined) ?? null);
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}

export const STORAGE_KEYS = {
  authSession: 'sc.authSession',
  defaultFolderId: 'sc.defaultFolderId',
  recentTags: 'sc.recentTags',
} as const;
