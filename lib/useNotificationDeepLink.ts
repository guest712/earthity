import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useRouter, type Href } from 'expo-router';

import { hrefFromNotificationData } from './notifications';

/**
 * Opens an existing in-app screen after a local notification tap
 * (foreground banner, background, or cold start).
 */
export function useNotificationDeepLink(enabled: boolean) {
  const router = useRouter();
  const handledRef = useRef<string | null>(null);
  const lastResponse = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!enabled) return;
    if (Platform.OS !== 'android' && Platform.OS !== 'ios') return;

    const openFromResponse = (response: Notifications.NotificationResponse | null | undefined) => {
      if (!response) return;
      if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;

      const key = `${response.notification.request.identifier}:${response.actionIdentifier}`;
      if (handledRef.current === key) return;
      handledRef.current = key;

      const href = hrefFromNotificationData(response.notification.request.content.data);
      router.push(href as Href);
      void Notifications.clearLastNotificationResponseAsync();
    };

    openFromResponse(lastResponse);

    const subscription = Notifications.addNotificationResponseReceivedListener(openFromResponse);
    return () => {
      subscription.remove();
    };
  }, [enabled, lastResponse, router]);
}
