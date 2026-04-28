import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { STORAGE_KEYS } from './chromeStorage';
import { createLogger } from './logger';

const log = createLogger('supabase');

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

const ENV_OK = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
if (!ENV_OK) {
  log.error(
    'Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY at build time. Ensure .env is at the monorepo root and rebuild the extension.',
  );
}

/**
 * chrome.storage.sync-backed adapter so the auth session follows the user
 * across browsers signed into the same Chrome profile.
 */
const chromeStorageAdapter = {
  async getItem(key: string): Promise<string | null> {
    const result = await chrome.storage.sync.get(key);
    return (result?.[key] as string | undefined) ?? null;
  },
  async setItem(key: string, value: string): Promise<void> {
    await chrome.storage.sync.set({ [key]: value });
  },
  async removeItem(key: string): Promise<void> {
    await chrome.storage.sync.remove(key);
  },
};

let client: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return ENV_OK;
}

export function getSupabase(): SupabaseClient {
  if (client) return client;
  if (!ENV_OK) {
    throw new Error(
      'Supabase env vars are missing. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY at the monorepo root.',
    );
  }
  client = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
    auth: {
      storage: chromeStorageAdapter,
      storageKey: STORAGE_KEYS.authSession,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      flowType: 'pkce',
    },
    global: {
      headers: { 'x-client-info': 'screencapture-extension/0.1.0' },
    },
  });
  return client;
}

export async function getCurrentSession(): Promise<Session | null> {
  const { data, error } = await getSupabase().auth.getSession();
  if (error) {
    log.error('getSession', error);
    return null;
  }
  return data.session;
}
