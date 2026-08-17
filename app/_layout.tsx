import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import type { Href } from 'expo-router';
import { Stack, useRootNavigationState, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useRef } from 'react';
import { LogBox, View } from 'react-native';
import 'react-native-reanimated';

import '@/lib/dev/suppressExglConsoleNoise';
import EarthityLoadingLoop from '@/components/loading/EarthityLoadingLoop';
import AppDialogHost from '@/components/ui/AppDialogHost';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { AuthProvider, useAuth } from '@/lib/auth/AuthContext';
import { useNotificationDeepLink } from '@/lib/useNotificationDeepLink';
import { LanguageProvider } from '@/lib/i18n/LanguageContext';
import { DevToolsHostProvider } from '@/lib/dev/DevToolsHostContext';

if (__DEV__) {
  LogBox.ignoreLogs([
    /Unable to activate keep awake/i,
    /EXGL: gl\.pixelStorei\(\)/i,
  ]);

  const errorUtils = (global as unknown as {
    ErrorUtils?: {
      getGlobalHandler: () => (e: Error, fatal?: boolean) => void;
      setGlobalHandler: (h: (e: Error, fatal?: boolean) => void) => void;
    };
  }).ErrorUtils;
  if (errorUtils) {
    const prevHandler = errorUtils.getGlobalHandler();
    errorUtils.setGlobalHandler((error: Error, isFatal?: boolean) => {
      if (error?.message?.includes('Unable to activate keep awake')) return;
      prevHandler(error, isFatal);
    });
  }
}

SplashScreen.preventAutoHideAsync().catch(() => {});

export const unstable_settings = {
  anchor: '(app)/(tabs)',
};

function RootStackNav() {
  const { accessToken, isAppUnlocked, isHydrating } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const navState = useRootNavigationState();
  const lastRedirectRef = useRef<string | null>(null);
  useNotificationDeepLink(isAppUnlocked && !isHydrating);
  const handleRootLayout = useCallback(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  useEffect(() => {
    if (isHydrating || !navState?.key) return;
    const root = String(segments[0] ?? '');
    const sub = String(segments[1] ?? '');
    const inAuth = root === '(auth)' || root === 'login';
    const inAuthCallback = root === 'auth' && sub === 'callback';

    if (__DEV__) {
      console.log('[auth] route guard', {
        hasToken: Boolean(accessToken),
        devOffline: isAppUnlocked && !accessToken,
        root,
        sub,
        inAuth,
      });
    }

    if (!isAppUnlocked && !inAuth && !inAuthCallback) {
      if (lastRedirectRef.current !== 'login') {
        lastRedirectRef.current = 'login';
        router.replace('/login' as Href);
      }
    } else if (isAppUnlocked && accessToken && (inAuth || inAuthCallback)) {
      if (lastRedirectRef.current !== 'app') {
        lastRedirectRef.current = 'app';
        router.replace('/' as Href);
      }
    } else {
      lastRedirectRef.current = null;
    }
  }, [accessToken, isAppUnlocked, segments, isHydrating, navState?.key, router]);

  return (
    <View style={{ flex: 1, backgroundColor: '#071c1c' }} onLayout={handleRootLayout}>
      <Stack initialRouteName="(auth)" screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(app)" />
        <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
      </Stack>
      {isHydrating ? <EarthityLoadingLoop fullScreen label="Пробуждаем мир…" /> : null}
    </View>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <LanguageProvider>
        <DevToolsHostProvider>
          <AuthProvider>
            <RootStackNav />
          </AuthProvider>
          <AppDialogHost />
        </DevToolsHostProvider>
      </LanguageProvider>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
