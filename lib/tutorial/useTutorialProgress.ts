import { useCallback, useEffect, useRef, useState } from 'react';

import { getInitialTutorialStep } from '../../features/tutorial/tutorial.steps';
import { patchSave } from '../storage/save.repository';
import type { TutorialStepId } from '../shared/types';

type UseTutorialProgressArgs = {
  isHydrated: boolean;
  onboarded: boolean;
  hasLocation: boolean;
  initialCompleted: boolean;
  initialStep: TutorialStepId | null;
};

export function useTutorialProgress({
  isHydrated,
  onboarded,
  hasLocation,
  initialCompleted,
  initialStep,
}: UseTutorialProgressArgs) {
  const [tutorialCompleted, setTutorialCompleted] = useState(initialCompleted);
  const [tutorialStep, setTutorialStep] = useState<TutorialStepId | null>(initialStep);
  const bootstrappedRef = useRef(false);

  useEffect(() => {
    if (!isHydrated || bootstrappedRef.current) return;
    bootstrappedRef.current = true;
    setTutorialCompleted(initialCompleted);
    if (initialCompleted) {
      setTutorialStep(null);
      return;
    }
    setTutorialStep(initialStep ?? getInitialTutorialStep(hasLocation));
  }, [hasLocation, initialCompleted, initialStep, isHydrated]);

  const persist = useCallback(async (patch: { tutorialCompleted?: boolean; tutorialStep?: TutorialStepId | null }) => {
    try {
      await patchSave(patch);
    } catch (e) {
      console.warn('Tutorial save error', e);
    }
  }, []);

  const setStep = useCallback(
    (step: TutorialStepId | null) => {
      setTutorialStep(step);
      void persist({ tutorialStep: step });
    },
    [persist]
  );

  const completeTutorial = useCallback(() => {
    setTutorialCompleted(true);
    setTutorialStep(null);
    void persist({ tutorialCompleted: true, tutorialStep: null });
  }, [persist]);

  const skipTutorial = useCallback(() => {
    completeTutorial();
  }, [completeTutorial]);

  const resetTutorial = useCallback(
    (step: TutorialStepId) => {
      setTutorialCompleted(false);
      setTutorialStep(step);
      void persist({ tutorialCompleted: false, tutorialStep: step });
    },
    [persist]
  );

  const isActive = onboarded && isHydrated && !tutorialCompleted;

  return {
    isActive,
    tutorialCompleted,
    tutorialStep,
    setStep,
    completeTutorial,
    skipTutorial,
    resetTutorial,
  };
}
