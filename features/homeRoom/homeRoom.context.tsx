import React, { createContext, useContext, type ReactNode } from 'react';

import type { HomeRoomSave } from '../../features/homeRoom/homeRoom.types';
import { useHomeRoom } from '../../lib/home/useHomeRoom';

type HomeRoomApi = {
  room: HomeRoomSave;
  isHydrated: boolean;
  persistRoom: (next: HomeRoomSave) => void;
  adoptRoom: (next: HomeRoomSave) => void;
  layoutEpoch: number;
};

const HomeRoomContext = createContext<HomeRoomApi | undefined>(undefined);

export function HomeRoomProvider({ children }: { children: ReactNode }) {
  const value = useHomeRoom();
  return <HomeRoomContext.Provider value={value}>{children}</HomeRoomContext.Provider>;
}

export function useHomeRoomState(): HomeRoomApi {
  const ctx = useContext(HomeRoomContext);
  if (!ctx) {
    throw new Error('useHomeRoomState must be used within HomeRoomProvider');
  }
  return ctx;
}
