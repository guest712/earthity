import * as Linking from 'expo-linking';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { getAuthRedirectUrl } from './authRedirect';
import { AuthError, mapSupabaseAuthError } from './authErrors';
import { createSessionFromUrl } from './createSessionFromUrl';
import { getSupabaseSessionWithTimeout } from './supabaseSession';
import { clearCloudSyncUserBinding, resetCloudSyncSession } from '../supabase/cloudSave';
import { clearLocalGameSave } from '../storage/storage';
import {
  getSupabase,
  isSupabaseConfigured,
  isSupabaseExplicitlyDisabled,
} from '../supabase/client';

export type SignUpResult = 'signed_in' | 'confirmation_email_sent';

type AuthContextValue = {
  accessToken: string | null;
  /** True when logged in or in __DEV__ offline guest mode (local save only). */
  isAppUnlocked: boolean;
  isHydrating: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  /** __DEV__ only — skip Supabase, play with AsyncStorage save on device. */
  enterDevOfflinePlay: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForPersistedSession(
  supabase: ReturnType<typeof getSupabase>,
  expectedToken: string
): Promise<boolean> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.access_token === expectedToken) return true;
    if (attempt < 5) await sleep(100 * (attempt + 1));
  }
  return false;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [devOfflinePlay, setDevOfflinePlay] = useState(false);
  const [isHydrating, setIsHydrating] = useState(true);
  const signInInProgressRef = useRef(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setIsHydrating(false);
      return;
    }

    let cancelled = false;
    let hydrated = false;
    const supabase = getSupabase();

    const finishHydrating = (token: string | null | undefined) => {
      if (cancelled || hydrated) return;
      hydrated = true;
      if (token) setAccessToken(token);
      setIsHydrating(false);
    };

    void getSupabaseSessionWithTimeout(supabase).then((session) => {
      finishHydrating(session?.access_token ?? null);
    });

    const authReadyFallbackMs = 8000;
    const fallbackTimer = setTimeout(() => {
      if (__DEV__) console.warn('[auth] hydrate fallback — continuing without Supabase');
      finishHydrating(undefined);
    }, authReadyFallbackMs);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (__DEV__) {
        console.log('[auth] state', event, session?.user?.email ?? 'no-user');
      }
      if (signInInProgressRef.current && !session?.access_token) {
        return;
      }
      if (!hydrated) {
        finishHydrating(session?.access_token ?? null);
      } else {
        setAccessToken(session?.access_token ?? null);
      }
    });

    return () => {
      cancelled = true;
      clearTimeout(fallbackTimer);
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    const handleUrl = async (url: string | null) => {
      if (!url) return;
      try {
        const ok = await createSessionFromUrl(url);
        if (!ok) return;
        const {
          data: { session },
        } = await getSupabase().auth.getSession();
        setAccessToken(session?.access_token ?? null);
      } catch (e) {
        if (__DEV__) console.warn('[auth] deep link session failed', e);
      }
    };

    void Linking.getInitialURL().then(handleUrl);
    const sub = Linking.addEventListener('url', ({ url }) => {
      void handleUrl(url);
    });
    return () => sub.remove();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!isSupabaseConfigured()) {
      throw new AuthError('missing_supabase_env');
    }
    const supabase = getSupabase();
    const normalizedEmail = email.trim().toLowerCase();

    signInInProgressRef.current = true;
    try {
      const timeoutMs = 20_000;
      let timeoutId: ReturnType<typeof setTimeout> | undefined;
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(
          () => reject(new AuthError('network', 'sign_in_timeout')),
          timeoutMs
        );
      });

      let data: Awaited<ReturnType<typeof supabase.auth.signInWithPassword>>['data'];
      let error: Awaited<ReturnType<typeof supabase.auth.signInWithPassword>>['error'];
      try {
        ({ data, error } = await Promise.race([
          supabase.auth.signInWithPassword({
            email: normalizedEmail,
            password,
          }),
          timeoutPromise,
        ]));
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }

      if (error) throw mapSupabaseAuthError(error);
      const token = data.session?.access_token;
      if (!token) {
        if (__DEV__) console.warn('[auth] signIn: no session in response');
        throw new AuthError('unknown', 'No session returned');
      }

      const persisted = await waitForPersistedSession(supabase, token);
      if (!persisted) {
        if (__DEV__) console.warn('[auth] signIn: session not persisted to storage');
        throw new AuthError('unknown', 'Session not persisted (AsyncStorage?)');
      }

      if (__DEV__) console.log('[auth] signIn ok', normalizedEmail);
      setAccessToken(token);
    } finally {
      signInInProgressRef.current = false;
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string): Promise<SignUpResult> => {
    if (!isSupabaseConfigured()) {
      throw new AuthError('missing_supabase_env');
    }
    const supabase = getSupabase();
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { emailRedirectTo: getAuthRedirectUrl() },
    });
    if (error) throw mapSupabaseAuthError(error);
    if (data.session?.access_token) {
      setAccessToken(data.session.access_token);
      return 'signed_in';
    }
    return 'confirmation_email_sent';
  }, []);

  const signOut = useCallback(async () => {
    resetCloudSyncSession();
    await clearLocalGameSave();
    await clearCloudSyncUserBinding();
    if (isSupabaseConfigured()) {
      await getSupabase().auth.signOut();
    }
    setAccessToken(null);
    setDevOfflinePlay(false);
  }, []);

  const enterDevOfflinePlay = useCallback(() => {
    if (!__DEV__) return;
    resetCloudSyncSession();
    setDevOfflinePlay(true);
    setAccessToken(null);
    if (__DEV__) console.log('[auth] dev offline play — local save only, no cloud');
  }, []);

  const isAppUnlocked =
    Boolean(accessToken) ||
    (__DEV__ && (devOfflinePlay || isSupabaseExplicitlyDisabled()));

  const value = useMemo(
    () => ({
      accessToken,
      isAppUnlocked,
      isHydrating,
      signIn,
      signUp,
      signOut,
      enterDevOfflinePlay,
    }),
    [accessToken, enterDevOfflinePlay, isAppUnlocked, isHydrating, signIn, signUp, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
