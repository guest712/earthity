import { useEffect } from 'react';
import { Platform } from 'react-native';

import { ensureAndroidNotificationChannel } from '../notifications';

/** Android channel only — does not prompt. Permission is requested when a reminder is scheduled. */
export function useRequestNotificationsOnMount() {
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    void ensureAndroidNotificationChannel();
  }, []);
}
