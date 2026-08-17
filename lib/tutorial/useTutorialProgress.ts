import { useCallback, useEffect, useRef, useState } from 'react';

import { getInitialTutorialStep } from '../../features/tutorial/tutorial.steps';
import {
  TUTORIAL_V2_VERSION,
  getTutorialChapter,
} from '../../features/tutorial/tutorial.progression';
import { patchSave } from '../storage/save.repository';
import type { TutorialStepId } from '../shared/types';

type UseTutorialProgressArgs = {
  isHydrated: boolean;
  onboarded: boolean;
  hasLocation: boolean;
  initialCompleted: boolean;
  initialStep: TutorialStepId | null;
  initialCompletedSteps?: TutorialStepId[];
};

export function useTutorialProgress({
  isHydrated,
  onboarded,
  hasLocation,
  initialCompleted,
  initialStep,
  initialCompletedSteps = [],
}: UseTutorialProgressArgs) {
  const [tutorialCompleted, setTutorialCompleted] = useState(initialCompleted);
  const [tutorialStep, setTutorialStep] = useState<TutorialStepId | null>(initialStep);
  const [completedSteps, setCompletedSteps] =
    useState<TutorialStepId[]>(initialCompletedSteps);
  const bootstrappedRef = useRef(false);
  const tutorialStepRef = useRef<TutorialStepId | null>(initialStep);
  const completedStepsRef = useRef<TutorialStepId[]>(initialCompletedSteps);

  useEffect(() => {
    if (!isHydrated || bootstrappedRef.current) return;
    bootstrappedRef.current = true;
    setTutorialCompleted(initialCompleted);
    setCompletedSteps(initialCompletedSteps);
    completedStepsRef.current = initialCompletedSteps;
    if (initialCompleted) {
      setTutorialStep(null);
      tutorialStepRef.current = null;
      return;
    }
    const bootStep = initialStep ?? getInitialTutorialStep(hasLocation);
    setTutorialStep(bootStep);
    tutorialStepRef.current = bootStep;
  }, [hasLocation, initialCompleted, initialCompletedSteps, initialStep, isHydrated]);

  const persist = useCallback(
    async (patch: Parameters<typeof patchSave>[0]) => {
      try {
        await patchSave(patch);
      } catch (error) {
        console.warn('Tutorial save error', error);
      }
    },
    []
  );

  const setStep = useCallback(
    (nextStep: TutorialStepId | null) => {
      const currentStep = tutorialStepRef.current;
      if (currentStep === nextStep) return;
      const nextCompleted = currentStep
        ? [...new Set([...completedStepsRef.current, currentStep])]
        : completedStepsRef.current;
      tutorialStepRef.current = nextStep;
      completedStepsRef.current = nextCompleted;
      setTutorialStep(nextStep);
      setCompletedSteps(nextCompleted);
      void persist({
        tutorialVersion: TUTORIAL_V2_VERSION,
        tutorialStep: nextStep,
        tutorialChapter: getTutorialChapter(nextStep),
        completedTutorialSteps: nextCompleted,
      });
    },
    [persist]
  );

  const completeTutorial = useCallback(() => {
    const currentStep = tutorialStepRef.current;
    const nextCompleted = currentStep
      ? [...new Set([...completedStepsRef.current, currentStep])]
      : completedStepsRef.current;
    completedStepsRef.current = nextCompleted;
    tutorialStepRef.current = null;
    setCompletedSteps(nextCompleted);
    setTutorialCompleted(true);
    setTutorialStep(null);
    void persist({
      tutorialVersion: TUTORIAL_V2_VERSION,
      tutorialCompleted: true,
      tutorialStep: null,
      tutorialChapter: 'freedom',
      completedTutorialSteps: nextCompleted,
      firstRealActionState: 'offered',
    });
  }, [persist]);

  const skipTutorial = useCallback(() => {
    completeTutorial();
  }, [completeTutorial]);

  const resetTutorial = useCallback(
    (step: TutorialStepId) => {
      setTutorialCompleted(false);
      setTutorialStep(step);
      setCompletedSteps([]);
      tutorialStepRef.current = step;
      completedStepsRef.current = [];
      void persist({
        tutorialVersion: TUTORIAL_V2_VERSION,
        tutorialCompleted: false,
        tutorialStep: step,
        tutorialChapter: getTutorialChapter(step),
        completedTutorialSteps: [],
        firstRealActionState: 'not_started',
      });
    },
    [persist]
  );

  const isActive = onboarded && isHydrated && !tutorialCompleted;

  return {
    isActive,
    tutorialCompleted,
    tutorialStep,
    completedSteps,
    setStep,
    completeTutorial,
    skipTutorial,
    resetTutorial,
  };
}
