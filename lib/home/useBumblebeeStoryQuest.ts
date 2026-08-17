import { useCallback, useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';

import { CREATURES } from '../../features/creatures/creature.constants';
import type { LocaleStrings } from '../i18n/locale-strings';
import type { BumblebeeStorySave } from '../../lib/shared/storyQuest.types';
import type { ActiveBuffsSave, CareDiaryEntry, SpawnedCreature } from '../shared/types';
import { registerCreatureSeen } from '../shared/game-engine';
import {
  completeBumblebeeTap,
  defaultBumblebeeStorySave,
  devForceBumblebeeSpawn,
  findBumblebeeHostAnchors,
  isWithinBumblebeeTap,
  pruneExpiredBumblebeeSpawn,
  rollBumblebeeSpawn,
} from '../../features/storyQuests/bumblebee/bumblebee.logic';
import { resolveStorySpawnChance } from '../../features/crafting/consumables';
import {
  BUMBLEBEE_CREATURE_ID,
  BUMBLEBEE_SPAWN_CHANCE,
} from '../../features/storyQuests/bumblebee/bumblebee.constants';

type Location = { latitude: number; longitude: number };

type Args = {
  location: Location | null;
  bumblebeeStory: BumblebeeStorySave;
  setBumblebeeStory: Dispatch<SetStateAction<BumblebeeStorySave>>;
  activeSpawns: SpawnedCreature[];
  careDiary: CareDiaryEntry[];
  setCareDiary: Dispatch<SetStateAction<CareDiaryEntry[]>>;
  tutorialCompleted: boolean;
  isHydrated: boolean;
  creatureCareDistanceBypass: boolean;
  lastSpawnRefreshAt: number;
  activeBuffs: ActiveBuffsSave;
  t: LocaleStrings;
};

export type BumblebeeStoryViewModel = {
  tapSheetOpen: boolean;
  closeTapSheet: () => void;
  nudgeText: string | null;
  storyMapMarker: {
    spawn: SpawnedCreature;
    image: unknown;
    onPress: () => void;
  } | null;
  devSpawnBumblebee: () => void;
};

export function useBumblebeeStoryQuest({
  location,
  bumblebeeStory,
  setBumblebeeStory,
  activeSpawns,
  careDiary,
  setCareDiary,
  tutorialCompleted,
  isHydrated,
  creatureCareDistanceBypass,
  lastSpawnRefreshAt,
  activeBuffs,
  t,
}: Args): BumblebeeStoryViewModel {
  const [tapSheetOpen, setTapSheetOpen] = useState(false);
  const [nudgeText, setNudgeText] = useState<string | null>(null);

  const bumblebeeCreature = useMemo(
    () => CREATURES.find((c) => c.id === BUMBLEBEE_CREATURE_ID) ?? null,
    []
  );

  useEffect(() => {
    if (!isHydrated) return;
    setBumblebeeStory((prev) => pruneExpiredBumblebeeSpawn(prev));
  }, [isHydrated, lastSpawnRefreshAt, setBumblebeeStory]);

  useEffect(() => {
    if (!isHydrated || !tutorialCompleted) return;
    if (bumblebeeStory.stage !== 'idle') return;

    setBumblebeeStory((prev) =>
      rollBumblebeeSpawn({
        save: prev,
        activeSpawns,
        careDiary,
        tutorialCompleted,
        spawnChance: resolveStorySpawnChance(BUMBLEBEE_SPAWN_CHANCE, activeBuffs),
      })
    );
  }, [
    activeBuffs,
    activeSpawns,
    bumblebeeStory.stage,
    careDiary,
    isHydrated,
    lastSpawnRefreshAt,
    setBumblebeeStory,
    tutorialCompleted,
  ]);

  useEffect(() => {
    if (!nudgeText) return;
    const timer = setTimeout(() => setNudgeText(null), 2800);
    return () => clearTimeout(timer);
  }, [nudgeText]);

  const onBumblebeeMarkerPress = useCallback(() => {
    if (!location || !bumblebeeStory.spawn || bumblebeeStory.stage !== 'spawned') return;

    if (!isWithinBumblebeeTap(bumblebeeStory, location, creatureCareDistanceBypass)) {
      setNudgeText(t.bumblebeeTooFar);
      return;
    }

    setBumblebeeStory((prev) => completeBumblebeeTap(prev));
    setCareDiary((prev) =>
      registerCreatureSeen({ diary: prev, creatureId: BUMBLEBEE_CREATURE_ID })
    );
    setTapSheetOpen(true);
    setNudgeText(null);
  }, [
    bumblebeeStory,
    creatureCareDistanceBypass,
    location,
    setBumblebeeStory,
    setCareDiary,
    t.bumblebeeTooFar,
  ]);

  const devSpawnBumblebee = useCallback(() => {
    const anchors = findBumblebeeHostAnchors(activeSpawns, careDiary);
    const anchor =
      anchors[0] ??
      (location
        ? {
            spawnId: 'dev_flower_anchor',
            creatureId: 'flower1',
            latitude: location.latitude,
            longitude: location.longitude,
            spawnedAt: Date.now(),
            expiresAt: Date.now() + 60_000,
          }
        : null);

    if (!anchor) return;

    setBumblebeeStory((prev) =>
      devForceBumblebeeSpawn({
        save: prev,
        anchor,
      })
    );
    setTapSheetOpen(false);
    setNudgeText(null);
  }, [activeSpawns, careDiary, location, setBumblebeeStory]);

  const storyMapMarker =
    bumblebeeStory.spawn && bumblebeeStory.stage === 'spawned' && bumblebeeCreature
      ? {
          spawn: bumblebeeStory.spawn,
          image: bumblebeeCreature.image,
          onPress: onBumblebeeMarkerPress,
        }
      : null;

  return {
    tapSheetOpen,
    closeTapSheet: () => setTapSheetOpen(false),
    nudgeText,
    storyMapMarker,
    devSpawnBumblebee,
  };
}

export { defaultBumblebeeStorySave };
