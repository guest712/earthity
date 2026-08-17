import CloudSaveGate from '@/components/auth/CloudSaveGate';
import AchievementFeedbackProvider from '@/components/achievements/AchievementFeedbackProvider';
import { MapShellOverlayProvider } from '@/lib/map/MapShellOverlayContext';
import { FeatureGateProvider } from '@/lib/tutorial/FeatureGateContext';
import { Stack } from 'expo-router';

export default function AppGroupLayout() {
  return (
    <CloudSaveGate>
      <FeatureGateProvider>
        <MapShellOverlayProvider>
          <AchievementFeedbackProvider>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="moderation" />
            </Stack>
          </AchievementFeedbackProvider>
        </MapShellOverlayProvider>
      </FeatureGateProvider>
    </CloudSaveGate>
  );
}
