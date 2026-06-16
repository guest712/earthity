import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert } from 'react-native';
import * as Location from 'expo-location';

import { useTutorialProgress } from '../../lib/tutorial/useTutorialProgress';
import { useOnboardingGate } from '../../lib/onboarding/OnboardingGateContext';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import type { SpawnedCreature, TutorialStepId } from '../../lib/shared/types';

import {
  buildTutorialCreatureSpawn,
  computeTutorialCreatureCoordinate,
  computeTutorialTrashCoordinate,
  resolveTutorialAnchor,
  TUTORIAL_CREATURE_SPAWN_ID,
  type MapCoordinate,
} from './tutorialSpawns';
import { getInitialTutorialStep, getNextTutorialStep, getTutorialStepConfig } from './tutorial.steps';
import type { TutorialHighlightZone } from './tutorial.types';

type TutorialProviderProps = {
  children: React.ReactNode;
  isHydrated: boolean;
  initialCompleted: boolean;
  initialStep: TutorialStepId | null;
  location: MapCoordinate | null;
  isLocationFallback: boolean;
  t: LocaleStrings | null;
  onGrantCleanupReward: (grant: { dobri: number; xp: number }) => void;
  onTutorialCreatureSpawn: (spawn: SpawnedCreature) => void;
  feedCount: number;
  onResetTutorialState?: () => void;
};

type TutorialContextValue = {
  isActive: boolean;
  step: TutorialStepId | null;
  highlight: TutorialHighlightZone;
  showSkip: boolean;
  showTutorialTrash: boolean;
  showTutorialCleanupSheet: boolean;
  tutorialTrashCoordinate: MapCoordinate | null;
  tutorialCreatureSpawnId: string;
  advanceWithButton: () => void;
  skipWithConfirm: () => void;
  requestLocationAndContinue: () => Promise<void>;
  onTrashMarkerPress: () => void;
  confirmTutorialCleanup: () => void;
  dismissTutorialCleanupSheet: () => void;
  onCreatureMarkerPress: (spawnId: string) => void;
  onCareComplete: () => void;
  notifyNeedFeedForCare: () => void;
  shouldAllowCreaturePress: (spawnId: string) => boolean;
  shouldBlockNonTutorialMapInteractions: boolean;
  allowFeedSpotsOnly: boolean;
  resetTutorialForDev: () => void;
};

const TutorialContext = createContext<TutorialContextValue | null>(null);

export function TutorialProvider({
  children,
  isHydrated,
  initialCompleted,
  initialStep,
  location,
  isLocationFallback,
  t,
  onGrantCleanupReward,
  onTutorialCreatureSpawn,
  feedCount,
}: TutorialProviderProps) {
  const { onboarded, setTutorialCompleted } = useOnboardingGate();
  const hasLocation = location != null;

  const { isActive, tutorialStep, setStep, completeTutorial, skipTutorial, resetTutorial } =
    useTutorialProgress({
    isHydrated,
    onboarded,
    hasLocation,
    initialCompleted,
    initialStep,
  });

  const finishTutorial = useCallback(() => {
    completeTutorial();
    setTutorialCompleted(true);
  }, [completeTutorial, setTutorialCompleted]);

  const finishSkip = useCallback(() => {
    skipTutorial();
    setTutorialCompleted(true);
  }, [setTutorialCompleted, skipTutorial]);

  const [tutorialAnchor, setTutorialAnchor] = useState<MapCoordinate | null>(null);
  const [showTutorialCleanupSheet, setShowTutorialCleanupSheet] = useState(false);
  const creatureSpawnedRef = useRef(false);
  const anchorLockedRef = useRef(false);

  const lockTutorialAnchor = useCallback(() => {
    const anchor = resolveTutorialAnchor(location, isLocationFallback);
    anchorLockedRef.current = true;
    setTutorialAnchor(anchor);
    return anchor;
  }, [isLocationFallback, location]);

  useEffect(() => {
    if (!isActive) return;
    if (anchorLockedRef.current) return;
    if (tutorialStep === 'enable_location') return;
    if (location) {
      lockTutorialAnchor();
    }
  }, [isActive, location, lockTutorialAnchor, tutorialStep]);

  useEffect(() => {
    if (!isActive || anchorLockedRef.current) return;
    if (tutorialStep === 'see_trash' || tutorialStep === 'cleanup_sheet' || tutorialStep === 'meet_creature') {
      lockTutorialAnchor();
    }
  }, [isActive, lockTutorialAnchor, tutorialStep]);

  useEffect(() => {
    if (!isActive || tutorialStep !== 'enable_location' || !hasLocation) return;
    setStep('intro');
  }, [hasLocation, isActive, setStep, tutorialStep]);

  const tutorialTrashCoordinate = useMemo(() => {
    if (!isActive) return null;
    if (tutorialStep !== 'see_trash' && tutorialStep !== 'cleanup_sheet') return null;
    const anchor = location ?? tutorialAnchor ?? resolveTutorialAnchor(null, isLocationFallback);
    return computeTutorialTrashCoordinate(anchor);
  }, [isActive, isLocationFallback, location, tutorialAnchor, tutorialStep]);

  const advanceTo = useCallback(
    (next: TutorialStepId | null) => {
      if (!next) {
        finishTutorial();
        return;
      }
      setStep(next);
    },
    [finishTutorial, setStep]
  );

  const spawnTutorialCreature = useCallback(() => {
    if (creatureSpawnedRef.current) return;
    const anchor = location ?? tutorialAnchor ?? resolveTutorialAnchor(null, isLocationFallback);
    creatureSpawnedRef.current = true;
    const coord = computeTutorialCreatureCoordinate(anchor);
    onTutorialCreatureSpawn(buildTutorialCreatureSpawn(coord));
  }, [isLocationFallback, location, onTutorialCreatureSpawn, tutorialAnchor]);

  useEffect(() => {
    if (!isActive || tutorialStep !== 'meet_creature') return;
    spawnTutorialCreature();
  }, [isActive, spawnTutorialCreature, tutorialStep]);

  const advanceWithButton = useCallback(() => {
    if (!tutorialStep) return;
    if (tutorialStep === 'intro') {
      lockTutorialAnchor();
    }
    if (tutorialStep === 'done') {
      finishTutorial();
      return;
    }
    const next = getNextTutorialStep(tutorialStep);
    advanceTo(next);
  }, [advanceTo, finishTutorial, lockTutorialAnchor, tutorialStep]);

  const skipWithConfirm = useCallback(() => {
    if (!t) {
      finishSkip();
      return;
    }
    Alert.alert(t.tutorialSkipTitle, t.tutorialSkipMessage, [
      { text: t.no, style: 'cancel' },
      { text: t.tutorialSkipConfirm, style: 'destructive', onPress: finishSkip },
    ]);
  }, [finishSkip, t]);

  const onTrashMarkerPress = useCallback(() => {
    if (tutorialStep !== 'see_trash') return;
    setShowTutorialCleanupSheet(true);
    setStep('cleanup_sheet');
  }, [setStep, tutorialStep]);

  const confirmTutorialCleanup = useCallback(() => {
    onGrantCleanupReward({ dobri: 10, xp: 5 });
    setShowTutorialCleanupSheet(false);
    setStep('reward_dobri');
  }, [onGrantCleanupReward, setStep]);

  const dismissTutorialCleanupSheet = useCallback(() => {
    setShowTutorialCleanupSheet(false);
    if (tutorialStep === 'cleanup_sheet') {
      setStep('see_trash');
    }
  }, [setStep, tutorialStep]);

  const onCreatureMarkerPress = useCallback(
    (spawnId: string) => {
      if (tutorialStep !== 'meet_creature' || spawnId !== TUTORIAL_CREATURE_SPAWN_ID) return;
      setStep('care_action');
    },
    [setStep, tutorialStep]
  );

  const onCareComplete = useCallback(() => {
    if (tutorialStep !== 'care_action') return;
    setStep('done');
  }, [setStep, tutorialStep]);

  const notifyNeedFeedForCare = useCallback(() => {
    if (tutorialStep !== 'care_action') return;
    setStep('find_feed');
  }, [setStep, tutorialStep]);

  useEffect(() => {
    if (!isActive || tutorialStep !== 'find_feed') return;
    if (feedCount > 0) {
      setStep('meet_creature');
    }
  }, [feedCount, isActive, setStep, tutorialStep]);

  const requestLocationAndContinue = useCallback(async () => {
    try {
      await Location.requestForegroundPermissionsAsync();
    } catch (e) {
      console.warn('Tutorial location request error', e);
    }
    if (!tutorialAnchor) {
      setTutorialAnchor(resolveTutorialAnchor(location, true));
    }
    setStep('intro');
  }, [location, setStep, tutorialAnchor]);

  const resetTutorialForDev = useCallback(() => {
    anchorLockedRef.current = false;
    setTutorialAnchor(null);
    creatureSpawnedRef.current = false;
    setShowTutorialCleanupSheet(false);
    setTutorialCompleted(false);
    const nextStep = getInitialTutorialStep(hasLocation);
    resetTutorial(nextStep);
  }, [hasLocation, resetTutorial, setTutorialCompleted]);

  const shouldAllowCreaturePress = useCallback(
    (spawnId: string) => {
      if (!isActive || !tutorialStep) return true;
      if (tutorialStep === 'meet_creature') return spawnId === TUTORIAL_CREATURE_SPAWN_ID;
      if (tutorialStep === 'care_action' || tutorialStep === 'find_feed') return false;
      if (['intro', 'enable_location', 'see_trash', 'cleanup_sheet', 'reward_dobri'].includes(tutorialStep)) {
        return false;
      }
      return true;
    },
    [isActive, tutorialStep]
  );

  const stepConfig = tutorialStep ? getTutorialStepConfig(tutorialStep) : null;

  const value = useMemo(
    (): TutorialContextValue => ({
      isActive,
      step: isActive ? tutorialStep : null,
      highlight: stepConfig?.highlight ?? 'none',
      showSkip: Boolean(stepConfig?.showSkip),
      showTutorialTrash: isActive && tutorialStep === 'see_trash',
      showTutorialCleanupSheet,
      tutorialTrashCoordinate,
      tutorialCreatureSpawnId: TUTORIAL_CREATURE_SPAWN_ID,
      advanceWithButton,
      skipWithConfirm,
      requestLocationAndContinue,
      onTrashMarkerPress,
      confirmTutorialCleanup,
      dismissTutorialCleanupSheet,
      onCreatureMarkerPress,
      onCareComplete,
      notifyNeedFeedForCare,
      shouldAllowCreaturePress,
      shouldBlockNonTutorialMapInteractions:
        isActive &&
        tutorialStep != null &&
        ['see_trash', 'cleanup_sheet', 'meet_creature', 'find_feed', 'care_action'].includes(
          tutorialStep
        ),
      allowFeedSpotsOnly: isActive && tutorialStep === 'find_feed',
      resetTutorialForDev,
    }),
    [
      advanceWithButton,
      confirmTutorialCleanup,
      dismissTutorialCleanupSheet,
      isActive,
      onCareComplete,
      notifyNeedFeedForCare,
      onCreatureMarkerPress,
      onTrashMarkerPress,
      requestLocationAndContinue,
      resetTutorialForDev,
      notifyNeedFeedForCare,
      shouldAllowCreaturePress,
      showTutorialCleanupSheet,
      skipWithConfirm,
      stepConfig,
      tutorialStep,
      tutorialTrashCoordinate,
    ]
  );

  return <TutorialContext.Provider value={value}>{children}</TutorialContext.Provider>;
}

export function useTutorial(): TutorialContextValue {
  const ctx = useContext(TutorialContext);
  if (!ctx) {
    return {
      isActive: false,
      step: null,
      highlight: 'none',
      showSkip: false,
      showTutorialTrash: false,
      showTutorialCleanupSheet: false,
      tutorialTrashCoordinate: null,
      tutorialCreatureSpawnId: TUTORIAL_CREATURE_SPAWN_ID,
      advanceWithButton: () => {},
      skipWithConfirm: () => {},
      requestLocationAndContinue: async () => {},
      onTrashMarkerPress: () => {},
      confirmTutorialCleanup: () => {},
      dismissTutorialCleanupSheet: () => {},
      onCreatureMarkerPress: () => {},
      onCareComplete: () => {},
      notifyNeedFeedForCare: () => {},
      shouldAllowCreaturePress: () => true,
      shouldBlockNonTutorialMapInteractions: false,
      allowFeedSpotsOnly: false,
      resetTutorialForDev: () => {},
    };
  }
  return ctx;
}
