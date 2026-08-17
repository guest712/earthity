import { useAuth } from '@/lib/auth/AuthContext';
import {
  createSessionFromAuthParams,
  createSessionFromUrl,
} from '@/lib/auth/createSessionFromUrl';
import { useTranslation } from '@/lib/i18n/useTranslation';
import { useURL } from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type AuthParamValue = string | string[] | undefined;

function firstAuthParam(value: AuthParamValue): string | undefined {
  return typeof value === 'string'
    ? value
    : Array.isArray(value)
      ? value[0]
      : undefined;
}

/** Opened by confirm-email deep link (`earthity://auth/callback?code=…`). */
export default function AuthCallbackScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const url = useURL();
  const { accessToken, isHydrating } = useAuth();
  const params = useLocalSearchParams<{
    code?: string | string[];
    access_token?: string | string[];
    refresh_token?: string | string[];
    error?: string | string[];
    error_description?: string | string[];
  }>();

  const [failed, setFailed] = useState(false);
  const handledRef = useRef(false);
  const {
    code,
    access_token,
    refresh_token,
    error,
    error_description,
  } = params;

  const authParams = useMemo(
    () => ({
      code: firstAuthParam(code),
      access_token: firstAuthParam(access_token),
      refresh_token: firstAuthParam(refresh_token),
      error: firstAuthParam(error),
      error_description: firstAuthParam(error_description),
    }),
    [code, access_token, refresh_token, error, error_description]
  );

  useEffect(() => {
    if (accessToken) {
      router.replace('/');
    }
  }, [accessToken, router]);

  useEffect(() => {
    if (isHydrating || handledRef.current || accessToken) return;

    const run = async () => {
      handledRef.current = true;
      try {
        const fromRouter = await createSessionFromAuthParams(authParams);
        if (fromRouter) return;

        if (url) {
          const fromUrl = await createSessionFromUrl(url);
          if (fromUrl) return;
        }

        setFailed(true);
      } catch (e) {
        if (__DEV__) console.warn('[auth/callback]', e);
        setFailed(true);
      }
    };

    void run();
  }, [isHydrating, accessToken, url, authParams]);

  useEffect(() => {
    if (accessToken || failed) return;
    const timer = setTimeout(() => setFailed(true), 15000);
    return () => clearTimeout(timer);
  }, [accessToken, failed]);

  if (failed) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.inner}>
          <Text style={styles.errorTitle}>{t.authCallbackFailedTitle}</Text>
          <Text style={styles.errorMessage}>{t.authCallbackFailedMessage}</Text>
          <Pressable style={styles.button} onPress={() => router.replace('/login')}>
            <Text style={styles.buttonLabel}>{t.authSignIn}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.inner}>
        <ActivityIndicator size="large" color="#5aad6a" />
        <Text style={styles.label}>{t.authSigningIn}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#071C1C' },
  inner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingHorizontal: 28,
  },
  label: { color: '#e8f0e8', fontSize: 16 },
  errorTitle: { color: '#f0a0a0', fontSize: 18, fontWeight: '700', textAlign: 'center' },
  errorMessage: { color: '#c8d8c8', fontSize: 15, textAlign: 'center', lineHeight: 22 },
  button: {
    marginTop: 8,
    backgroundColor: '#5aad6a',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 12,
  },
  buttonLabel: { fontSize: 17, fontWeight: '700', color: '#0c120c' },
});
