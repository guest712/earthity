import { HapticTab } from '@/components/haptic-tab';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { InventoryProvider } from '../../../features/inventory/inventory.context';
import {
  DailyQuestsProvider,
  useDailyQuests,
} from '../../../features/dailyQuests/dailyQuests.context';
import { useTranslation } from '../../../lib/i18n/useTranslation';
import { OnboardingGateProvider, useOnboardingGate } from '../../../lib/onboarding/OnboardingGateContext';
import { Tabs } from 'expo-router';
import React from 'react';
import { Text } from 'react-native';

function TabsContent() {
  const colorScheme = useColorScheme();
  const { t } = useTranslation();
  const { claimableCount } = useDailyQuests();
  const { onboarded, tutorialCompleted } = useOnboardingGate();
  const tabHref = onboarded && tutorialCompleted ? undefined : null;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
        headerShown: false,
        tabBarButton: HapticTab,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t.tabHome,
          tabBarIcon: () => <Text style={{ fontSize: 22 }}>🗺️</Text>,
        }}
      />
      <Tabs.Screen
        name="dom"
        options={{
          href: tabHref,
          title: t.tabDom,
          tabBarIcon: () => <Text style={{ fontSize: 22 }}>🏠</Text>,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          href: tabHref,
          title: t.tabProfile,
          tabBarIcon: () => <Text style={{ fontSize: 22 }}>👤</Text>,
        }}
      />
      <Tabs.Screen name="achievements" options={{ href: null }} />
      <Tabs.Screen
        name="inventory"
        options={{
          href: tabHref,
          title: t.tabInventory,
          tabBarIcon: () => <Text style={{ fontSize: 22 }}>🎒</Text>,
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          href: tabHref,
          title: t.tabShop,
          tabBarIcon: () => <Text style={{ fontSize: 22 }}>🛒</Text>,
        }}
      />
      <Tabs.Screen
        name="craft"
        options={{
          href: tabHref,
          title: t.tabCraft,
          tabBarIcon: () => <Text style={{ fontSize: 22 }}>♻️</Text>,
        }}
      />
      <Tabs.Screen
        name="daily"
        options={{
          href: tabHref,
          title: t.tabDaily,
          tabBarBadge: claimableCount > 0 ? claimableCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: '#c9a227',
            color: '#0c120c',
            fontSize: 11,
            fontWeight: '700',
          },
          tabBarIcon: () => <Text style={{ fontSize: 22 }}>☀️</Text>,
        }}
      />
      <Tabs.Screen
        name="diary"
        options={{
          href: tabHref,
          title: t.tabDiary,
          tabBarIcon: ({ focused }) => (
            <Text
              style={{
                fontSize: 22,
                opacity: focused ? 1 : 0.5,
              }}
            >
              📖
            </Text>
          ),
        }}
      />
      
      <Tabs.Screen
        name="stats"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="onboarding"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="three-test"
        options={{ href: null }}
      />
    </Tabs>
  );
}

export default function TabLayout() {
  return (
    <OnboardingGateProvider>
      <InventoryProvider>
        <DailyQuestsProvider>
          <TabsContent />
        </DailyQuestsProvider>
      </InventoryProvider>
    </OnboardingGateProvider>
  );
}