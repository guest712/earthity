import { useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import type MapView from 'react-native-maps';
import type { Region } from 'react-native-maps';

export type HomeScreenMapState = {
  mapRef: RefObject<MapView | null>;
  mapRegionTickRef: RefObject<number>;
  mapRegionSnapshot: Region | null;
  setMapRegionSnapshot: Dispatch<SetStateAction<Region | null>>;
  mapTileStyle: 'standard' | 'satellite';
  setMapTileStyle: Dispatch<SetStateAction<'standard' | 'satellite'>>;
  mapMode: '2D' | '3D_Tilt';
  setMapMode: Dispatch<SetStateAction<'2D' | '3D_Tilt'>>;
};

export function useHomeScreenMapState(): HomeScreenMapState {
  const mapRef = useRef<MapView | null>(null);
  const mapRegionTickRef = useRef(0);
  const [mapRegionSnapshot, setMapRegionSnapshot] = useState<Region | null>(null);
  const [mapTileStyle, setMapTileStyle] = useState<'standard' | 'satellite'>('standard');
  const [mapMode, setMapMode] = useState<'2D' | '3D_Tilt'>('2D');

  return {
    mapRef,
    mapRegionTickRef,
    mapRegionSnapshot,
    setMapRegionSnapshot,
    mapTileStyle,
    setMapTileStyle,
    mapMode,
    setMapMode,
  };
}
