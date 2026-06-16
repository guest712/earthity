import '../../../lib/dev/suppressExglConsoleNoise';
import '../../../lib/home/preloadHomeModels';

import React, { useEffect, useMemo } from 'react';
import { Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';
import { Redirect } from 'expo-router';

import OnboardingSlides from '../../../components/onboarding/OnboardingSlides';
import StarterAvatarPicker from '../../../components/onboarding/StarterAvatarPicker';
import WelcomeVideoScreen from '@/components/welcome/WelcomeVideoScreen';
import HomeScreenDevTools from '../../../components/home/HomeScreenDevTools';
import HomeScreenMapSection from '../../../components/home/HomeScreenMapSection';
import MapOutdoorQuestPanel from '../../../components/home/MapOutdoorQuestPanel';
import HomeHeader from '../../../components/home/HomeHeader';
import CreaturePopup from '../../../components/home/CreaturePopup';
import HomeLanguagePicker from '../../../components/home/HomeLanguagePicker';
import CleanupSpotSheet from '../../../components/home/CleanupSpotSheet';
import TutorialOverlay from '../../../components/tutorial/TutorialOverlay';
import TutorialCleanupSheet from '../../../components/tutorial/TutorialCleanupSheet';
import WhiteFoxEncounterSheet from '../../../components/story/WhiteFoxEncounterSheet';
import BumblebeeTapSheet from '../../../components/story/BumblebeeTapSheet';
import AnimonTapSheet from '../../../components/story/AnimonTapSheet';
import { TutorialProvider, useTutorial } from '../../../features/tutorial/TutorialProvider';
import { homeScreenStyles as styles } from '../../../components/home/homeScreen.styles';
import { focusMapOnTutorialTargets } from '../../../lib/tutorial/focusTutorialMap';
import { useHomeScreen } from '../../../lib/home/useHomeScreen';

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
      isLocationFallback={tutorial.isLocationFallback}
      t={main.t}
      onGrantCleanupReward={tutorial.onGrantCleanupReward}
      onTutorialCreatureSpawn={tutorial.onCreatureSpawn}
      feedCount={main.map.resourceStrip.feedCount}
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
  const tutorial = useTutorial();
  const { t, header, devTools, creature, map, cleanup, dropToast, story } = main;

  tutorialBridge.bindTutorialCareComplete(
    tutorial.isActive && tutorial.step === 'care_action' ? tutorial.onCareComplete : undefined
  );
  tutorialBridge.bindTutorialNeedFeed(
    tutorial.isActive && tutorial.step === 'care_action'
      ? () => {
          if (creature) creature.onClose();
          tutorial.notifyNeedFeedForCare();
        }
      : undefined
  );

  const homeMapLayerProps = useMemo(() => {
    if (!tutorial.isActive) return map.homeMapLayerProps;
    return {
      ...map.homeMapLayerProps,
      resourceDistanceBypass:
        map.homeMapLayerProps.resourceDistanceBypass || tutorial.step === 'find_feed',
      creatureCareDistanceBypass:
        map.homeMapLayerProps.creatureCareDistanceBypass || tutorial.step === 'care_action',
      tutorialMapHandlers: {
        shouldAllowCreaturePress: tutorial.shouldAllowCreaturePress,
        shouldBlockNonTutorialMapInteractions: tutorial.shouldBlockNonTutorialMapInteractions,
        allowFeedSpotsOnly: tutorial.allowFeedSpotsOnly,
        showTutorialTrash: tutorial.showTutorialTrash,
        tutorialTrashCoordinate: tutorial.tutorialTrashCoordinate,
        onTutorialTrashPress: tutorial.onTrashMarkerPress,
        onCreatureMarkerPress: tutorial.onCreatureMarkerPress,
      },
    };
  }, [
    map.homeMapLayerProps,
    tutorial.allowFeedSpotsOnly,
    tutorial.isActive,
    tutorial.onCreatureMarkerPress,
    tutorial.onTrashMarkerPress,
    tutorial.shouldAllowCreaturePress,
    tutorial.shouldBlockNonTutorialMapInteractions,
    tutorial.showTutorialTrash,
    tutorial.step,
    tutorial.tutorialTrashCoordinate,
  ]);

  useEffect(() => {
    if (!tutorial.isActive) return;

    const timer = setTimeout(() => {
      if (tutorial.step === 'see_trash' && tutorial.tutorialTrashCoordinate) {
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
    tutorial.tutorialTrashCoordinate,
  ]);

  const showTutorialOverlay =
    tutorial.isActive && tutorial.step !== 'cleanup_sheet' && creature == null;

  const blockCreatureClose = tutorial.isActive && tutorial.step === 'care_action';

  return (
    <SafeAreaView style={styles.container}>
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
        flag={header.flag}
        onPressLanguage={main.openLanguagePicker}
        rewardAnimStyle={header.rewardAnimStyle}
      />
      <HomeScreenDevTools
        {...devTools}
        onDevResetTutorial={__DEV__ ? tutorial.resetTutorialForDev : undefined}
      />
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

      <>
        <HomeScreenMapSection
          mapRef={map.mapRef}
          mapTileStyle={map.mapTileStyle}
          mapMode={map.mapMode}
          isAutoCompassCurrentModeEnabled={map.isAutoCompassCurrentModeEnabled}
          autoCompass2DEnabled={map.autoCompass2DEnabled}
          autoCompass3DEnabled={map.autoCompass3DEnabled}
          location={map.location}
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
          resourceStrip={map.resourceStrip}
          storyHintText={story?.showHint ? story.hintText : null}
          storyNudgeText={story?.nudgeText ?? null}
          {...map.mapSectionProps}
        />
        {!tutorial.isActive ? <MapOutdoorQuestPanel t={t} /> : null}
      </>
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
