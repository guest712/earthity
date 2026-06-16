import { useMemo, useCallback } from 'react';

import { QUESTS } from '../../features/quests/quest.constants';
import {
  getHomeQuestNextAvailableAt,
  isHomeQuestAvailable,
  isHomeQuestOnCooldown,
  isTimedHomeQuest,
} from '../../features/quests/homeQuestCooldowns';
import type { InventoryDrops } from '../../features/inventory/inventory.types';
import type { Quest } from '../shared/types';

export type HomeQuestCooldownEntry = {
  quest: Quest;
  nextAvailableAt: number;
  remainingMs: number;
};

export function useHomeQuestLists(
  category: 'all' | 'outdoor' | 'home',
  completed: number[],
  drops: InventoryDrops,
  homeQuestCompletedAt: Record<string, number> = {},
  now = Date.now()
) {
  const isQuestUnlocked = useCallback(
    (q: (typeof QUESTS)[number]) => {
      if (!q.unlockedBy) return true;
      return (drops[q.unlockedBy.dropId] ?? 0) >= q.unlockedBy.amount;
    },
    [drops]
  );

  const isOutdoorGhostQuest = useCallback((q: Quest) => q.type === 'trash' || q.type === 'help', []);

  const isQuestActive = useCallback(
    (q: Quest) => {
      if (!isQuestUnlocked(q)) return false;
      if (isOutdoorGhostQuest(q)) return false;

      if (q.type === 'home' && isTimedHomeQuest(q.id)) {
        return isHomeQuestAvailable(q.id, homeQuestCompletedAt, now);
      }

      return !completed.includes(q.id);
    },
    [completed, homeQuestCompletedAt, isOutdoorGhostQuest, isQuestUnlocked, now]
  );

  const activeQuests = useMemo(
    () => QUESTS.filter(isQuestActive),
    [isQuestActive]
  );

  const filterByCategory = useCallback(
    (q: Quest) => {
      if (category === 'outdoor') return false;
      if (category === 'home') return q.type === 'home';
      return !isOutdoorGhostQuest(q);
    },
    [category, isOutdoorGhostQuest]
  );

  const filteredQuests = useMemo(
    () => activeQuests.filter(filterByCategory),
    [activeQuests, filterByCategory]
  );

  const lockedQuests = useMemo(
    () =>
      QUESTS.filter(
        (q) => !isQuestUnlocked(q) && !isOutdoorGhostQuest(q)
      ).filter(filterByCategory),
    [filterByCategory, isOutdoorGhostQuest, isQuestUnlocked]
  );

  const cooldownQuests = useMemo((): HomeQuestCooldownEntry[] => {
    if (category !== 'home') return [];

    return QUESTS.filter(
      (q) =>
        q.type === 'home' &&
        isTimedHomeQuest(q.id) &&
        isQuestUnlocked(q) &&
        isHomeQuestOnCooldown(q.id, homeQuestCompletedAt, now)
    )
      .map((quest) => {
        const nextAvailableAt = getHomeQuestNextAvailableAt(quest.id, homeQuestCompletedAt)!;
        return {
          quest,
          nextAvailableAt,
          remainingMs: Math.max(0, nextAvailableAt - now),
        };
      })
      .sort((a, b) => a.nextAvailableAt - b.nextAvailableAt);
  }, [category, homeQuestCompletedAt, isQuestUnlocked, now]);

  return { activeQuests, filteredQuests, lockedQuests, cooldownQuests, isQuestUnlocked };
}
