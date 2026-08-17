import EarthOrbitTabBar from '@/components/navigation/EarthOrbitTabBar';
import MapShellAchievementsOverlay from '@/components/navigation/MapShellAchievementsOverlay';
import MapShellDiaryOverlay from '@/components/navigation/MapShellDiaryOverlay';
import MapShellHomeOverlay from '@/components/navigation/MapShellHomeOverlay';
import MapShellInventoryOverlay from '@/components/navigation/MapShellInventoryOverlay';
import MapShellShopOverlay from '@/components/navigation/MapShellShopOverlay';
import GardenJourneyOverlay from '@/components/tutorial/GardenJourneyOverlay';
import { Tabs } from 'expo-router';
import React, { useCallback } from 'react';

import {
  DailyQuestsProvider,
  useDailyQuests,
} from '../../../features/dailyQuests/dailyQuests.context';
import { HomeGardenProvider } from '../../../features/garden/homeGarden.context';
import { HomeRoomProvider } from '../../../features/homeRoom/homeRoom.context';
import { InventoryProvider } from '../../../features/inventory/inventory.context';
import { HomePerfumeProvider } from '../../../features/perfume/homePerfume.context';
import { EnergyProvider } from '../../../features/energy/energy.context';
import {
  DevToolsLayer,
} from '../../../lib/dev/DevToolsHostContext';
import {
  OnboardingGateProvider,
  useOnboardingGate,
} from '../../../lib/onboarding/OnboardingGateContext';
import { useFeatureGate } from '../../../lib/tutorial/FeatureGateContext';
import { useMapShellOverlay } from '../../../lib/map/MapShellOverlayContext';

function TabsContent() {
  const { claimableCount } = useDailyQuests();
  const { isHydrated, isFeatureUnlocked } = useFeatureGate();
  const { onboarded, tutorialCompleted } = useOnboardingGate();
  const navigationReady = onboarded && tutorialCompleted;
  const { activeOverlay, openOverlay, closeOverlay } = useMapShellOverlay();
  const openMapShellOverlay = useCallback((routeName: string) => {
    if (routeName === 'dom') {
      openOverlay('home');
      return true;
    }
    if (routeName !== 'inventory' && routeName !== 'shop' && routeName !== 'diary') {
      return false;
    }
    openOverlay(routeName);
    return true;
  }, [openOverlay]);
  const enabledRouteNames = [
    'index',
    navigationReady && isFeatureUnlocked('home') ? 'dom' : null,
    navigationReady && isFeatureUnlocked('inventory') ? 'inventory' : null,
    navigationReady && isFeatureUnlocked('shop') ? 'shop' : null,
    navigationReady && isFeatureUnlocked('daily') ? 'daily' : null,
    navigationReady && isFeatureUnlocked('diary') ? 'diary' : null,
    navigationReady && isFeatureUnlocked('profile') ? 'profile' : null,
  ].filter((name): name is string => name != null);

  return (
    <>
      <Tabs
        tabBar={(props) => (
          <EarthOrbitTabBar
            {...props}
            enabledRouteNames={isHydrated ? enabledRouteNames : ['index']}
            dailyBadge={claimableCount}
            onOpenOverlay={openMapShellOverlay}
          />
        )}
        screenOptions={{
          headerShown: false,
          tabBarStyle: { position: 'absolute', height: 0, opacity: 0 },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Home' }} />
        <Tabs.Screen
          name="dom"
          options={{ href: navigationReady && isFeatureUnlocked('home') ? undefined : null }}
        />
        <Tabs.Screen
          name="profile"
          options={{ href: navigationReady && isFeatureUnlocked('profile') ? undefined : null }}
        />
        <Tabs.Screen name="achievements" options={{ href: null }} />
        <Tabs.Screen
          name="inventory"
          options={{
            href: navigationReady && isFeatureUnlocked('inventory') ? undefined : null,
          }}
        />
        <Tabs.Screen
          name="shop"
          options={{ href: navigationReady && isFeatureUnlocked('shop') ? undefined : null }}
        />
        <Tabs.Screen
          name="daily"
          options={{ href: navigationReady && isFeatureUnlocked('daily') ? undefined : null }}
        />
        <Tabs.Screen
          name="diary"
          options={{
            href: navigationReady && isFeatureUnlocked('diary') ? undefined : null,
          }}
        />
        <Tabs.Screen name="stats" options={{ href: null }} />
        <Tabs.Screen name="onboarding" options={{ href: null }} />
        <Tabs.Screen name="three-test" options={{ href: null }} />
      </Tabs>
      <MapShellHomeOverlay visible={activeOverlay === 'home'} onClose={closeOverlay} />
      <MapShellInventoryOverlay
        visible={activeOverlay === 'inventory'}
        onClose={closeOverlay}
      />
      <MapShellShopOverlay visible={activeOverlay === 'shop'} onClose={closeOverlay} />
      <MapShellAchievementsOverlay
        visible={activeOverlay === 'achievements'}
        onClose={closeOverlay}
      />
      <MapShellDiaryOverlay visible={activeOverlay === 'diary'} onClose={closeOverlay} />
      <GardenJourneyOverlay />
      <DevToolsLayer />
    </>
  );
}

export default function TabLayout() {
  return (
    <OnboardingGateProvider>
      <EnergyProvider>
        <InventoryProvider>
          <HomeRoomProvider>
            <HomeGardenProvider>
              <HomePerfumeProvider>
                <DailyQuestsProvider>
                  <TabsContent />
                </DailyQuestsProvider>
              </HomePerfumeProvider>
            </HomeGardenProvider>
          </HomeRoomProvider>
        </InventoryProvider>
      </EnergyProvider>
    </OnboardingGateProvider>
  );
}
