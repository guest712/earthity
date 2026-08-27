import type { ImageRequireSource, ImageURISource } from 'react-native';
import type { RefObject } from 'react';
import type { Region } from 'react-native-maps';

import type { HomeMapLayerProps } from '../home/HomeMapLayer';
import type { SolarCycle } from '../../lib/world/solarCycle';
import type { RegionalWeather } from '../../lib/world/regionalWeather';

export type EarthityMapLibreProps = {
  location: { latitude: number; longitude: number };
  userAvatarSource: ImageRequireSource | ImageURISource;
  userAvatarId: string;
  mapMode: '2D' | '3D_Tilt';
  deviceHeading: number | null;
  autoCompass2DEnabled: boolean;
  autoCompass3DEnabled: boolean;
  solarCycle: SolarCycle;
  weather: RegionalWeather;
  homeMapLayerProps: HomeMapLayerProps;
  arCreatureSpawnIds: readonly string[];
  hideUserMarker: boolean;
  isObscured: boolean;
  /** Fully hidden behind an opaque scene — drop to an idle frame rate. */
  isCovered?: boolean;
  mapRenderPhase: 0 | 1 | 2;
  mapLatitudeDelta: number;
  recenterTick: number;
  onMapReady: () => void;
  onRegionChange: () => void;
  onCameraHeadingChange: (heading: number) => void;
  onRegionChangeComplete: (region: Region) => void;
  onMapPress?: (coordinate: { latitude: number; longitude: number }) => void;
  projectionRef: RefObject<MapLibreProjectionAdapter | null>;
};

export type MapLibreProjectionAdapter = {
  pointForCoordinate: (coordinate: { latitude: number; longitude: number }) => Promise<{ x: number; y: number }>;
};
