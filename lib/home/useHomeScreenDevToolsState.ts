import { useCallback, useState } from 'react';

export function useHomeScreenDevToolsState() {
  const [showDevPanel, setShowDevPanel] = useState(false);
  const [devIgnoreInteractionDistance, setDevIgnoreInteractionDistance] = useState(false);
  const [autoCompass2DEnabled, setAutoCompass2DEnabled] = useState(false);
  const [autoCompass3DEnabled, setAutoCompass3DEnabled] = useState(true);
  const [playerArEnabled, setPlayerArEnabled] = useState(false);
  const [mapEngine, setMapEngine] = useState<'google' | 'maplibre'>('google');

  const devBypassDistance = __DEV__ && devIgnoreInteractionDistance;

  const onToggleAutoCompass = useCallback((mapMode: '2D' | '3D_Tilt') => {
    if (mapMode === '3D_Tilt') {
      setAutoCompass3DEnabled((prev) => !prev);
    } else {
      setAutoCompass2DEnabled((prev) => !prev);
    }
  }, []);

  return {
    showDevPanel,
    setShowDevPanel,
    devIgnoreInteractionDistance,
    setDevIgnoreInteractionDistance,
    autoCompass2DEnabled,
    setAutoCompass2DEnabled,
    autoCompass3DEnabled,
    setAutoCompass3DEnabled,
    playerArEnabled,
    setPlayerArEnabled,
    mapEngine,
    setMapEngine,
    devBypassDistance,
    onToggleAutoCompass,
  };
}

export type HomeScreenDevToolsState = ReturnType<typeof useHomeScreenDevToolsState>;
