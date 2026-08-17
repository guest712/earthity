import React, { useCallback } from 'react';
import { useRouter, type Href } from 'expo-router';
import { View } from 'react-native';

import HomeSceneOverlay from '../../../components/dom/HomeSceneOverlay';

/**
 * Direct route fallback. The map shell intercepts the `dom` tab and opens the
 * same scene as an overlay, so this path only runs on a deep link.
 */
export default function DomScreen() {
  const router = useRouter();
  const close = useCallback(() => router.replace('/' as Href), [router]);

  return (
    <View style={{ flex: 1, backgroundColor: '#0c120c' }}>
      <HomeSceneOverlay visible onClose={close} />
    </View>
  );
}
