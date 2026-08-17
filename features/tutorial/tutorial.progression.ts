import type {
  FeatureUnlockId,
  TutorialChapterId,
  TutorialStepId,
} from '../../lib/shared/types';

export const TUTORIAL_V2_VERSION = 2;

export const ALL_FEATURE_UNLOCKS: readonly FeatureUnlockId[] = [
  'map',
  'dobri',
  'xp',
  'resources',
  'creatures',
  'create_quest',
  'daily',
  'weekly',
  'profile',
  'diary',
  'achievements',
  'inventory',
  'home',
  'workbench',
  'shop',
  'composter',
  'garden',
  'perfume',
  'energy',
] as const;

export const BASE_FEATURE_UNLOCKS: readonly FeatureUnlockId[] = ['map'];

export const FREEDOM_FEATURE_UNLOCKS: readonly FeatureUnlockId[] = [
  'map',
  'dobri',
  'xp',
  'resources',
  'creatures',
  'create_quest',
  'daily',
  'profile',
  'diary',
  'inventory',
  'energy',
] as const;

const VALID_FEATURES = new Set<string>(ALL_FEATURE_UNLOCKS);

export function normalizeFeatureUnlocks(source: unknown): FeatureUnlockId[] {
  if (!Array.isArray(source)) return [];
  return [
    ...new Set(
      source.filter(
        (feature): feature is FeatureUnlockId =>
          typeof feature === 'string' && VALID_FEATURES.has(feature)
      )
    ),
  ];
}

export function mergeFeatureUnlocks(
  current: readonly FeatureUnlockId[],
  additions: readonly FeatureUnlockId[]
): FeatureUnlockId[] {
  return [...new Set([...current, ...additions])];
}

export function getTutorialChapter(step: TutorialStepId | null): TutorialChapterId {
  if (step === 'eva_wakeup' || step === 'enable_location' || step === 'locate_self') {
    return 'awakening';
  }
  if (step === 'training_marker' || step === 'training_cleanup' || step === 'reward_dobri') {
    return 'first_trace';
  }
  if (step === 'meet_creature' || step === 'find_feed' || step === 'care_action') {
    return 'first_creature';
  }
  return 'freedom';
}

export function getFeatureUnlocksForTutorialStep(
  step: TutorialStepId | null,
  completed = false
): FeatureUnlockId[] {
  let result = [...BASE_FEATURE_UNLOCKS];
  if (completed || step === 'freedom') {
    return mergeFeatureUnlocks(result, FREEDOM_FEATURE_UNLOCKS);
  }

  if (
    step === 'reward_dobri' ||
    step === 'meet_creature' ||
    step === 'find_feed' ||
    step === 'care_action'
  ) {
    result = mergeFeatureUnlocks(result, ['dobri', 'xp']);
  }
  if (step === 'meet_creature' || step === 'find_feed' || step === 'care_action') {
    result = mergeFeatureUnlocks(result, ['creatures']);
  }
  if (step === 'find_feed' || step === 'care_action') {
    result = mergeFeatureUnlocks(result, ['resources']);
  }
  if (step === 'care_action') {
    result = mergeFeatureUnlocks(result, ['inventory']);
  }
  return result;
}

export function migrateLegacyTutorialStep(raw: unknown): TutorialStepId {
  switch (raw) {
    case 'enable_location':
      return 'enable_location';
    case 'intro':
      return 'eva_wakeup';
    case 'see_trash':
    case 'cleanup_sheet':
      return 'training_marker';
    case 'reward_dobri':
      return 'reward_dobri';
    case 'meet_creature':
      return 'meet_creature';
    case 'find_feed':
      return 'find_feed';
    case 'care_action':
      return 'care_action';
    case 'done':
      return 'freedom';
    case 'eva_wakeup':
    case 'locate_self':
    case 'training_marker':
    case 'training_cleanup':
    case 'freedom':
      return raw;
    default:
      return 'eva_wakeup';
  }
}
