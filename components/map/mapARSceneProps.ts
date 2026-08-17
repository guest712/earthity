import type React from 'react';
import type MapView from 'react-native-maps';
import type { Region } from 'react-native-maps';
import type { ViewStyle } from 'react-native';

import type { ARObject } from './mapAR.types';

export type MapARSceneProps = {
  mapRef: React.RefObject<MapView | null>;
  objects: ARObject[];
  mapMode?: '2D' | '3D_Tilt';
  mapRegion?: Region | null;
  regionTickRef?: React.RefObject<number>;
  /** Map camera bearing (deg); overlay models yaw relative to this. */
  mapCameraHeadingRef?: React.RefObject<number>;
  /** Keep the native Canvas mounted but stop drawing while a full overlay covers the map. */
  paused?: boolean;
  style?: ViewStyle;
};
