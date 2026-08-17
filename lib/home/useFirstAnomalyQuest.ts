import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';

import {
  acknowledgeFirstAnomalyOmen,
  completeFirstAnomalyCleanse,
  createFirstAnomalySpawn,
  manifestFirstAnomaly,
  recordFirstAnomalyDigitalTrace,
  recordFirstAnomalyVerifiedCleanup,
} from '../../features/storyQuests/firstAnomaly/firstAnomaly.logic';
import {
  FIRST_ANOMALY_REWARD_DOBRI,
  FIRST_ANOMALY_REWARD_XP,
} from '../../features/storyQuests/firstAnomaly/firstAnomaly.constants';
import { mergeFeatureUnlocks } from '../../features/tutorial/tutorial.progression';
import type { FirstAnomalyStorySave } from '../shared/storyQuest.types';
import { updateSave } from '../storage/storage';
import { appToast } from '../ui/appAlert';

export function useFirstAnomalyQuest(input: {
  save: FirstAnomalyStorySave;
  setSave: Dispatch<SetStateAction<FirstAnomalyStorySave>>;
  location: { latitude: number; longitude: number } | null;
  tutorialCompleted: boolean;
  workbenchPlaced: boolean;
  consumeDigitalTraceEnergy: () => boolean;
  setDobri: Dispatch<SetStateAction<number>>;
  setTotalDobri: Dispatch<SetStateAction<number>>;
  setXp: Dispatch<SetStateAction<number>>;
  animateReward: () => void;
  playRewardSound: () => void;
}) {
  const [encounterOpen, setEncounterOpen] = useState(false);
  const saveRef = useRef(input.save);
  saveRef.current = input.save;

  useEffect(() => {
    if (!input.location || !input.save.omenSeenAt) return;
    input.setSave((current) =>
      manifestFirstAnomaly({
        save: current,
        latitude: input.location!.latitude,
        longitude: input.location!.longitude,
        tutorialCompleted: input.tutorialCompleted,
        workbenchPlaced: input.workbenchPlaced,
      })
    );
  }, [
    input.location,
    input.save.omenSeenAt,
    input.setSave,
    input.tutorialCompleted,
    input.workbenchPlaced,
  ]);

  const consumeDigitalTraceEnergy = useCallback((): boolean => {
    if (!input.consumeDigitalTraceEnergy()) return false;
    input.setSave((current) => recordFirstAnomalyDigitalTrace(current));
    return true;
  }, [input.consumeDigitalTraceEnergy, input.setSave]);

  const recordVerifiedCleanup = useCallback(() => {
    input.setSave((current) => recordFirstAnomalyVerifiedCleanup(current));
  }, [input.setSave]);

  const acknowledgeOmen = useCallback(() => {
    input.setSave((current) => acknowledgeFirstAnomalyOmen(current));
  }, [input.setSave]);

  const completeCleanse = useCallback(async (): Promise<boolean> => {
    const local = saveRef.current;
    if (local.stage !== 'manifested') return false;

    let granted = false;
    const next = await updateSave((current) => {
      if (current.storyQuests.firstAnomaly.stage === 'cleansed') return {};
      granted = true;
      const completed = completeFirstAnomalyCleanse(local);
      return {
        dobri: current.dobri + FIRST_ANOMALY_REWARD_DOBRI,
        totalDobri: current.totalDobri + FIRST_ANOMALY_REWARD_DOBRI,
        xp: current.xp + FIRST_ANOMALY_REWARD_XP,
        storyQuests: {
          ...current.storyQuests,
          firstAnomaly: completed,
        },
        unlockedFeatures: mergeFeatureUnlocks(current.unlockedFeatures, [
          'profile',
          'diary',
        ]),
      };
    });

    if (!granted) return false;
    input.setSave(next.storyQuests.firstAnomaly);
    input.setDobri(next.dobri);
    input.setTotalDobri(next.totalDobri);
    input.setXp(next.xp);
    input.animateReward();
    input.playRewardSound();
    return true;
  }, [
    input.animateReward,
    input.playRewardSound,
    input.setDobri,
    input.setSave,
    input.setTotalDobri,
    input.setXp,
  ]);

  const devSpawnFirstAnomaly = useCallback(() => {
    if (!input.location) {
      appToast('DEV: no location yet');
      return;
    }
    const now = Date.now();
    input.setSave((current) => ({
      ...current,
      stage: 'manifested',
      pressure: 10,
      omenSeenAt: current.omenSeenAt ?? now,
      spawn: createFirstAnomalySpawn({
        latitude: input.location!.latitude,
        longitude: input.location!.longitude,
        now,
        radius: 24,
      }),
      firstCleansedAt: undefined,
    }));
    setEncounterOpen(false);
  }, [input.location, input.setSave]);

  return {
    save: input.save,
    showOmen: input.save.stage === 'omen' && !input.save.omenSeenAt,
    acknowledgeOmen,
    encounterOpen,
    openEncounter: () => setEncounterOpen(true),
    closeEncounter: () => setEncounterOpen(false),
    completeCleanse,
    consumeDigitalTraceEnergy,
    recordVerifiedCleanup,
    devSpawnFirstAnomaly,
  };
}
