import { useCallback, useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';

import { CREATURES } from '../../features/creatures/creature.constants';
import { resolveStorySpawnChance } from '../../features/crafting/consumables';
import type { LocaleStrings } from '../i18n/locale-strings';
import { formatTemplate } from '../i18n/formatTemplate';
import type { OiledCrowStorySave } from '../../lib/shared/storyQuest.types';
import type { ActiveBuffsSave, CareDiaryEntry, SpawnedCreature } from '../shared/types';
import { registerCreatureSeen } from '../shared/game-engine';
import {
  canHelpOiledCrow,
  completeOiledCrowHelp,
  defaultOiledCrowStorySave,
  devForceOiledCrowSpawn,
  isWithinOiledCrowInteract,
  pruneExpiredOiledCrowSpawn,
  rollOiledCrowSpawn,
  shouldShowOiledCrowMapHint,
  OILED_CROW_WATER_REQUIRED,
} from '../../features/storyQuests/oiledCrow/oiledCrow.logic';
import {
  OILED_CROW_CREATURE_ID,
  OILED_CROW_SPAWN_CHANCE,
} from '../../features/storyQuests/oiledCrow/oiledCrow.constants';

type Location = { latitude: number; longitude: number };
export type OiledCrowSheetPhase = 'encounter' | 'cleaned';

type Args = {
  location: Location | null;
  oiledCrowStory: OiledCrowStorySave;
  setOiledCrowStory: Dispatch<SetStateAction<OiledCrowStorySave>>;
  setCareDiary: Dispatch<SetStateAction<CareDiaryEntry[]>>;
  tutorialCompleted: boolean;
  isHydrated: boolean;
  creatureCareDistanceBypass: boolean;
  lastSpawnRefreshAt: number;
  activeBuffs: ActiveBuffsSave;
  waterAvailable: number;
  consumeWater: (amount?: number) => void;
  t: LocaleStrings;
};

export type OiledCrowStoryViewModel = {
  showHint: boolean;
  hintText: string;
  sheetOpen: boolean;
  sheetPhase: OiledCrowSheetPhase;
  closeSheet: () => void;
  onHelp: () => void;
  waterAvailable: number;
  waterRequired: number;
  canHelp: boolean;
  helpBlockedReason: string | null;
  nudgeText: string | null;
  storyMapMarker: {
    spawn: SpawnedCreature;
    image: unknown;
    onPress: () => void;
  } | null;
  devSpawnOiledCrow: () => void;
};

export function useOiledCrowStoryQuest({
  location,
  oiledCrowStory,
  setOiledCrowStory,
  setCareDiary,
  tutorialCompleted,
  isHydrated,
  creatureCareDistanceBypass,
  lastSpawnRefreshAt,
  activeBuffs,
  waterAvailable,
  consumeWater,
  t,
}: Args): OiledCrowStoryViewModel {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetPhase, setSheetPhase] = useState<OiledCrowSheetPhase>('encounter');
  const [nudgeText, setNudgeText] = useState<string | null>(null);

  const oiledCrowCreature = useMemo(
    () => CREATURES.find((c) => c.id === OILED_CROW_CREATURE_ID) ?? null,
    []
  );

  useEffect(() => {
    if (!isHydrated) return;
    setOiledCrowStory((prev) => pruneExpiredOiledCrowSpawn(prev));
  }, [isHydrated, lastSpawnRefreshAt, setOiledCrowStory]);

  useEffect(() => {
    if (!isHydrated || !location || !tutorialCompleted) return;
    if (oiledCrowStory.stage !== 'idle') return;

    setOiledCrowStory((prev) =>
      rollOiledCrowSpawn({
        save: prev,
        baseLatitude: location.latitude,
        baseLongitude: location.longitude,
        tutorialCompleted,
        spawnChance: resolveStorySpawnChance(OILED_CROW_SPAWN_CHANCE, activeBuffs),
      })
    );
  }, [
    activeBuffs,
    isHydrated,
    lastSpawnRefreshAt,
    location,
    oiledCrowStory.stage,
    setOiledCrowStory,
    tutorialCompleted,
  ]);

  useEffect(() => {
    if (!nudgeText) return;
    const timer = setTimeout(() => setNudgeText(null), 2800);
    return () => clearTimeout(timer);
  }, [nudgeText]);

  useEffect(() => {
    if (oiledCrowStory.stage !== 'spawned') {
      setSheetOpen(false);
      setSheetPhase('encounter');
    }
  }, [oiledCrowStory.stage]);

  const onMarkerPress = useCallback(() => {
    if (!location || !oiledCrowStory.spawn || oiledCrowStory.stage !== 'spawned') return;

    if (!isWithinOiledCrowInteract(oiledCrowStory, location, creatureCareDistanceBypass)) {
      setNudgeText(t.oiledCrowTooFar);
      return;
    }

    setCareDiary((prev) => registerCreatureSeen({ diary: prev, creatureId: OILED_CROW_CREATURE_ID }));
    setSheetPhase('encounter');
    setSheetOpen(true);
    setNudgeText(null);
  }, [
    creatureCareDistanceBypass,
    location,
    oiledCrowStory,
    setCareDiary,
    t.oiledCrowTooFar,
  ]);

  const onHelp = useCallback(() => {
    if (oiledCrowStory.stage !== 'spawned' || sheetPhase !== 'encounter') return;
    if (!canHelpOiledCrow(waterAvailable)) return;
    if (
      location &&
      !isWithinOiledCrowInteract(oiledCrowStory, location, creatureCareDistanceBypass)
    ) {
      setNudgeText(t.oiledCrowTooFar);
      return;
    }

    consumeWater(OILED_CROW_WATER_REQUIRED);
    setSheetPhase('cleaned');
    setNudgeText(null);
  }, [
    consumeWater,
    creatureCareDistanceBypass,
    location,
    oiledCrowStory,
    sheetPhase,
    t.oiledCrowTooFar,
    waterAvailable,
  ]);

  const closeSheet = useCallback(() => {
    if (!sheetOpen) return;

    if (sheetPhase === 'cleaned') {
      setOiledCrowStory((prev) => completeOiledCrowHelp(prev));
      setNudgeText(t.oiledCrowHelpComplete);
    }

    setSheetOpen(false);
    setSheetPhase('encounter');
  }, [sheetOpen, sheetPhase, setOiledCrowStory, t.oiledCrowHelpComplete]);

  const canHelp =
    sheetPhase === 'encounter' &&
    oiledCrowStory.stage === 'spawned' &&
    canHelpOiledCrow(waterAvailable) &&
    (location
      ? isWithinOiledCrowInteract(oiledCrowStory, location, creatureCareDistanceBypass)
      : false);

  const helpBlockedReason = useMemo(() => {
    if (sheetPhase !== 'encounter' || oiledCrowStory.stage !== 'spawned') return null;
    if (!canHelpOiledCrow(waterAvailable)) {
      return formatTemplate(t.oiledCrowWaterProgress, {
        current: String(waterAvailable),
        required: String(OILED_CROW_WATER_REQUIRED),
      });
    }
    if (
      location &&
      !isWithinOiledCrowInteract(oiledCrowStory, location, creatureCareDistanceBypass)
    ) {
      return t.oiledCrowTooFar;
    }
    return null;
  }, [
    creatureCareDistanceBypass,
    location,
    oiledCrowStory,
    sheetPhase,
    t.oiledCrowTooFar,
    t.oiledCrowWaterProgress,
    waterAvailable,
  ]);

  const devSpawnOiledCrow = useCallback(() => {
    if (!location) return;
    setOiledCrowStory((prev) =>
      devForceOiledCrowSpawn({
        save: prev,
        baseLatitude: location.latitude,
        baseLongitude: location.longitude,
      })
    );
    setSheetOpen(false);
    setSheetPhase('encounter');
    setNudgeText(null);
  }, [location, setOiledCrowStory]);

  const storyMapMarker =
    oiledCrowStory.spawn && oiledCrowStory.stage === 'spawned' && oiledCrowCreature
      ? {
          spawn: oiledCrowStory.spawn,
          image: oiledCrowCreature.image,
          onPress: onMarkerPress,
        }
      : null;

  return {
    showHint: shouldShowOiledCrowMapHint(oiledCrowStory),
    hintText: t.oiledCrowSpawnNotice,
    sheetOpen,
    sheetPhase,
    closeSheet,
    onHelp,
    waterAvailable,
    waterRequired: OILED_CROW_WATER_REQUIRED,
    canHelp,
    helpBlockedReason,
    nudgeText,
    storyMapMarker,
    devSpawnOiledCrow,
  };
}

export { defaultOiledCrowStorySave };
