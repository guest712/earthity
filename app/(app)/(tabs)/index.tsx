import '../../../lib/dev/suppressExglConsoleNoise';

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';
import { Redirect, useRouter, type Href } from 'expo-router';

import OnboardingSlides from '../../../components/onboarding/OnboardingSlides';
import StarterAvatarPicker from '../../../components/onboarding/StarterAvatarPicker';
import WelcomeVideoScreen from '@/components/welcome/WelcomeVideoScreen';
import HomeScreenMapSection from '../../../components/home/HomeScreenMapSection';
import HomeHeader from '../../../components/home/HomeHeader';
import CreaturePopup from '../../../components/home/CreaturePopup';
import HomeLanguagePicker from '../../../components/home/HomeLanguagePicker';
import CleanupSpotSheet from '../../../components/home/CleanupSpotSheet';
import TutorialOverlay from '../../../components/tutorial/TutorialOverlay';
import TutorialCleanupSheet from '../../../components/tutorial/TutorialCleanupSheet';
import WhiteFoxEncounterSheet from '../../../components/story/WhiteFoxEncounterSheet';
import BumblebeeTapSheet from '../../../components/story/BumblebeeTapSheet';
import AnimonTapSheet from '../../../components/story/AnimonTapSheet';
import OiledCrowQuestSheet from '../../../components/story/OiledCrowQuestSheet';
import FirstAnomalyEncounterSheet, {
  FirstAnomalyOmenSheet,
} from '../../../components/story/FirstAnomalyEncounterSheet';
import { TutorialProvider, useTutorial } from '../../../features/tutorial/TutorialProvider';
import { homeScreenStyles as styles } from '../../../components/home/homeScreen.styles';
import { focusMapOnTutorialTargets } from '../../../lib/tutorial/focusTutorialMap';
import { TUTORIAL_FEED_PICKUP_AMOUNT } from '../../../features/tutorial/tutorialSpawns';
import { useHomeScreen } from '../../../lib/home/useHomeScreen';
import { useFeatureGate } from '../../../lib/tutorial/FeatureGateContext';
import { useEnergy } from '../../../features/energy/energy.context';
import EnergyJourneyOverlay from '../../../components/tutorial/EnergyJourneyOverlay';
import type { SolarPreviewMode } from '../../../lib/world/solarCycle';
import type { WeatherPreviewMode } from '../../../lib/world/regionalWeather';
import { useMapShellOverlay } from '../../../lib/map/MapShellOverlayContext';
import { useDevToolsHostSetter } from '../../../lib/dev/DevToolsHostContext';
import { appToast } from '../../../lib/ui/appAlert';

/**
 * Dev flag: keep false for normal app flow.
 * Toggle to true only when you want to boot directly into the 3D test route.
 */
const USE_3D_TEST_SCREEN = false;

export default function HomeScreen() {
  if (USE_3D_TEST_SCREEN) {
    return <Redirect href="/three-test" />;
  }
  return <HomeScreenInner />;
}

function HomeScreenInner() {
  const { gate, setAppLanguage, onboarding, tutorial, main } = useHomeScreen();

  if (gate === 'language') {
    return <HomeLanguagePicker onSelectLanguage={setAppLanguage} />;
  }

  if (gate === 'welcome') {
    return <WelcomeVideoScreen onDone={onboarding.onWelcomeDone} />;
  }

  if (gate === 'starter_avatar') {
    return <StarterAvatarPicker onConfirm={onboarding.onStarterAvatarConfirm} />;
  }

  if (gate === 'onboarding') {
    return <OnboardingSlides onDone={onboarding.onOnboardingDone} />;
  }

  if (!main || !tutorial) {
    return null;
  }

  return (
    <TutorialProvider
      isHydrated={tutorial.isHydrated}
      initialCompleted={tutorial.initialCompleted}
      initialStep={tutorial.initialStep}
      location={tutorial.location}
      locationSource={tutorial.locationSource}
      isLocationFallback={tutorial.isLocationFallback}
      onRequestLocationPermission={tutorial.requestLocationPermission}
      t={main.t}
      onGrantTutorialReward={tutorial.onGrantTutorialReward}
      onTutorialCreatureSpawn={tutorial.onCreatureSpawn}
      feedCount={main.map.resourceStrip.feedCount}
      onTutorialDevReset={tutorial.resetTutorialRuntimeState}
      onTutorialCompleted={tutorial.completeTutorialRuntimeState}
    >
      <HomeMainContent main={main} tutorialBridge={tutorial} />
    </TutorialProvider>
  );
}

type HomeMainContentProps = {
  main: NonNullable<ReturnType<typeof useHomeScreen>['main']>;
  tutorialBridge: NonNullable<ReturnType<typeof useHomeScreen>['tutorial']>;
};

function HomeMainContent({ main, tutorialBridge }: HomeMainContentProps) {
  const router = useRouter();
  const { isOverlayOpen, isMapCovered } = useMapShellOverlay();
  const tutorial = useTutorial();
  const energyJourney = useEnergy();
  const { isFeatureUnlocked } = useFeatureGate();
  const { t, header, devTools, creature, map, cleanup, dropToast, story } = main;
  const [solarPreviewMode, setSolarPreviewMode] =
    useState<SolarPreviewMode>('real');
  const [weatherPreviewMode, setWeatherPreviewMode] =
    useState<WeatherPreviewMode>('real');
  const cycleSolarPreview = () => {
    const modes: SolarPreviewMode[] = ['real', 'dawn', 'day', 'sunset', 'night'];
    setSolarPreviewMode((current) => {
      const index = modes.indexOf(current);
      return modes[(index + 1) % modes.length];
    });
  };
  const cycleWeatherPreview = () => {
    const modes: WeatherPreviewMode[] = [
      'real',
      'clear',
      'cloudy',
      'overcast',
      'rain',
      'fog',
      'snow',
      'storm',
    ];
    setWeatherPreviewMode((current) => {
      const index = modes.indexOf(current);
      return modes[(index + 1) % modes.length];
    });
  };
  const setDevToolsHost = useDevToolsHostSetter();
  useLayoutEffect(() => {
    setDevToolsHost({
      ...devTools,
      solarPreviewMode,
      onCycleSolarPreview: cycleSolarPreview,
      weatherPreviewMode,
      onCycleWeatherPreview: cycleWeatherPreview,
      onDevResetTutorial: __DEV__ ? tutorial.resetTutorialForDev : undefined,
    });
  });
  useEffect(() => () => setDevToolsHost(null), [setDevToolsHost]);
  const tutorialStepRef = useRef(tutorial.step);
  tutorialStepRef.current = tutorial.step;
  const notifyNeedFeedRef = useRef(tutorial.notifyNeedFeedForCare);
  notifyNeedFeedRef.current = tutorial.notifyNeedFeedForCare;
  const onCareCompleteRef = useRef(tutorial.onCareComplete);
  onCareCompleteRef.current = tutorial.onCareComplete;
  const closeCreatureRef = useRef(creature?.onClose);
  closeCreatureRef.current = creature?.onClose;

  useLayoutEffect(() => {
    tutorialBridge.bindTutorialCareComplete(
      tutorial.isActive
        ? () => {
            if (tutorialStepRef.current !== 'care_action' && tutorialStepRef.current !== 'meet_creature') {
              return;
            }
            onCareCompleteRef.current();
          }
        : undefined
    );
    return () => tutorialBridge.bindTutorialCareComplete(undefined);
  }, [tutorial.isActive, tutorialBridge]);

  useLayoutEffect(() => {
    tutorialBridge.bindTutorialNeedFeed(
      tutorial.isActive
        ? () => {
            if (tutorialStepRef.current !== 'care_action' && tutorialStepRef.current !== 'meet_creature') {
              return false;
            }
            notifyNeedFeedRef.current();
            closeCreatureRef.current?.();
            return true;
          }
        : undefined
    );
    return () => tutorialBridge.bindTutorialNeedFeed(undefined);
  }, [tutorial.isActive, tutorialBridge]);

  const homeMapLayerProps = useMemo(() => {
    if (!tutorial.isActive) return map.homeMapLayerProps;
    return {
      ...map.homeMapLayerProps,
      activeSpawns: map.homeMapLayerProps.activeSpawns.filter(
        (spawn) => spawn.spawnId === tutorial.tutorialCreatureSpawnId
      ),
      cleanupSpots: [],
      cleanupFootprints: [],
      storyQuestLayer: null,
      resourceDistanceBypass:
        map.homeMapLayerProps.resourceDistanceBypass || tutorial.step === 'find_feed',
      creatureCareDistanceBypass:
        map.homeMapLayerProps.creatureCareDistanceBypass ||
        tutorial.step === 'care_action' ||
        tutorial.step === 'meet_creature',
      tutorialMapHandlers: {
        shouldAllowCreaturePress: tutorial.shouldAllowCreaturePress,
        shouldBlockNonTutorialMapInteractions: tutorial.shouldBlockNonTutorialMapInteractions,
        allowFeedSpotsOnly: tutorial.allowFeedSpotsOnly,
        showTutorialTrash: tutorial.showTutorialTrash,
        tutorialTrashCoordinate: tutorial.tutorialTrashCoordinate,
        onTutorialTrashPress: tutorial.onTrashMarkerPress,
        showTutorialFeed: tutorial.showTutorialFeed,
        tutorialFeedCoordinate: tutorial.tutorialFeedCoordinate,
        onTutorialFeedPress: () => {
          map.homeMapLayerProps.addFeedInv(TUTORIAL_FEED_PICKUP_AMOUNT);
          appToast(t.alertFeedCollected, { tone: 'success' });
        },
        onCreatureMarkerPress: tutorial.onCreatureMarkerPress,
      },
    };
  }, [
    map.homeMapLayerProps,
    t.alertFeedCollected,
    tutorial.allowFeedSpotsOnly,
    tutorial.isActive,
    tutorial.onCreatureMarkerPress,
    tutorial.onTrashMarkerPress,
    tutorial.shouldAllowCreaturePress,
    tutorial.shouldBlockNonTutorialMapInteractions,
    tutorial.showTutorialFeed,
    tutorial.showTutorialTrash,
    tutorial.step,
    tutorial.tutorialCreatureSpawnId,
    tutorial.tutorialFeedCoordinate,
    tutorial.tutorialTrashCoordinate,
  ]);

  useEffect(() => {
    if (!tutorial.isActive) return;

    const timer = setTimeout(() => {
      if (tutorial.step === 'training_marker' && tutorial.tutorialTrashCoordinate) {
        const player = map.location ?? tutorial.tutorialTrashCoordinate;
        focusMapOnTutorialTargets(map.mapRef, [player, tutorial.tutorialTrashCoordinate]);
        return;
      }

      if (tutorial.step === 'meet_creature' && map.location) {
        const spawn = map.homeMapLayerProps.activeSpawns.find(
          (item) => item.spawnId === tutorial.tutorialCreatureSpawnId
        );
        if (spawn) {
          focusMapOnTutorialTargets(map.mapRef, [
            map.location,
            { latitude: spawn.latitude, longitude: spawn.longitude },
          ]);
        }
        return;
      }

      if (tutorial.step === 'find_feed' && tutorial.tutorialFeedCoordinate && map.location) {
        focusMapOnTutorialTargets(map.mapRef, [map.location, tutorial.tutorialFeedCoordinate]);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [
    map.homeMapLayerProps.activeSpawns,
    map.location,
    map.mapRef,
    tutorial.isActive,
    tutorial.step,
    tutorial.tutorialCreatureSpawnId,
    tutorial.tutorialFeedCoordinate,
    tutorial.tutorialTrashCoordinate,
  ]);

  const showTutorialOverlay =
    tutorial.isActive && tutorial.step !== 'training_cleanup' && creature == null;

  const blockCreatureClose = tutorial.isActive && tutorial.step === 'care_action';
  const isEncounterScreenOpen =
    creature != null || Boolean(story?.firstAnomalyEncounterOpen);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {creature ? (
        <CreaturePopup
          t={t}
          selectedCreature={creature.selectedCreature}
          lang={creature.lang}
          careInteractions={creature.careInteractions}
          waterLevel={creature.waterLevel}
          feedCount={creature.feedCount}
          isFeeding={creature.isFeeding}
          feedingProgress={creature.feedingProgress}
          breathStyle={creature.breathStyle}
          creatureCooldowns={creature.creatureCooldowns}
          onPressAction={creature.onPressAction}
          onClose={blockCreatureClose ? () => {} : creature.onClose}
        />
      ) : null}

      <HomeScreenMapSection
          hud={
            <HomeHeader
              level={header.level}
              streak={header.streak}
              dobri={header.dobri}
              deeds={header.deeds}
              xp={header.xp}
              nextXp={header.nextXp}
              xpProgress={header.xpProgress}
              dobrikiLabel={header.dobrikiLabel}
              deedsLabel={header.deedsLabel}
              energyLabel={t.energy}
              energySoonLabel={t.energySoon}
              energy={header.energy}
              maxEnergy={header.maxEnergy}
              flag={header.flag}
              changeLanguageLabel={t.profileChangeLanguage}
              onPressLanguage={main.openLanguagePicker}
              rewardAnimStyle={header.rewardAnimStyle}
              showDobri={isFeatureUnlocked('dobri')}
              showXp={isFeatureUnlocked('xp')}
              showDeeds={isFeatureUnlocked('create_quest')}
              showEnergy={isFeatureUnlocked('energy')}
            />
          }
          mapRef={map.mapRef}
          mapTileStyle={map.mapTileStyle}
          mapMode={map.mapMode}
          mapEngine={map.mapEngine}
          solarPreviewMode={solarPreviewMode}
          weatherPreviewMode={weatherPreviewMode}
          deviceHeading={map.deviceHeading}
          isAutoCompassCurrentModeEnabled={map.isAutoCompassCurrentModeEnabled}
          autoCompass2DEnabled={map.autoCompass2DEnabled}
          autoCompass3DEnabled={map.autoCompass3DEnabled}
          location={map.location}
          locationSource={map.locationSource}
          userAvatarSource={map.userAvatarSource}
          userAvatarId={map.userAvatarId}
          homeMapLayerProps={homeMapLayerProps}
          onSelectStandardMap={map.onSelectStandardMap}
          onSelectSatelliteMap={map.onSelectSatelliteMap}
          onToggle2D3D={map.onToggle2D3D}
          onToggleAutoCompass={map.onToggleAutoCompass}
          onRecenter={map.onRecenter}
          mapRegionTickRef={map.mapRegionTickRef}
          mapRegion={map.mapRegion}
          mapArObjects={map.mapArObjects}
          arCreatureSpawnIds={map.arCreatureSpawnIds}
          mapCameraHeadingRef={map.mapCameraHeadingRef}
          hideUserMarker={map.hideUserMarker}
          onMapRegionChange={map.onMapRegionChange}
          onMapRegionChangeComplete={map.onMapRegionChangeComplete}
          onMapLayoutReady={map.onMapLayoutReady}
          resourceStrip={{
            ...map.resourceStrip,
            visibleKinds: tutorial.isActive
              ? tutorial.step === 'find_feed' ||
                tutorial.step === 'meet_creature' ||
                tutorial.step === 'care_action'
                ? ['feed']
                : ['plastic', 'paper']
              : undefined,
          }}
          storyHintText={story?.showHint ? story.hintText : null}
          storyNudgeText={story?.nudgeText ?? null}
          showMapControls={!tutorial.isActive}
          showResourceStrip={isFeatureUnlocked('resources')}
          showCreateQuest={isFeatureUnlocked('create_quest') && !tutorial.isActive}
          showActiveBuffs={!tutorial.isActive}
          isObscured={isOverlayOpen || isEncounterScreenOpen}
          isCovered={isMapCovered || isEncounterScreenOpen}
          {...map.mapSectionProps}
        />
      {!tutorial.isActive ? (
        <EnergyJourneyOverlay
          notice={energyJourney.notice}
          lang={main.lang}
          collected={energyJourney.homeJourney.digitalTracesCollected}
          homeOrigin={energyJourney.homeJourney.homeOrigin}
          onDismiss={energyJourney.dismissNotice}
          onOpenHome={() => {
            energyJourney.dismissNotice();
            router.push('/dom' as Href);
          }}
        />
      ) : null}
      {story?.firstAnomalyOmenOpen && story.acknowledgeFirstAnomalyOmen ? (
        <FirstAnomalyOmenSheet
          visible
          t={t}
          onDismiss={story.acknowledgeFirstAnomalyOmen}
        />
      ) : null}
      {story?.firstAnomalyEncounterOpen &&
      story.closeFirstAnomalyEncounter &&
      story.completeFirstAnomalyCleanse ? (
        <FirstAnomalyEncounterSheet
          visible
          t={t}
          onClose={story.closeFirstAnomalyEncounter}
          onComplete={story.completeFirstAnomalyCleanse}
        />
      ) : null}
      {story?.encounterOpen ? (
        <WhiteFoxEncounterSheet
          t={t}
          partsCollected={story.partsCollected}
          partsRequired={story.partsRequired}
          canDeliver={story.canDeliver}
          deliverBlockedReason={story.deliverBlockedReason}
          onClose={story.closeEncounter}
          onDeliver={story.onDeliverRepair}
        />
      ) : null}
      {story?.bumblebeeTapOpen && story.closeBumblebeeTap ? (
        <BumblebeeTapSheet t={t} onClose={story.closeBumblebeeTap} />
      ) : null}
      {story?.animonTapOpen && story.closeAnimonTap ? (
        <AnimonTapSheet t={t} onClose={story.closeAnimonTap} />
      ) : null}
      {story?.oiledCrowSheetOpen &&
      story.closeOiledCrowSheet &&
      story.onHelpOiledCrow &&
      story.oiledCrowWaterAvailable != null &&
      story.oiledCrowWaterRequired != null ? (
        <OiledCrowQuestSheet
          t={t}
          phase={story.oiledCrowSheetPhase ?? 'encounter'}
          waterAvailable={story.oiledCrowWaterAvailable}
          waterRequired={story.oiledCrowWaterRequired}
          canHelp={story.canHelpOiledCrow ?? false}
          helpBlockedReason={story.oiledCrowHelpBlockedReason ?? null}
          onClose={story.closeOiledCrowSheet}
          onHelp={story.onHelpOiledCrow}
        />
      ) : null}
      {cleanup ? (
        <CleanupSpotSheet
          t={t}
          spot={cleanup.selectedSpot}
          currentUserId={cleanup.currentUserId}
          isSubmitting={cleanup.isSubmitting}
          onClose={cleanup.onClose}
          onMarkCleaned={cleanup.onMarkCleaned}
          onDeleteOwn={cleanup.onDeleteOwn}
          onAcknowledgeOwnerCleanup={cleanup.onAcknowledgeOwnerCleanup}
        />
      ) : null}
      <TutorialCleanupSheet
        visible={tutorial.showTutorialCleanupSheet}
        t={t}
        onClose={tutorial.dismissTutorialCleanupSheet}
        onConfirm={tutorial.confirmTutorialCleanup}
        isSubmitting={tutorial.tutorialRewardSubmitting}
      />
      <TutorialOverlay
        visible={showTutorialOverlay}
        step={tutorial.step}
        highlight={tutorial.highlight}
        t={t}
        showSkip={tutorial.showSkip}
        feedReady={map.resourceStrip.feedCount > 0}
        onAdvance={tutorial.advanceWithButton}
        onSkip={tutorial.skipWithConfirm}
        onRequestLocation={() => {
          void tutorial.requestLocationAndContinue();
        }}
        locationLoading={tutorial.locationRequesting}
        locationDenied={tutorial.locationDenied}
      />
      {dropToast ? (
        <Animated.View style={[styles.dropToast, dropToast.style]} pointerEvents="none">
          <Text style={styles.dropToastText}>
            {dropToast.prefix} {dropToast.msg}
          </Text>
        </Animated.View>
      ) : null}
    </SafeAreaView>
  );
}
