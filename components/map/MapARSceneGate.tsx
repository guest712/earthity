import React from 'react';

import { IS_EXPO_GO } from '../../lib/dev/map3dRuntime';
import type { MapARSceneProps } from './mapARSceneProps';

/**
 * Dev-only: `require('./MapARScene')` must stay inside `if (__DEV__)` so Metro
 * can drop three/drei from release (see docs/EAS_RELEASE_3D_ROLLBACK.md).
 */
export default function MapARSceneGate(props: MapARSceneProps) {
  if (__DEV__) {
    if (IS_EXPO_GO) return null;
    const MapARScene = require('./MapARScene').default as React.ComponentType<MapARSceneProps>;
    return <MapARScene {...props} />;
  }
  return null;
}
