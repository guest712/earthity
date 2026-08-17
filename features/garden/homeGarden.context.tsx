import React, { createContext, useContext, type ReactNode } from 'react';

import type { HomeGardenSave } from '../garden/garden.types';
import { useHomeGarden } from '../../lib/home/useHomeGarden';

type HomeGardenApi = {
  garden: HomeGardenSave;
  isHydrated: boolean;
  persistGarden: (next: HomeGardenSave) => void;
  adoptGarden: (next: HomeGardenSave) => void;
};

const HomeGardenContext = createContext<HomeGardenApi | undefined>(undefined);

export function HomeGardenProvider({ children }: { children: ReactNode }) {
  const value = useHomeGarden();
  return <HomeGardenContext.Provider value={value}>{children}</HomeGardenContext.Provider>;
}

export function useHomeGardenState(): HomeGardenApi {
  const ctx = useContext(HomeGardenContext);
  if (!ctx) {
    throw new Error('useHomeGardenState must be used within HomeGardenProvider');
  }
  return ctx;
}
