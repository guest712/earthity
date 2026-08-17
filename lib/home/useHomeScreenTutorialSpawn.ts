import { useCallback, type Dispatch, type SetStateAction } from 'react';

import { CREATURES } from '../../features/creatures/creature.constants';
import type { CareDiaryEntry, SpawnedCreature } from '../shared/types';

export function useHomeScreenTutorialSpawn(input: {
  setActiveSpawns: Dispatch<SetStateAction<SpawnedCreature[]>>;
  setCareDiary: Dispatch<SetStateAction<CareDiaryEntry[]>>;
}) {
  return useCallback(
    (spawn: SpawnedCreature) => {
      input.setActiveSpawns((prev) => [
        spawn,
        ...prev.filter((item) => item.spawnId !== spawn.spawnId),
      ]);
      const creature = CREATURES.find((c) => c.id === spawn.creatureId);
      if (!creature) return;
      input.setCareDiary((prev) =>
        prev.some((entry) => entry.creatureId === creature.id)
          ? prev
          : [
              ...prev,
              {
                creatureId: creature.id,
                firstSeenAt: Date.now(),
                lastSeenAt: Date.now(),
                interactions: 0,
              },
            ]
      );
    },
    [input.setActiveSpawns, input.setCareDiary]
  );
}
