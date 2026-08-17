import { useMemo, type Dispatch, type SetStateAction } from 'react';

import type { HomeMapLayerProps } from '../../components/home/HomeMapLayer';
import type { CareDiaryEntry, SpawnedCreature } from '../shared/types';
import type {
  AnimonStorySave,
  BumblebeeStorySave,
  OiledCrowStorySave,
  WhiteFoxStorySave,
} from '../shared/storyQuest.types';
import type { ActiveBuffsSave } from '../shared/types';
import type { LocaleStrings } from '../i18n/locale-strings';
import { useAnimonStoryQuest } from './useAnimonStoryQuest';
import { useBumblebeeStoryQuest } from './useBumblebeeStoryQuest';
import { useOiledCrowStoryQuest } from './useOiledCrowStoryQuest';
import { useWhiteFoxStoryQuest } from './useWhiteFoxStoryQuest';
import type { useFirstAnomalyQuest } from './useFirstAnomalyQuest';

export function useHomeScreenStoryQuests(input: {
  firstAnomalyQuest: ReturnType<typeof useFirstAnomalyQuest>;
  location: { latitude: number; longitude: number } | null;
  whiteFoxStory: WhiteFoxStorySave;
  setWhiteFoxStory: Dispatch<SetStateAction<WhiteFoxStorySave>>;
  bumblebeeStory: BumblebeeStorySave;
  setBumblebeeStory: Dispatch<SetStateAction<BumblebeeStorySave>>;
  animonStory: AnimonStorySave;
  setAnimonStory: Dispatch<SetStateAction<AnimonStorySave>>;
  oiledCrowStory: OiledCrowStorySave;
  setOiledCrowStory: Dispatch<SetStateAction<OiledCrowStorySave>>;
  activeSpawns: SpawnedCreature[];
  careDiary: CareDiaryEntry[];
  setCareDiary: Dispatch<SetStateAction<CareDiaryEntry[]>>;
  tutorialCompleted: boolean;
  isHydrated: boolean;
  creatureCareDistanceBypass: boolean;
  lastSpawnRefreshAt: number;
  activeBuffs: ActiveBuffsSave;
  waterAvailable: number;
  consumeWater: (amount?: number) => void;
  t: LocaleStrings;
}) {
  const whiteFoxQuest = useWhiteFoxStoryQuest({
    location: input.location,
    whiteFoxStory: input.whiteFoxStory,
    setWhiteFoxStory: input.setWhiteFoxStory,
    tutorialCompleted: input.tutorialCompleted,
    isHydrated: input.isHydrated,
    creatureCareDistanceBypass: input.creatureCareDistanceBypass,
    lastSpawnRefreshAt: input.lastSpawnRefreshAt,
    activeBuffs: input.activeBuffs,
    t: input.t,
  });

  const bumblebeeQuest = useBumblebeeStoryQuest({
    location: input.location,
    bumblebeeStory: input.bumblebeeStory,
    setBumblebeeStory: input.setBumblebeeStory,
    activeSpawns: input.activeSpawns,
    careDiary: input.careDiary,
    setCareDiary: input.setCareDiary,
    tutorialCompleted:
      input.tutorialCompleted && input.whiteFoxStory.stage === 'chapter1_done',
    isHydrated: input.isHydrated,
    creatureCareDistanceBypass: input.creatureCareDistanceBypass,
    lastSpawnRefreshAt: input.lastSpawnRefreshAt,
    activeBuffs: input.activeBuffs,
    t: input.t,
  });

  const animonQuest = useAnimonStoryQuest({
    location: input.location,
    animonStory: input.animonStory,
    setAnimonStory: input.setAnimonStory,
    setCareDiary: input.setCareDiary,
    tutorialCompleted:
      input.tutorialCompleted && input.bumblebeeStory.stage === 'chapter1_done',
    isHydrated: input.isHydrated,
    creatureCareDistanceBypass: input.creatureCareDistanceBypass,
    lastSpawnRefreshAt: input.lastSpawnRefreshAt,
    activeBuffs: input.activeBuffs,
    t: input.t,
  });

  const oiledCrowQuest = useOiledCrowStoryQuest({
    location: input.location,
    oiledCrowStory: input.oiledCrowStory,
    setOiledCrowStory: input.setOiledCrowStory,
    setCareDiary: input.setCareDiary,
    tutorialCompleted:
      input.tutorialCompleted && input.animonStory.stage === 'chapter1_done',
    isHydrated: input.isHydrated,
    creatureCareDistanceBypass: input.creatureCareDistanceBypass,
    lastSpawnRefreshAt: input.lastSpawnRefreshAt,
    activeBuffs: input.activeBuffs,
    waterAvailable: input.waterAvailable,
    consumeWater: input.consumeWater,
    t: input.t,
  });

  const storyQuestLayer = useMemo((): HomeMapLayerProps['storyQuestLayer'] => {
    const wf = whiteFoxQuest.storyMapLayer;
    const storyMarkers: NonNullable<HomeMapLayerProps['storyQuestLayer']>['storyMarkers'] = [];

    if (wf?.whiteFoxSpawn && wf.whiteFoxImage) {
      storyMarkers.push({
        spawn: wf.whiteFoxSpawn,
        image: wf.whiteFoxImage,
        variant: 'white_fox_glow',
        onPress: wf.onWhiteFoxPress,
      });
    }

    if (bumblebeeQuest.storyMapMarker) {
      storyMarkers.push(bumblebeeQuest.storyMapMarker);
    }

    if (animonQuest.storyMapMarker) {
      storyMarkers.push(animonQuest.storyMapMarker);
    }

    if (oiledCrowQuest.storyMapMarker) {
      storyMarkers.push(oiledCrowQuest.storyMapMarker);
    }

    const anomalySpawn = input.firstAnomalyQuest.save.spawn;
    if (storyMarkers.length === 0 && !(wf?.partPickups?.length) && !anomalySpawn) return null;

    return {
      storyMarkers,
      partPickups: wf?.partPickups ?? [],
      onStoryPartPress: wf?.onStoryPartPress ?? (() => undefined),
      firstAnomaly: anomalySpawn
        ? {
            latitude: anomalySpawn.latitude,
            longitude: anomalySpawn.longitude,
            onPress: input.firstAnomalyQuest.openEncounter,
          }
        : null,
    };
  }, [
    animonQuest.storyMapMarker,
    bumblebeeQuest.storyMapMarker,
    oiledCrowQuest.storyMapMarker,
    input.firstAnomalyQuest.openEncounter,
    input.firstAnomalyQuest.save.spawn,
    whiteFoxQuest.storyMapLayer,
  ]);

  return {
    whiteFoxQuest,
    bumblebeeQuest,
    animonQuest,
    oiledCrowQuest,
    storyQuestLayer,
  };
}
