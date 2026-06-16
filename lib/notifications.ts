import * as Notifications from 'expo-notifications';
import type { Creature, LanguageCode } from './shared/types';
import { formatTemplate } from './i18n/formatTemplate';
import { LANGS } from './i18n/i18n';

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

export async function requestNotificationPermissions() {
  try {
    await Notifications.requestPermissionsAsync();
  } catch (error) {
    console.warn('Notification permission error', error);
  }
}

async function cancelNotification(identifier: string) {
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
  triggerAtMs: number
) {
  await cancelNotification(identifier);
  const secondsUntil = Math.max(1, Math.round((triggerAtMs - Date.now()) / 1000));
  await Notifications.scheduleNotificationAsync({
    identifier,
    content: { title, body, sound: true },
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
  try {
    const t = LANGS[lang] || LANGS.en;
    const creatureName = creature.label[lang] || creature.label.en;

    const body =
      creature.type === 'flower'
        ? formatTemplate(t.notificationFlowerNeedsWater, { name: creatureName })
        : formatTemplate(t.notificationAnimalHungry, { name: creatureName });

    const identifier = NOTIFICATION_IDS.creature(creature.id);
    await cancelNotification(identifier);
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: {
        title: t.notificationTitle,
        body,
        sound: true,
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
      availableAtMs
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
      eveningTodayMs(20)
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
      eveningTodayMs(18)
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
