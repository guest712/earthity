import '../../../lib/dev/suppressExglConsoleNoise';
import '../../../lib/home/preloadHomeModels';

import React from 'react';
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
import { homeScreenStyles as styles } from '../../../components/home/homeScreen.styles';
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
  const { gate, setAppLanguage, onboarding, main } = useHomeScreen();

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

  if (!main) {
    return null;
  }

  const { t, header, devTools, creature, map, cleanup, dropToast } = main;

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
      <HomeScreenDevTools {...devTools} />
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
          onClose={creature.onClose}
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
          homeMapLayerProps={map.homeMapLayerProps}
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
          {...map.mapSectionProps}
        />
        <MapOutdoorQuestPanel t={t} />
      </>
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
