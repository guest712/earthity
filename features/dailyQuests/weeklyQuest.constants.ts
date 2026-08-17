import type { DailyQuestKind, Translation } from '../../lib/shared/types';

export type WeeklyQuestTemplate = {
  kind: DailyQuestKind;
  target: number;
  rewardDobri: number;
  rewardXp: number;
  emoji: string;
  label: Translation;
};

export const WEEKLY_QUEST_TEMPLATES: WeeklyQuestTemplate[] = [
  {
    kind: 'walk_meters',
    target: 5000,
    rewardDobri: 40,
    rewardXp: 40,
    emoji: '🚶',
    label: {
      ru: 'Пройти 5 км за неделю',
      de: '5 km in der Woche gehen',
      uk: 'Пройти 5 км за тиждень',
      ar: 'امشِ 5 كم هذا الأسبوع',
      en: 'Walk 5 km this week',
    },
  },
  {
    kind: 'water_flowers',
    target: 20,
    rewardDobri: 35,
    rewardXp: 35,
    emoji: '💧',
    label: {
      ru: 'Полить 20 растений',
      de: '20 Pflanzen gießen',
      uk: 'Полити 20 рослин',
      ar: 'اسقِ 20 نباتاً',
      en: 'Water 20 plants',
    },
  },
  {
    kind: 'feed_animals',
    target: 20,
    rewardDobri: 35,
    rewardXp: 35,
    emoji: '🍃',
    label: {
      ru: 'Накормить 20 животных',
      de: '20 Tiere füttern',
      uk: 'Нагодувати 20 тварин',
      ar: 'أطعم 20 حيواناً',
      en: 'Feed 20 animals',
    },
  },
  {
    kind: 'collect_trash',
    target: 12,
    rewardDobri: 45,
    rewardXp: 45,
    emoji: '♻️',
    label: {
      ru: 'Собрать 12 цифровых следов',
      de: '12 digitale Spuren sammeln',
      uk: 'Зібрати 12 цифрових слідів',
      ar: 'اجمع 12 أثراً رقمياً',
      en: 'Collect 12 digital traces',
    },
  },
  {
    kind: 'collect_feed',
    target: 40,
    rewardDobri: 30,
    rewardXp: 30,
    emoji: '🥕',
    label: {
      ru: 'Собрать 40 корма',
      de: '40 Futter sammeln',
      uk: 'Зібрати 40 корму',
      ar: 'اجمع 40 علفاً',
      en: 'Collect 40 feed',
    },
  },
  {
    kind: 'do_crafts',
    target: 8,
    rewardDobri: 60,
    rewardXp: 60,
    emoji: '🔧',
    label: {
      ru: 'Сделать 8 апсайклингов',
      de: '8-mal upcyceln',
      uk: 'Зробити 8 апсайклінгів',
      ar: '8 مرات إعادة تدوير',
      en: 'Do 8 upcycles',
    },
  },
];

export const WEEKLY_QUESTS_PER_WEEK = 2;
