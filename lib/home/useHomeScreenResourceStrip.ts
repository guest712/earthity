import { useMemo } from 'react';

import type { HomeScreenMapViewModel } from './useHomeScreen.types';

export function useHomeScreenResourceStrip(input: {
  water: number;
  feedCount: number;
  plastic: number;
  glass: number;
  paper: number;
  bio: number;
}): HomeScreenMapViewModel['resourceStrip'] {
  return useMemo(
    () => ({
      water: input.water,
      feedCount: input.feedCount,
      plastic: input.plastic,
      glass: input.glass,
      paper: input.paper,
      bio: input.bio,
    }),
    [input.water, input.feedCount, input.plastic, input.glass, input.paper, input.bio]
  );
}
