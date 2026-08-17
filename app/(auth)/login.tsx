import { AuthError } from '@/lib/auth/authErrors';
import { useAuth } from '@/lib/auth/AuthContext';
import { getSupabaseProjectLabel, isSupabaseConfigured } from '@/lib/supabase/client';
import { useTranslation } from '@/lib/i18n/useTranslation';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/theme';
import { router } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type AuthMode = 'sign_in' | 'sign_up';

export default function LoginScreen() {
  const { t } = useTranslation();
  const { signIn, signUp, enterDevOfflinePlay } = useAuth();
  const colorScheme = useColorScheme();
  const palette = Colors[colorScheme ?? 'light'];

  const [mode, setMode] = useState<AuthMode>('sign_in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [devErrorDetail, setDevErrorDetail] = useState<string | null>(null);
  const [checkEmailSent, setCheckEmailSent] = useState(false);

  const onSubmit = useCallback(async () => {
    setErrorKey(null);
    setDevErrorDetail(null);
    setCheckEmailSent(false);
    const trimmed = email.trim();
    if (!EMAIL_RE.test(trimmed)) {
      setErrorKey('invalid_email');
      return;
    }
    if (password.length < 6) {
      setErrorKey('short_password');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'sign_up') {
        const result = await signUp(trimmed, password);
        if (result === 'confirmation_email_sent') {
          setCheckEmailSent(true);
        } else {
          router.replace('/');
        }
      } else {
        await signIn(trimmed, password);
        router.replace('/');
      }
    } catch (e) {
      if (__DEV__) console.warn('[login] submit failed', e);
      if (e instanceof AuthError) {
        if (e.code === 'missing_supabase_env') {
          setErrorKey('missing_api');
        } else if (e.code === 'bad_credentials') {
          setErrorKey('bad_credentials');
        } else if (e.code === 'email_not_confirmed') {
          setErrorKey('email_not_confirmed');
        } else if (e.code === 'email_taken') {
          setErrorKey('email_taken');
        } else if (e.code === 'network') {
          setErrorKey('network');
        } else {
          setErrorKey('unknown');
        }
        if (__DEV__) {
          setDevErrorDetail(
            e.message && e.message !== e.code ? `${e.code}: ${e.message}` : e.code
          );
        } else {
          setDevErrorDetail(null);
        }
      } else {
        setErrorKey('network');
        setDevErrorDetail(e instanceof Error ? e.message : null);
      }
    } finally {
      setSubmitting(false);
    }
  }, [email, password, mode, signIn, signUp]);

  const errorText =
    errorKey === 'invalid_email'
      ? t.authErrorInvalidEmail
      : errorKey === 'short_password'
        ? t.authErrorShortPassword
        : errorKey === 'missing_api'
          ? t.authErrorMissingApiUrl
          : errorKey === 'bad_credentials'
            ? t.authErrorBadCredentials
            : errorKey === 'email_not_confirmed'
              ? t.authErrorEmailNotConfirmed
              : errorKey === 'email_taken'
                ? t.authErrorEmailTaken
                : errorKey === 'network'
                  ? t.authErrorNetwork
                  : errorKey
                    ? t.authErrorUnknown
                    : null;

  const isSignUp = mode === 'sign_up';
  const devProjectLabel = __DEV__ ? getSupabaseProjectLabel() : null;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <View style={styles.inner}>
          <Text style={[styles.title, { color: palette.text }]}>{t.authTitle}</Text>
          <Text style={[styles.subtitle, { color: palette.icon }]}>{t.authSubtitle}</Text>
          {__DEV__ && isSupabaseConfigured() && devProjectLabel ? (
            <Text style={styles.devProject}>dev → {devProjectLabel}</Text>
          ) : null}

          <Text style={[styles.label, { color: palette.text }]}>{t.authEmailLabel}</Text>
          <TextInput
            style={[styles.input, { color: palette.text, borderColor: palette.icon }]}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
            value={email}
            onChangeText={setEmail}
            editable={!submitting}
          />

          <Text style={[styles.label, { color: palette.text }]}>{t.authPasswordLabel}</Text>
          <TextInput
            style={[styles.input, { color: palette.text, borderColor: palette.icon }]}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            importantForAutofill="no"
            textContentType={Platform.OS === 'ios' ? 'password' : 'none'}
            value={password}
            onChangeText={setPassword}
            editable={!submitting}
          />

          {checkEmailSent ? (
            <View style={styles.successBox}>
              <Text style={styles.successTitle}>{t.authCheckEmailTitle}</Text>
              <Text style={[styles.successMessage, { color: palette.icon }]}>
                {t.authCheckEmailMessage}
              </Text>
            </View>
          ) : null}

          {errorText ? <Text style={styles.error}>{errorText}</Text> : null}
          {__DEV__ && devErrorDetail ? (
            <Text style={styles.devError}>{devErrorDetail}</Text>
          ) : null}

          <Pressable
            style={[styles.button, { opacity: submitting ? 0.6 : 1 }]}
            onPress={() => void onSubmit()}
            disabled={submitting}
          >
            {submitting ? (
              <View style={styles.buttonBusy}>
                <ActivityIndicator color="#0c120c" />
                <Text style={styles.buttonLabel}>
                  {isSignUp ? t.authSigningUp : t.authSigningIn}
                </Text>
              </View>
            ) : (
              <Text style={styles.buttonLabel}>{isSignUp ? t.authSignUp : t.authSignIn}</Text>
            )}
          </Pressable>

          <Pressable
            style={styles.switchMode}
            onPress={() => {
              setErrorKey(null);
              setDevErrorDetail(null);
              setCheckEmailSent(false);
              setMode((prev) => (prev === 'sign_in' ? 'sign_up' : 'sign_in'));
            }}
            disabled={submitting}
          >
            <Text style={[styles.switchModeText, { color: palette.icon }]}>
              {isSignUp ? t.authSwitchToSignIn : t.authSwitchToSignUp}
            </Text>
          </Pressable>

          {__DEV__ ? (
            <Pressable
              style={styles.devOfflineButton}
              onPress={() => {
                enterDevOfflinePlay();
                router.replace('/');
              }}
              disabled={submitting}
            >
              <Text style={styles.devOfflineLabel}>DEV: играть офлайн (локальный сейв)</Text>
              <Text style={styles.devOfflineHint}>Без Supabase — вход и облако недоступны</Text>
            </Pressable>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  inner: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 32,
    justifyContent: 'center',
  },
  title: { fontSize: 28, fontWeight: '700', textAlign: 'center' },
  subtitle: { fontSize: 15, textAlign: 'center', marginTop: 10, marginBottom: 28 },
  devProject: {
    fontSize: 11,
    textAlign: 'center',
    color: 'rgba(90, 173, 106, 0.85)',
    marginTop: -18,
    marginBottom: 20,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 12 : 10,
    marginBottom: 16,
    fontSize: 16,
  },
  error: {
    color: '#c44',
    textAlign: 'center',
    marginBottom: 14,
    fontSize: 14,
  },
  devError: {
    color: 'rgba(255,180,180,0.85)',
    textAlign: 'center',
    marginBottom: 14,
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  successBox: {
    backgroundColor: 'rgba(90, 173, 106, 0.15)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
  },
  successTitle: {
    color: '#3d8f4d',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  successMessage: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  button: {
    backgroundColor: '#5aad6a',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonBusy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  buttonLabel: { fontSize: 17, fontWeight: '700', color: '#0c120c' },
  switchMode: {
    marginTop: 18,
    alignItems: 'center',
    paddingVertical: 8,
  },
  switchModeText: {
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  devOfflineButton: {
    marginTop: 28,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(90, 173, 106, 0.45)',
    backgroundColor: 'rgba(90, 173, 106, 0.08)',
    alignItems: 'center',
  },
  devOfflineLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#5aad6a',
    textAlign: 'center',
  },
  devOfflineHint: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.45)',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 16,
  },
});
