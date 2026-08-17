import { useCallback, useRef } from 'react';

import type { Creature, SpawnedCreature, TutorialStepId } from '../shared/types';

export function useHomeScreenTutorialRefs(input: {
  setCreatureCooldowns: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  setSelectedCreature: React.Dispatch<React.SetStateAction<Creature | null>>;
  setSelectedSpawn: React.Dispatch<React.SetStateAction<SpawnedCreature | null>>;
  setTutorialSaveCompleted: React.Dispatch<React.SetStateAction<boolean>>;
  setTutorialSaveStep: React.Dispatch<React.SetStateAction<TutorialStepId | null>>;
}) {
  const tutorialCareCompleteRef = useRef<(() => void) | undefined>(undefined);
  const tutorialNeedFeedRef = useRef<(() => boolean) | undefined>(undefined);

  const bindTutorialCareComplete = useCallback((handler: (() => void) | undefined) => {
    tutorialCareCompleteRef.current = handler;
  }, []);

  const bindTutorialNeedFeed = useCallback((handler: (() => boolean) | undefined) => {
    tutorialNeedFeedRef.current = handler;
  }, []);

  const resetTutorialRuntimeState = useCallback(() => {
    input.setCreatureCooldowns({});
    input.setSelectedCreature(null);
    input.setSelectedSpawn(null);
    input.setTutorialSaveCompleted(false);
    input.setTutorialSaveStep('eva_wakeup');
  }, [
    input.setCreatureCooldowns,
    input.setSelectedCreature,
    input.setSelectedSpawn,
    input.setTutorialSaveCompleted,
    input.setTutorialSaveStep,
  ]);

  const completeTutorialRuntimeState = useCallback(() => {
    input.setTutorialSaveCompleted(true);
    input.setTutorialSaveStep(null);
  }, [input.setTutorialSaveCompleted, input.setTutorialSaveStep]);

  return {
    tutorialCareCompleteRef,
    tutorialNeedFeedRef,
    bindTutorialCareComplete,
    bindTutorialNeedFeed,
    resetTutorialRuntimeState,
    completeTutorialRuntimeState,
  };
}
