import React, { createContext, useContext, type ReactNode } from 'react';

import type { HomePerfumeSave } from './perfume.types';
import { useHomePerfume } from '../../lib/home/useHomePerfume';

type HomePerfumeApi = {
  homePerfume: HomePerfumeSave;
  isHydrated: boolean;
  persistHomePerfume: (next: HomePerfumeSave) => void;
  adoptPerfume: (next: HomePerfumeSave) => void;
};

const HomePerfumeContext = createContext<HomePerfumeApi | undefined>(undefined);

export function HomePerfumeProvider({ children }: { children: ReactNode }) {
  const value = useHomePerfume();
  return <HomePerfumeContext.Provider value={value}>{children}</HomePerfumeContext.Provider>;
}

export function useHomePerfumeState(): HomePerfumeApi {
  const ctx = useContext(HomePerfumeContext);
  if (!ctx) {
    throw new Error('useHomePerfumeState must be used within HomePerfumeProvider');
  }
  return ctx;
}
