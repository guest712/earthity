import type { Dispatch, SetStateAction } from 'react';

import type { HomeWalkTrackingKind } from './useDailyWalkTracking';
import { useHomeBreathAnimation } from './useHomeBreathAnimation';
import { useDailyWalkTracking } from './useDailyWalkTracking';
import { useLevelUpDobriBonus } from './useLevelUpDobriBonus';
import { useRequestNotificationsOnMount } from './useRequestNotificationsOnMount';
import { useRetentionNotifications } from './useRetentionNotifications';
import type { DailyQuestKind, LanguageCode } from '../shared/types';

export function useHomeScreenEffects(input: {
  isHydrated: boolean;
  tutorialCompleted: boolean;
  lang: LanguageCode | null;
  streak: number;
  claimableCount: number;
  xp: number;
  setDobri: Dispatch<SetStateAction<number>>;
  setTotalDobri: Dispatch<SetStateAction<number>>;
  walkTrackingKind: HomeWalkTrackingKind;
  location: { latitude: number; longitude: number } | null;
  isLocationFallback: boolean;
  incrementDaily: (kind: DailyQuestKind, amount?: number) => void;
}) {
  useRetentionNotifications(
    input.isHydrated,
    input.tutorialCompleted,
    input.lang,
    input.streak,
    input.claimableCount
  );
  useRequestNotificationsOnMount();
  useLevelUpDobriBonus(input.xp, input.setDobri, input.setTotalDobri);
  useDailyWalkTracking(
    input.walkTrackingKind,
    input.location,
    input.isLocationFallback,
    input.incrementDaily
  );

  const { breathStyle } = useHomeBreathAnimation();
  return { breathStyle };
}
