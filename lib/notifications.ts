import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Creature, LanguageCode } from './shared/types';
import { formatTemplate } from './i18n/formatTemplate';
import { LANGS } from './i18n/i18n';

/** Deep-link targets that exist as Expo Router screens. */
export type NotificationHref = '/' | '/daily';

export const NOTIFICATION_HREF = {
  map: '/' as const,
  daily: '/daily' as const,
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const NOTIFICATION_IDS = {
  homeQuest: (questId: number) => `home-quest-${questId}`,
  streak: 'streak-reminder',
  daily: 'daily-reminder',
  creature: (creatureId: string) => `creature-${creatureId}`,
} as const;

export const ANDROID_CHANNEL_ID = 'earthity-default';

function notificationsSupported(): boolean {
  return Platform.OS === 'android' || Platform.OS === 'ios';
}

export async function ensureAndroidNotificationChannel() {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'Earthity',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 120, 80, 120],
      lightColor: '#5aad6a',
    });
  } catch (error) {
    console.warn('Notification channel error', error);
  }
}

function isNotificationGranted(
  settings: Notifications.NotificationPermissionsStatus
): boolean {
  return (
    settings.granted ||
    settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
  );
}

function isNotificationDenied(
  settings: Notifications.NotificationPermissionsStatus
): boolean {
  if (settings.ios?.status === Notifications.IosAuthorizationStatus.DENIED) {
    return true;
  }
  return settings.status === 'denied';
}

let permissionRequest: Promise<boolean> | null = null;

/**
 * Channel first (Android 13+ will not show the OS prompt until a channel exists),
 * then read current status. Requests only when still undetermined — never on deny.
 */
export async function ensureNotificationPermission(options?: {
  requestIfUndetermined?: boolean;
}): Promise<boolean> {
  if (!notificationsSupported()) return false;

  try {
    await ensureAndroidNotificationChannel();
    const existing = await Notifications.getPermissionsAsync();
    if (isNotificationGranted(existing)) return true;
    if (isNotificationDenied(existing)) return false;
    if (!options?.requestIfUndetermined) return false;

    if (!permissionRequest) {
      permissionRequest = Notifications.requestPermissionsAsync()
        .then((settings) => isNotificationGranted(settings))
        .catch((error) => {
          console.warn('Notification permission error', error);
          return false;
        })
        .finally(() => {
          permissionRequest = null;
        });
    }
    return await permissionRequest;
  } catch (error) {
    console.warn('Notification permission error', error);
    return false;
  }
}

/** @deprecated Use ensureNotificationPermission — kept for callers that only want a prompt later. */
export async function requestNotificationPermissions() {
  await ensureNotificationPermission({ requestIfUndetermined: true });
}

async function cancelNotification(identifier: string) {
  if (!notificationsSupported()) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  } catch (error) {
    console.warn('Cancel notification error', error);
  }
}

async function scheduleAt(
  identifier: string,
  title: string,
  body: string,
  triggerAtMs: number,
  href: NotificationHref
) {
  await cancelNotification(identifier);
  const allowed = await ensureNotificationPermission({ requestIfUndetermined: true });
  if (!allowed) return;

  const secondsUntil = Math.max(1, Math.round((triggerAtMs - Date.now()) / 1000));
  await Notifications.scheduleNotificationAsync({
    identifier,
    content: {
      title,
      body,
      sound: true,
      data: { href },
      ...(Platform.OS === 'android' ? { channelId: ANDROID_CHANNEL_ID } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: secondsUntil,
    },
  });
}

function eveningTodayMs(hour = 20): number {
  const d = new Date();
  d.setHours(hour, 0, 0, 0);
  if (d.getTime() <= Date.now()) {
    d.setDate(d.getDate() + 1);
  }
  return d.getTime();
}

export async function scheduleCreatureNotification(
  creature: Creature,
  lang: LanguageCode = 'en'
) {
  const identifier = NOTIFICATION_IDS.creature(creature.id);
  try {
    await cancelNotification(identifier);
    const allowed = await ensureNotificationPermission({ requestIfUndetermined: true });
    if (!allowed) return;

    const t = LANGS[lang] || LANGS.en;
    const creatureName = creature.label[lang] || creature.label.en;
    const body =
      creature.type === 'flower'
        ? formatTemplate(t.notificationFlowerNeedsWater, { name: creatureName })
        : formatTemplate(t.notificationAnimalHungry, { name: creatureName });

    await Notifications.scheduleNotificationAsync({
      identifier,
      content: {
        title: t.notificationTitle,
        body,
        sound: true,
        data: { href: NOTIFICATION_HREF.map },
        ...(Platform.OS === 'android' ? { channelId: ANDROID_CHANNEL_ID } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(1, Math.round(creature.cooldown / 1000)),
      },
    });
  } catch (error) {
    console.warn('Schedule creature notification error', error);
  }
}

export async function scheduleHomeQuestReadyNotification(
  questId: number,
  questTitle: string,
  availableAtMs: number,
  lang: LanguageCode = 'en'
) {
  try {
    const t = LANGS[lang] || LANGS.en;
    await scheduleAt(
      NOTIFICATION_IDS.homeQuest(questId),
      t.notificationTitle,
      formatTemplate(t.notificationHomeQuestReady, { title: questTitle }),
      availableAtMs,
      NOTIFICATION_HREF.map
    );
  } catch (error) {
    console.warn('Schedule home quest notification error', error);
  }
}

export async function scheduleStreakReminder(streak: number, lang: LanguageCode = 'en') {
  if (streak <= 0) {
    await cancelNotification(NOTIFICATION_IDS.streak);
    return;
  }
  try {
    const t = LANGS[lang] || LANGS.en;
    await scheduleAt(
      NOTIFICATION_IDS.streak,
      t.notificationTitle,
      formatTemplate(t.notificationStreakReminder, { count: streak }),
      eveningTodayMs(20),
      NOTIFICATION_HREF.map
    );
  } catch (error) {
    console.warn('Schedule streak notification error', error);
  }
}

export async function scheduleDailyQuestReminder(
  unclaimedCount: number,
  lang: LanguageCode = 'en'
) {
  if (unclaimedCount <= 0) {
    await cancelNotification(NOTIFICATION_IDS.daily);
    return;
  }
  try {
    const t = LANGS[lang] || LANGS.en;
    await scheduleAt(
      NOTIFICATION_IDS.daily,
      t.notificationTitle,
      formatTemplate(t.notificationDailyReminder, { count: unclaimedCount }),
      eveningTodayMs(18),
      NOTIFICATION_HREF.daily
    );
  } catch (error) {
    console.warn('Schedule daily notification error', error);
  }
}

export async function rescheduleRetentionNotifications(params: {
  lang: LanguageCode;
  streak: number;
  unclaimedDailyCount: number;
}) {
  try {
    await scheduleStreakReminder(params.streak, params.lang);
    await scheduleDailyQuestReminder(params.unclaimedDailyCount, params.lang);
  } catch (error) {
    console.warn('Reschedule retention notifications error', error);
  }
}

export function hrefFromNotificationData(data: unknown): NotificationHref {
  if (!data || typeof data !== 'object') return NOTIFICATION_HREF.map;
  const href = (data as { href?: unknown }).href;
  if (href === '/daily') return NOTIFICATION_HREF.daily;
  return NOTIFICATION_HREF.map;
}
