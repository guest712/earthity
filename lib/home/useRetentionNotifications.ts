import { useEffect } from 'react';

import type { LanguageCode } from '../shared/types';
import { rescheduleRetentionNotifications } from '../notifications';

const RETENTION_SCHEDULE_DELAY_MS = 2500;

/**
 * Streak + daily reminders after the home save is ready and tutorial is done.
 * Delayed so the OS permission prompt is not the first frame.
 */
export function useRetentionNotifications(
  isHydrated: boolean,
  tutorialCompleted: boolean,
  lang: LanguageCode | null,
  streak: number,
  claimableCount: number
): void {
  useEffect(() => {
    if (!isHydrated || !tutorialCompleted || !lang) return;

    const timer = setTimeout(() => {
      void rescheduleRetentionNotifications({
        lang,
        streak,
        unclaimedDailyCount: claimableCount,
      });
    }, RETENTION_SCHEDULE_DELAY_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [isHydrated, tutorialCompleted, lang, streak, claimableCount]);
}
