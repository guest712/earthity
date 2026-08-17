import React from 'react';

import { IS_EXPO_GO } from '../../lib/dev/map3dRuntime';
import type { EarthityMapLibreProps } from './earthityMapLibreProps';

export default function EarthityMapLibreGate(props: EarthityMapLibreProps) {
  if (__DEV__ && !IS_EXPO_GO) {
    // Lazy import keeps the unavailable native module out of Expo Go execution.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const EarthityMapLibreWorldMap = require('./EarthityMapLibreWorldMap').default as React.ComponentType<EarthityMapLibreProps>;
    return <EarthityMapLibreWorldMap {...props} />;
  }
  return null;
}
