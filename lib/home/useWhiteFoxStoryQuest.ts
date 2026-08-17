import { useCallback, useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';

import { CREATURES } from '../../features/creatures/creature.constants';
import type { LocaleStrings } from '../i18n/locale-strings';
import { formatTemplate } from '../i18n/formatTemplate';
import { resolveStorySpawnChance } from '../../features/crafting/consumables';
import {
  beginWhiteFoxRepair,
  canDeliverWhiteFoxRepair,
  completeWhiteFoxChapter1,
  defaultWhiteFoxStorySave,
  devForceWhiteFoxSpawn,
  isWithinWhiteFoxApproach,
  isWithinWhiteFoxDeliver,
  rollWhiteFoxSpawn,
  shouldShowWhiteFoxHint,
  tryCollectWhiteFoxPart,
} from '../../features/storyQuests/whiteFox/whiteFox.logic';
import {
  WHITE_FOX_PARTS_REQUIRED,
  WHITE_FOX_SPAWN_CHANCE,
} from '../../features/storyQuests/whiteFox/whiteFox.constants';
import type { WhiteFoxStorySave } from '../../lib/shared/storyQuest.types';
import type { ActiveBuffsSave, SpawnedCreature } from '../shared/types';

type Location = { latitude: number; longitude: number };

type Args = {
  location: Location | null;
  whiteFoxStory: WhiteFoxStorySave;
  setWhiteFoxStory: Dispatch<SetStateAction<WhiteFoxStorySave>>;
  tutorialCompleted: boolean;
  isHydrated: boolean;
  creatureCareDistanceBypass: boolean;
  /** Creature spawn refresh tick — used to attempt rare story spawn rolls. */
  lastSpawnRefreshAt: number;
  activeBuffs: ActiveBuffsSave;
  t: LocaleStrings;
};

export type WhiteFoxStoryViewModel = {
  showHint: boolean;
  hintText: string;
  encounterOpen: boolean;
  closeEncounter: () => void;
  onWhiteFoxMarkerPress: () => void;
  onStoryPartPress: (partId: string) => void;
  onDeliverRepair: () => void;
  partsCollected: number;
  partsRequired: number;
  canDeliver: boolean;
  deliverBlockedReason: string | null;
  nudgeText: string | null;
  whiteFoxStory: WhiteFoxStorySave;
  storyMapLayer: {
    whiteFoxSpawn: SpawnedCreature | null;
    partPickups: WhiteFoxStorySave['partPickups'];
    whiteFoxImage: unknown;
    onWhiteFoxPress: () => void;
    onStoryPartPress: (partId: string) => void;
  } | null;
  devSpawnWhiteFox: () => void;
};

export function useWhiteFoxStoryQuest({
  location,
  whiteFoxStory,
  setWhiteFoxStory,
  tutorialCompleted,
  isHydrated,
  creatureCareDistanceBypass,
  lastSpawnRefreshAt,
  activeBuffs,
  t,
}: Args): WhiteFoxStoryViewModel {
  const [encounterOpen, setEncounterOpen] = useState(false);
  const [nudgeText, setNudgeText] = useState<string | null>(null);

  const whiteFoxCreature = useMemo(
    () => CREATURES.find((c) => c.id === 'white_fox') ?? null,
    []
  );

  useEffect(() => {
    if (!isHydrated || !location || !tutorialCompleted) return;
    if (whiteFoxStory.stage !== 'idle') return;

    setWhiteFoxStory((prev) =>
      rollWhiteFoxSpawn({
        save: prev,
        baseLatitude: location.latitude,
        baseLongitude: location.longitude,
        tutorialCompleted,
        spawnChance: resolveStorySpawnChance(WHITE_FOX_SPAWN_CHANCE, activeBuffs),
      })
    );
  }, [
    activeBuffs,
    isHydrated,
    lastSpawnRefreshAt,
    location,
    setWhiteFoxStory,
    tutorialCompleted,
    whiteFoxStory.stage,
  ]);

  useEffect(() => {
    if (!location || whiteFoxStory.stage !== 'spawned' || !whiteFoxStory.spawn) return;
    if (!isWithinWhiteFoxApproach(whiteFoxStory, location, creatureCareDistanceBypass)) return;

    setWhiteFoxStory((prev) => beginWhiteFoxRepair(prev));
    setEncounterOpen(true);
    setNudgeText(null);
  }, [creatureCareDistanceBypass, location, setWhiteFoxStory, whiteFoxStory.stage, whiteFoxStory.spawn]);

  useEffect(() => {
    if (!nudgeText) return;
    const timer = setTimeout(() => setNudgeText(null), 2800);
    return () => clearTimeout(timer);
  }, [nudgeText]);

  const openEncounterIfClose = useCallback(() => {
    if (!location || !whiteFoxStory.spawn) return;

    if (whiteFoxStory.stage === 'chapter1_done' || whiteFoxStory.stage === 'idle') return;

    if (!isWithinWhiteFoxApproach(whiteFoxStory, location, creatureCareDistanceBypass)) {
      setNudgeText(t.whiteFoxApproachNudge);
      return;
    }

    if (whiteFoxStory.stage === 'spawned') {
      setWhiteFoxStory((prev) => beginWhiteFoxRepair(prev));
    }
    setEncounterOpen(true);
    setNudgeText(null);
  }, [creatureCareDistanceBypass, location, setWhiteFoxStory, t.whiteFoxApproachNudge, whiteFoxStory]);

  const onStoryPartPress = useCallback(
    (partId: string) => {
      if (!location) return;
      setWhiteFoxStory((prev) => {
        const next = tryCollectWhiteFoxPart({
          save: prev,
          partId,
          location,
          bypass: creatureCareDistanceBypass,
        });
        if (next.partsCollected > prev.partsCollected) {
          setNudgeText(t.whiteFoxPartCollected);
        } else {
          setNudgeText(t.whiteFoxPartTooFar);
        }
        return next;
      });
    },
    [creatureCareDistanceBypass, location, setWhiteFoxStory, t.whiteFoxPartCollected, t.whiteFoxPartTooFar]
  );

  const onDeliverRepair = useCallback(() => {
    if (!location || !canDeliverWhiteFoxRepair(whiteFoxStory)) return;
    if (!isWithinWhiteFoxDeliver(whiteFoxStory, location, creatureCareDistanceBypass)) {
      setNudgeText(t.whiteFoxDeliverTooFar);
      return;
    }

    setWhiteFoxStory((prev) => completeWhiteFoxChapter1(prev));
    setEncounterOpen(false);
    setNudgeText(t.whiteFoxRepairComplete);
  }, [
    creatureCareDistanceBypass,
    location,
    setWhiteFoxStory,
    t.whiteFoxDeliverTooFar,
    t.whiteFoxRepairComplete,
    whiteFoxStory,
  ]);

  const canDeliver =
    canDeliverWhiteFoxRepair(whiteFoxStory) &&
    (location
      ? isWithinWhiteFoxDeliver(whiteFoxStory, location, creatureCareDistanceBypass)
      : false);

  const deliverBlockedReason = useMemo(() => {
    if (whiteFoxStory.stage !== 'repair_active') return null;
    if (whiteFoxStory.partsCollected < WHITE_FOX_PARTS_REQUIRED) {
      return formatTemplate(t.whiteFoxPartsProgress, {
        current: String(whiteFoxStory.partsCollected),
        required: String(WHITE_FOX_PARTS_REQUIRED),
      });
    }
    if (!location || !isWithinWhiteFoxDeliver(whiteFoxStory, location, creatureCareDistanceBypass)) {
      return t.whiteFoxDeliverTooFar;
    }
    return null;
  }, [
    creatureCareDistanceBypass,
    location,
    t.whiteFoxDeliverTooFar,
    t.whiteFoxPartsProgress,
    whiteFoxStory,
  ]);

  const devSpawnWhiteFox = useCallback(() => {
    if (!location) return;
    setWhiteFoxStory((prev) =>
      devForceWhiteFoxSpawn({
        save: prev.stage === 'chapter1_done' ? defaultWhiteFoxStorySave() : prev,
        baseLatitude: location.latitude,
        baseLongitude: location.longitude,
      })
    );
    setEncounterOpen(false);
    setNudgeText(null);
  }, [location, setWhiteFoxStory]);

  const storyMapLayer =
    whiteFoxStory.spawn && whiteFoxStory.stage !== 'chapter1_done' && whiteFoxCreature
      ? {
          whiteFoxSpawn: whiteFoxStory.spawn,
          partPickups:
            whiteFoxStory.stage === 'repair_active'
              ? whiteFoxStory.partPickups.filter((p) => !p.collected)
              : [],
          whiteFoxImage: whiteFoxCreature.image,
          onWhiteFoxPress: openEncounterIfClose,
          onStoryPartPress,
        }
      : null;

  return {
    showHint: shouldShowWhiteFoxHint(whiteFoxStory),
    hintText: t.whiteFoxDistantHint,
    encounterOpen,
    closeEncounter: () => setEncounterOpen(false),
    onWhiteFoxMarkerPress: openEncounterIfClose,
    onStoryPartPress,
    onDeliverRepair,
    partsCollected: whiteFoxStory.partsCollected,
    partsRequired: WHITE_FOX_PARTS_REQUIRED,
    canDeliver,
    deliverBlockedReason,
    nudgeText,
    whiteFoxStory,
    storyMapLayer,
    devSpawnWhiteFox,
  };
}

export { defaultWhiteFoxStorySave };
