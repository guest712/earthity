import { useMemo, useCallback } from 'react';

import { QUESTS } from '../../features/quests/quest.constants';
import type { InventoryDrops } from '../../features/inventory/inventory.types';
import type { Quest } from '../shared/types';

export function useHomeQuestLists(
  category: 'all' | 'outdoor' | 'home',
  completed: number[],
  drops: InventoryDrops
) {
  const isQuestUnlocked = useCallback(
    (q: (typeof QUESTS)[number]) => {
      if (!q.unlockedBy) return true;
      return (drops[q.unlockedBy.dropId] ?? 0) >= q.unlockedBy.amount;
    },
    [drops]
  );

  const isOutdoorGhostQuest = useCallback((q: Quest) => q.type === 'trash' || q.type === 'help', []);

  const activeQuests = useMemo(
    () =>
      QUESTS.filter(
        (q) => !completed.includes(q.id) && isQuestUnlocked(q) && !isOutdoorGhostQuest(q)
      ),
    [completed, isOutdoorGhostQuest, isQuestUnlocked]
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
        (q) => !completed.includes(q.id) && !isQuestUnlocked(q) && !isOutdoorGhostQuest(q)
      ).filter(filterByCategory),
    [completed, filterByCategory, isOutdoorGhostQuest, isQuestUnlocked]
  );

  return { activeQuests, filteredQuests, lockedQuests, isQuestUnlocked };
}
