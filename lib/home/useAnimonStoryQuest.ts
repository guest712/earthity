import { useCallback, useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';

import { CREATURES } from '../../features/creatures/creature.constants';
import type { LocaleStrings } from '../i18n/locale-strings';
import type { AnimonStorySave } from '../../lib/shared/storyQuest.types';
import type { ActiveBuffsSave, CareDiaryEntry, SpawnedCreature } from '../shared/types';
import { registerCreatureSeen } from '../shared/game-engine';
import {
  completeAnimonTap,
  defaultAnimonStorySave,
  devForceAnimonSpawn,
  isWithinAnimonTap,
  pruneExpiredAnimonSpawn,
  rollAnimonSpawn,
} from '../../features/storyQuests/animon/animon.logic';
import { resolveStorySpawnChance } from '../../features/crafting/consumables';
import { ANIMON_CREATURE_ID, ANIMON_SPAWN_CHANCE } from '../../features/storyQuests/animon/animon.constants';

type Location = { latitude: number; longitude: number };

type Args = {
  location: Location | null;
  animonStory: AnimonStorySave;
  setAnimonStory: Dispatch<SetStateAction<AnimonStorySave>>;
  setCareDiary: Dispatch<SetStateAction<CareDiaryEntry[]>>;
  tutorialCompleted: boolean;
  isHydrated: boolean;
  creatureCareDistanceBypass: boolean;
  lastSpawnRefreshAt: number;
  activeBuffs: ActiveBuffsSave;
  t: LocaleStrings;
};

export type AnimonStoryViewModel = {
  tapSheetOpen: boolean;
  closeTapSheet: () => void;
  nudgeText: string | null;
  storyMapMarker: {
    spawn: SpawnedCreature;
    image: unknown;
    onPress: () => void;
  } | null;
  devSpawnAnimon: () => void;
};

export function useAnimonStoryQuest({
  location,
  animonStory,
  setAnimonStory,
  setCareDiary,
  tutorialCompleted,
  isHydrated,
  creatureCareDistanceBypass,
  lastSpawnRefreshAt,
  activeBuffs,
  t,
}: Args): AnimonStoryViewModel {
  const [tapSheetOpen, setTapSheetOpen] = useState(false);
  const [nudgeText, setNudgeText] = useState<string | null>(null);

  const animonCreature = useMemo(
    () => CREATURES.find((c) => c.id === ANIMON_CREATURE_ID) ?? null,
    []
  );

  useEffect(() => {
    if (!isHydrated) return;
    setAnimonStory((prev) => pruneExpiredAnimonSpawn(prev));
  }, [isHydrated, lastSpawnRefreshAt, setAnimonStory]);

  useEffect(() => {
    if (!isHydrated || !location || !tutorialCompleted) return;
    if (animonStory.stage !== 'idle') return;

    setAnimonStory((prev) =>
      rollAnimonSpawn({
        save: prev,
        baseLatitude: location.latitude,
        baseLongitude: location.longitude,
        tutorialCompleted,
        spawnChance: resolveStorySpawnChance(ANIMON_SPAWN_CHANCE, activeBuffs),
      })
    );
  }, [
    activeBuffs,
    animonStory.stage,
    isHydrated,
    lastSpawnRefreshAt,
    location,
    setAnimonStory,
    tutorialCompleted,
  ]);

  useEffect(() => {
    if (!nudgeText) return;
    const timer = setTimeout(() => setNudgeText(null), 2800);
    return () => clearTimeout(timer);
  }, [nudgeText]);

  const onAnimonMarkerPress = useCallback(() => {
    if (!location || !animonStory.spawn || animonStory.stage !== 'spawned') return;

    if (!isWithinAnimonTap(animonStory, location, creatureCareDistanceBypass)) {
      setNudgeText(t.animonTooFar);
      return;
    }

    setAnimonStory((prev) => completeAnimonTap(prev));
    setCareDiary((prev) => registerCreatureSeen({ diary: prev, creatureId: ANIMON_CREATURE_ID }));
    setTapSheetOpen(true);
    setNudgeText(null);
  }, [
    animonStory,
    creatureCareDistanceBypass,
    location,
    setAnimonStory,
    setCareDiary,
    t.animonTooFar,
  ]);

  const devSpawnAnimon = useCallback(() => {
    if (!location) return;
    setAnimonStory((prev) =>
      devForceAnimonSpawn({
        save: prev,
        baseLatitude: location.latitude,
        baseLongitude: location.longitude,
      })
    );
    setTapSheetOpen(false);
    setNudgeText(null);
  }, [location, setAnimonStory]);

  const storyMapMarker =
    animonStory.spawn && animonStory.stage === 'spawned' && animonCreature
      ? {
          spawn: animonStory.spawn,
          image: animonCreature.image,
          onPress: onAnimonMarkerPress,
        }
      : null;

  return {
    tapSheetOpen,
    closeTapSheet: () => setTapSheetOpen(false),
    nudgeText,
    storyMapMarker,
    devSpawnAnimon,
  };
}

export { defaultAnimonStorySave };
