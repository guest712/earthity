import { Redirect } from 'expo-router';
import { useEffect } from 'react';

import { useMapShellOverlay } from '../../../lib/map/MapShellOverlayContext';

/** Hidden tab / old URLs: open the map overlay instead of leaving the map. */
export default function DiaryScreen() {
  const { openOverlay } = useMapShellOverlay();

  useEffect(() => {
    openOverlay('diary');
  }, [openOverlay]);

  return <Redirect href="/" />;
}
