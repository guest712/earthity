import type { Session, SupabaseClient } from '@supabase/supabase-js';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type SessionResult = Awaited<ReturnType<SupabaseClient['auth']['getSession']>>;

/**
 * getSession() can hang when Supabase is paused/unreachable (token refresh).
 * Treat timeout as "no session" for bootstrap — UI must not block forever.
 */
export async function getSupabaseSessionWithTimeout(
  supabase: SupabaseClient,
  timeoutMs = 6000
): Promise<Session | null> {
  try {
    const result: SessionResult | 'timedOut' = await Promise.race([
      supabase.auth.getSession(),
      sleep(timeoutMs).then(() => 'timedOut' as const),
    ]);
    if (result === 'timedOut') {
      if (__DEV__) console.warn('[auth] getSession timed out (Supabase unreachable?)');
      return null;
    }
    return result.data.session ?? null;
  } catch (e) {
    if (__DEV__) console.warn('[auth] getSession failed', e);
    return null;
  }
}

export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  label: string
): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error(`${label}_timeout`)), timeoutMs);
      }),
    ]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}
