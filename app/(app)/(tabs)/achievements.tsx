import { router } from 'expo-router';
import { useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { useMapShellOverlay } from '../../../lib/map/MapShellOverlayContext';

/** Hidden tab / old URLs: open the map overlay without leaving a blank screen. */
export default function AchievementsScreen() {
  const { openOverlay } = useMapShellOverlay();

  useFocusEffect(
    useCallback(() => {
      openOverlay('achievements');
      router.replace('/');
    }, [openOverlay])
  );

  return null;
}
