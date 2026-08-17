import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, appToast } from '../../lib/ui/appAlert';
import { useTutorialProgress } from '../../lib/tutorial/useTutorialProgress';
import { useOnboardingGate } from '../../lib/onboarding/OnboardingGateContext';
import { useFeatureGate } from '../../lib/tutorial/FeatureGateContext';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import type { SpawnedCreature, TutorialStepId } from '../../lib/shared/types';
import type { UserLocationSource } from '../location/useLocationState';

import {
  buildTutorialCreatureSpawn,
  computeTutorialCreatureCoordinate,
  computeTutorialFeedCoordinate,
  computeTutorialTrashCoordinate,
  resolveTutorialAnchor,
  TUTORIAL_CREATURE_SPAWN_ID,
  type MapCoordinate,
} from './tutorialSpawns';
import { getInitialTutorialStep, getNextTutorialStep, getTutorialStepConfig } from './tutorial.steps';
import {
  FREEDOM_FEATURE_UNLOCKS,
  getFeatureUnlocksForTutorialStep,
} from './tutorial.progression';
import type { TutorialHighlightZone } from './tutorial.types';

type TutorialProviderProps = {
  children: React.ReactNode;
  isHydrated: boolean;
  initialCompleted: boolean;
  initialStep: TutorialStepId | null;
  location: MapCoordinate | null;
  locationSource: UserLocationSource;
  isLocationFallback: boolean;
  onRequestLocationPermission: () => void;
  t: LocaleStrings | null;
  onGrantTutorialReward: (grant: { dobri: number; xp: number }) => Promise<void>;
  onTutorialCreatureSpawn: (spawn: SpawnedCreature) => void;
  feedCount: number;
  onTutorialDevReset?: () => void;
  onTutorialCompleted?: () => void;
};

type TutorialContextValue = {
  isActive: boolean;
  step: TutorialStepId | null;
  highlight: TutorialHighlightZone;
  showSkip: boolean;
  showTutorialTrash: boolean;
  showTutorialCleanupSheet: boolean;
  tutorialTrashCoordinate: MapCoordinate | null;
  showTutorialFeed: boolean;
  tutorialFeedCoordinate: MapCoordinate | null;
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
  locationRequesting: boolean;
  locationDenied: boolean;
  tutorialRewardSubmitting: boolean;
  resetTutorialForDev: () => void;
};

const TutorialContext = createContext<TutorialContextValue | null>(null);

export function TutorialProvider({
  children,
  isHydrated,
  initialCompleted,
  initialStep,
  location,
  locationSource,
  isLocationFallback,
  onRequestLocationPermission,
  t,
  onGrantTutorialReward,
  onTutorialCreatureSpawn,
  feedCount,
  onTutorialDevReset,
  onTutorialCompleted,
}: TutorialProviderProps) {
  const { onboarded, setTutorialCompleted } = useOnboardingGate();
  const { unlockFeatures } = useFeatureGate();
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
    unlockFeatures(FREEDOM_FEATURE_UNLOCKS);
    completeTutorial();
    setTutorialCompleted(true);
    onTutorialCompleted?.();
  }, [completeTutorial, onTutorialCompleted, setTutorialCompleted, unlockFeatures]);

  const finishSkip = useCallback(() => {
    unlockFeatures(FREEDOM_FEATURE_UNLOCKS);
    skipTutorial();
    setTutorialCompleted(true);
    onTutorialCompleted?.();
  }, [onTutorialCompleted, setTutorialCompleted, skipTutorial, unlockFeatures]);

  const [tutorialAnchor, setTutorialAnchor] = useState<MapCoordinate | null>(null);
  const [tutorialFeedCoordinate, setTutorialFeedCoordinate] = useState<MapCoordinate | null>(null);
  const [locationRequesting, setLocationRequesting] = useState(false);
  const [locationDenied, setLocationDenied] = useState(false);
  const [tutorialRewardSubmitting, setTutorialRewardSubmitting] = useState(false);
  const creatureSpawnedRef = useRef(false);
  const tutorialFeedSpawnedRef = useRef(false);
  const anchorLockedRef = useRef(false);
  const trainingRewardGrantedRef = useRef(false);

  const lockTutorialAnchor = useCallback(() => {
    const anchor = resolveTutorialAnchor(location, isLocationFallback);
    if (!anchor) return null;
    anchorLockedRef.current = true;
    setTutorialAnchor(anchor);
    return anchor;
  }, [isLocationFallback, location]);

  useEffect(() => {
    if (!isActive) return;
    if (anchorLockedRef.current) return;
    if (tutorialStep === 'eva_wakeup' || tutorialStep === 'enable_location') return;
    if (location) {
      lockTutorialAnchor();
    }
  }, [isActive, location, lockTutorialAnchor, tutorialStep]);

  useEffect(() => {
    if (!isActive || anchorLockedRef.current) return;
    if (
      tutorialStep === 'locate_self' ||
      tutorialStep === 'training_marker' ||
      tutorialStep === 'training_cleanup' ||
      tutorialStep === 'meet_creature'
    ) {
      lockTutorialAnchor();
    }
  }, [isActive, lockTutorialAnchor, tutorialStep]);

  useEffect(() => {
    if (!isActive || tutorialStep !== 'enable_location') return;
    if (hasLocation) {
      setLocationRequesting(false);
      setLocationDenied(false);
      setStep('locate_self');
      return;
    }
    if (
      locationRequesting &&
      (locationSource === 'denied' || locationSource === 'unavailable')
    ) {
      setLocationRequesting(false);
      setLocationDenied(true);
    }
  }, [hasLocation, isActive, locationRequesting, locationSource, setStep, tutorialStep]);

  useEffect(() => {
    if (!isActive) return;
    unlockFeatures(getFeatureUnlocksForTutorialStep(tutorialStep));
  }, [isActive, tutorialStep, unlockFeatures]);

  const tutorialTrashCoordinate = useMemo(() => {
    if (!isActive) return null;
    if (tutorialStep !== 'training_marker' && tutorialStep !== 'training_cleanup') return null;
    const anchor = tutorialAnchor ?? location ?? resolveTutorialAnchor(null, isLocationFallback);
    if (!anchor) return null;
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
    const anchor = tutorialAnchor ?? location ?? resolveTutorialAnchor(null, isLocationFallback);
    if (!anchor) return;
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
    if (tutorialStep === 'eva_wakeup') {
      if (hasLocation) {
        lockTutorialAnchor();
        setStep('locate_self');
      } else {
        setStep('enable_location');
      }
      return;
    }
    if (tutorialStep === 'locate_self') {
      lockTutorialAnchor();
      setStep('training_marker');
      return;
    }
    if (tutorialStep === 'freedom') {
      finishTutorial();
      return;
    }
    const next = getNextTutorialStep(tutorialStep);
    advanceTo(next);
  }, [advanceTo, finishTutorial, hasLocation, lockTutorialAnchor, setStep, tutorialStep]);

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
    if (tutorialStep !== 'training_marker') return;
    setStep('training_cleanup');
  }, [setStep, tutorialStep]);

  const confirmTutorialCleanup = useCallback(async () => {
    if (tutorialStep !== 'training_cleanup' || trainingRewardGrantedRef.current) return;
    trainingRewardGrantedRef.current = true;
    setTutorialRewardSubmitting(true);
    try {
      await onGrantTutorialReward({ dobri: 10, xp: 5 });
      setStep('reward_dobri');
    } catch (error) {
      trainingRewardGrantedRef.current = false;
      console.warn('Tutorial reward error', error);
    } finally {
      setTutorialRewardSubmitting(false);
    }
  }, [onGrantTutorialReward, setStep, tutorialStep]);

  const dismissTutorialCleanupSheet = useCallback(() => {
    if (tutorialStep === 'training_cleanup') {
      setStep('training_marker');
    }
  }, [setStep, tutorialStep]);

  const onCreatureMarkerPress = useCallback(
    (spawnId: string) => {
      if (spawnId !== TUTORIAL_CREATURE_SPAWN_ID) return;
      if (tutorialStep === 'meet_creature' || tutorialStep === 'care_action') {
        if (tutorialStep === 'meet_creature') {
          setStep('care_action');
        }
      }
    },
    [setStep, tutorialStep]
  );

  const onCareComplete = useCallback(() => {
    if (tutorialStep !== 'care_action' && tutorialStep !== 'meet_creature') return;
    setStep('freedom');
  }, [setStep, tutorialStep]);

  const notifyNeedFeedForCare = useCallback(() => {
    if (tutorialStep !== 'care_action' && tutorialStep !== 'meet_creature') return;
    if (t) {
      appToast(t.alertNoFeed, { tone: 'warning' });
    }

    const anchor = tutorialAnchor ?? location ?? resolveTutorialAnchor(null, isLocationFallback);
    if (!anchor) return;
    if (!tutorialFeedSpawnedRef.current) {
      tutorialFeedSpawnedRef.current = true;
      setTutorialFeedCoordinate(computeTutorialFeedCoordinate(anchor));
    }

    setStep('find_feed');
  }, [isLocationFallback, location, setStep, t, tutorialAnchor, tutorialStep]);

  useEffect(() => {
    if (!isActive || tutorialStep !== 'find_feed') return;
    if (tutorialFeedSpawnedRef.current && tutorialFeedCoordinate) return;

    const anchor = tutorialAnchor ?? location ?? resolveTutorialAnchor(null, isLocationFallback);
    if (!anchor) return;
    tutorialFeedSpawnedRef.current = true;
    setTutorialFeedCoordinate(computeTutorialFeedCoordinate(anchor));
  }, [
    isActive,
    isLocationFallback,
    location,
    tutorialAnchor,
    tutorialFeedCoordinate,
    tutorialStep,
  ]);

  useEffect(() => {
    if (!isActive || tutorialStep !== 'find_feed') return;
    if (feedCount > 0) {
      setStep('meet_creature');
    }
  }, [feedCount, isActive, setStep, tutorialStep]);

  const requestLocationAndContinue = useCallback(async () => {
    if (locationRequesting) return;
    setLocationRequesting(true);
    setLocationDenied(false);
    onRequestLocationPermission();
  }, [locationRequesting, onRequestLocationPermission]);

  const resetTutorialForDev = useCallback(() => {
    anchorLockedRef.current = false;
    setTutorialAnchor(null);
    creatureSpawnedRef.current = false;
    tutorialFeedSpawnedRef.current = false;
    trainingRewardGrantedRef.current = false;
    setTutorialFeedCoordinate(null);
    setLocationDenied(false);
    setLocationRequesting(false);
    setTutorialRewardSubmitting(false);
    setTutorialCompleted(false);
    onTutorialDevReset?.();
    const nextStep = getInitialTutorialStep(hasLocation);
    resetTutorial(nextStep);
  }, [hasLocation, onTutorialDevReset, resetTutorial, setTutorialCompleted]);

  const shouldAllowCreaturePress = useCallback(
    (spawnId: string) => {
      if (!isActive || !tutorialStep) return true;
      if (spawnId === TUTORIAL_CREATURE_SPAWN_ID) {
        return tutorialStep === 'meet_creature' || tutorialStep === 'care_action';
      }
      if (tutorialStep === 'care_action' || tutorialStep === 'find_feed') return false;
      if (
        [
          'eva_wakeup',
          'enable_location',
          'locate_self',
          'training_marker',
          'training_cleanup',
          'reward_dobri',
        ].includes(tutorialStep)
      ) {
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
      showTutorialTrash: isActive && tutorialStep === 'training_marker',
      showTutorialFeed:
        isActive && tutorialStep === 'find_feed' && feedCount <= 0 && tutorialFeedCoordinate != null,
      tutorialFeedCoordinate:
        isActive && tutorialStep === 'find_feed' && feedCount <= 0 ? tutorialFeedCoordinate : null,
      showTutorialCleanupSheet: isActive && tutorialStep === 'training_cleanup',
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
        ['training_marker', 'training_cleanup', 'meet_creature', 'find_feed', 'care_action'].includes(
          tutorialStep
        ),
      allowFeedSpotsOnly: isActive && tutorialStep === 'find_feed',
      locationRequesting,
      locationDenied,
      tutorialRewardSubmitting,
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
      shouldAllowCreaturePress,
      locationDenied,
      locationRequesting,
      tutorialRewardSubmitting,
      skipWithConfirm,
      stepConfig,
      tutorialFeedCoordinate,
      tutorialStep,
      tutorialTrashCoordinate,
      feedCount,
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
      showTutorialFeed: false,
      tutorialFeedCoordinate: null,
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
      locationRequesting: false,
      locationDenied: false,
      tutorialRewardSubmitting: false,
      resetTutorialForDev: () => {},
    };
  }
  return ctx;
}
