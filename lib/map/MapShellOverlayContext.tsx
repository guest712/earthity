import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

export type MapShellOverlayId = 'home' | 'inventory' | 'shop' | 'achievements' | 'diary';

type MapShellOverlayContextValue = {
  activeOverlay: MapShellOverlayId | null;
  isOverlayOpen: boolean;
  /**
   * The home scene is full-screen and opaque: nothing of the map is visible,
   * so its animated layers may idle instead of merely throttling.
   */
  isMapCovered: boolean;
  openOverlay: (overlay: MapShellOverlayId) => void;
  closeOverlay: () => void;
};

const MapShellOverlayContext = createContext<MapShellOverlayContextValue | null>(null);

export function MapShellOverlayProvider({ children }: React.PropsWithChildren) {
  const [activeOverlay, setActiveOverlay] = useState<MapShellOverlayId | null>(null);
  const openOverlay = useCallback((overlay: MapShellOverlayId) => setActiveOverlay(overlay), []);
  const closeOverlay = useCallback(() => setActiveOverlay(null), []);
  const value = useMemo(
    () => ({
      activeOverlay,
      isOverlayOpen: activeOverlay != null,
      isMapCovered: activeOverlay === 'home',
      openOverlay,
      closeOverlay,
    }),
    [activeOverlay, closeOverlay, openOverlay]
  );

  return (
    <MapShellOverlayContext.Provider value={value}>
      {children}
    </MapShellOverlayContext.Provider>
  );
}

export function useMapShellOverlay(): MapShellOverlayContextValue {
  const value = useContext(MapShellOverlayContext);
  if (!value) {
    throw new Error('useMapShellOverlay must be used inside MapShellOverlayProvider');
  }
  return value;
}
