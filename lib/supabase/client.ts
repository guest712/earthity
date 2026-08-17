import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

export function isSupabaseExplicitlyDisabled(): boolean {
  const value =
    process.env.EXPO_PUBLIC_SUPABASE_DISABLED?.trim().toLowerCase() ?? '';
  return value === '1' || value === 'true' || value === 'yes';
}

function readSupabaseEnv(): { url: string; anonKey: string } | null {
  if (isSupabaseExplicitlyDisabled()) return null;
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, '') ?? '';
  const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

let client: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return readSupabaseEnv() != null;
}

/** Dev-only label: project ref from Supabase URL (e.g. `abcdxyz`). */
export function getSupabaseProjectLabel(): string | null {
  const env = readSupabaseEnv();
  if (!env) return null;
  try {
    const host = new URL(env.url).hostname;
    return host.split('.')[0] ?? host;
  } catch {
    return env.url;
  }
}

export function getSupabase(): SupabaseClient {
  if (client) return client;
  const env = readSupabaseEnv();
  if (!env) {
    throw new Error('missing_supabase_env');
  }
  client = createClient(env.url, env.anonKey, {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      // Query ?code= survives Android intents; #access_token hash often does not.
      flowType: 'pkce',
    },
    // Pin @supabase/supabase-js@2.105.4: ≥2.106 dynamic-imports @opentelemetry/api → Hermes export fails.
    // After bump, add: tracePropagation: { enabled: false }
  });
  return client;
}
