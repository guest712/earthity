import {
  Camera,
  Layer,
  Map,
  type CameraRef,
  type MapRef,
} from '@maplibre/maplibre-react-native';
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import {
  MAP_MAX_GAMEPLAY_ZOOM,
  MAP_MIN_GAMEPLAY_ZOOM,
  MAP_ZOOM_2D,
  MAP_ZOOM_3D,
} from '../../lib/map/mapCameraConstants';
import {
  mapLibreLightForSolarCycle,
  mapLibreSurfacePalette,
} from '../../lib/map/mapLibreEarthityStyle';
import { offsetCenterForTilt } from '../../lib/home/useHomeMapCamera';
import MapLibreHomeMapLayer from './MapLibreHomeMapLayer';
import MapLibreWaterShaderOverlay from './MapLibreWaterShaderOverlay.native';
import type { EarthityMapLibreProps } from './earthityMapLibreProps';

const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
const MAPLIBRE_MAX_PITCH = 78;

export default function EarthityMapLibreWorldMap(props: EarthityMapLibreProps) {
  const cameraRef = useRef<CameraRef>(null);
  const mapRef = useRef<MapRef>(null);
  const { latitude, longitude } = props.location;
  const { mapMode, onCameraHeadingChange, recenterTick } = props;
  const palette = useMemo(
    () => mapLibreSurfacePalette(props.solarCycle, props.weather),
    [props.solarCycle, props.weather]
  );
  const mapLight = useMemo(
    () => mapLibreLightForSolarCycle(props.solarCycle, props.weather),
    [props.solarCycle, props.weather]
  );
  const nightStrength = 1 - props.solarCycle.daylight;
  const autoCompass =
    props.mapMode === '3D_Tilt'
      ? props.autoCompass3DEnabled
      : props.autoCompass2DEnabled;
  const bearing = autoCompass ? props.deviceHeading ?? 0 : 0;
  const pitch = props.mapMode === '3D_Tilt' ? MAPLIBRE_MAX_PITCH : 0;
  const zoom = props.mapMode === '3D_Tilt' ? MAP_ZOOM_3D : MAP_ZOOM_2D;
  const [renderedZoom, setRenderedZoom] = useState(zoom);
  const [renderedBearing, setRenderedBearing] = useState(bearing);
  const [mapIsMoving, setMapIsMoving] = useState(false);
  const [appIsActive, setAppIsActive] = useState(AppState.currentState === 'active');
  const [mapNativeReady, setMapNativeReady] = useState(false);
  const mapNativeReadyRef = useRef(false);
  const [waterRevision, setWaterRevision] = useState(0);
  const lastWaterRefreshAtRef = useRef(0);
  const waterSettleTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const initialCenter = useMemo(() => {
    if (props.mapMode !== '3D_Tilt') {
      return [props.location.longitude, props.location.latitude] as [number, number];
    }
    const center = offsetCenterForTilt(
      props.location.latitude,
      props.location.longitude,
      bearing
    );
    return [center.longitude, center.latitude] as [number, number];
  }, [bearing, props.location.latitude, props.location.longitude, props.mapMode]);

  useEffect(() => {
    props.projectionRef.current = {
      pointForCoordinate: async (coordinate) => {
        const point = await mapRef.current?.project([
          coordinate.longitude,
          coordinate.latitude,
        ]);
        if (!point) throw new Error('MapLibre projection is not ready');
        return { x: point[0], y: point[1] };
      },
    };
    return () => {
      props.projectionRef.current = null;
    };
  }, [props.projectionRef]);

  useEffect(
    () => () => {
      if (waterSettleTimeoutRef.current) {
        clearTimeout(waterSettleTimeoutRef.current);
      }
    },
    []
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      const active = state === 'active';
      setAppIsActive(active);
      if (!active) {
        mapNativeReadyRef.current = false;
        setMapNativeReady(false);
        setMapIsMoving(true);
        if (waterSettleTimeoutRef.current) {
          clearTimeout(waterSettleTimeoutRef.current);
          waterSettleTimeoutRef.current = null;
        }
      } else {
        // Resuming does not reliably emit another full-render callback on
        // Android. Re-enable the settled-water query after the TextureView has
        // had a frame to reconnect to MapLibre.
        waterSettleTimeoutRef.current = setTimeout(() => {
          waterSettleTimeoutRef.current = null;
          mapNativeReadyRef.current = true;
          setMapNativeReady(true);
          setMapIsMoving(false);
          setWaterRevision((value) => value + 1);
        }, 420);
      }
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    const center =
      mapMode === '3D_Tilt'
        ? offsetCenterForTilt(
            latitude,
            longitude,
            bearing
          )
        : { latitude, longitude };
    // Keep the screen-space sky tied to the camera's real world bearing from
    // the first animation frame. Waiting for onRegionDidChange can leave the
    // sun/moon visually attached to the display while auto-compass animations
    // continuously replace one another.
    onCameraHeadingChange(bearing);
    setRenderedZoom(zoom);
    cameraRef.current?.easeTo({
      center: [center.longitude, center.latitude],
      zoom,
      pitch,
      bearing,
      duration: 620,
      easing: 'ease',
    });
  }, [
    bearing,
    latitude,
    longitude,
    mapMode,
    onCameraHeadingChange,
    pitch,
    recenterTick,
    zoom,
  ]);

  // TextureView lets the Skia atmosphere (stars, Sun, Moon and haze)
  // composite above MapLibre. GLSurfaceView may hide sibling GPU views.
  return (
    <View
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setViewportSize((current) =>
          current.width === width && current.height === height
            ? current
            : { width, height }
        );
      }}
      style={StyleSheet.absoluteFill}
    >
      <Map
      androidView="texture"
      attribution
      compass={false}
      light={mapLight}
      logo
      mapStyle={MAP_STYLE_URL}
      ref={mapRef}
      onDidFinishLoadingMap={() => {
        mapNativeReadyRef.current = true;
        setMapNativeReady(true);
        setMapIsMoving(false);
        lastWaterRefreshAtRef.current = Date.now();
        setWaterRevision((value) => value + 1);
        props.onMapReady();
      }}
      onDidFinishRenderingMapFully={() => {
        if (AppState.currentState !== 'active') return;
        if (!mapNativeReadyRef.current) {
          mapNativeReadyRef.current = true;
          setMapNativeReady(true);
          lastWaterRefreshAtRef.current = Date.now();
          setWaterRevision((value) => value + 1);
        }
      }}
      onWillStartLoadingMap={() => {
        mapNativeReadyRef.current = false;
        setMapNativeReady(false);
        setMapIsMoving(true);
      }}
      onPress={(event) => {
        if (!props.onMapPress) return;
        const [longitude, latitude] = event.nativeEvent.lngLat;
        props.onMapPress({ latitude, longitude });
      }}
      onRegionWillChange={() => {
        // `moving` already removes the stale screen-space mask. Keeping the
        // native-ready flag avoids waiting for an optional full-render event
        // before the settled camera can build a fresh water mask.
        if (waterSettleTimeoutRef.current) {
          clearTimeout(waterSettleTimeoutRef.current);
          waterSettleTimeoutRef.current = null;
        }
        setMapIsMoving(true);
      }}
      onRegionDidChange={(event) => {
        const { bearing: nextBearing, bounds, center, zoom: nextZoom } = event.nativeEvent;
        setRenderedBearing(nextBearing);
        setRenderedZoom(nextZoom);
        if (waterSettleTimeoutRef.current) {
          clearTimeout(waterSettleTimeoutRef.current);
        }
        waterSettleTimeoutRef.current = setTimeout(() => {
          waterSettleTimeoutRef.current = null;
          setMapIsMoving(false);
          const now = Date.now();
          if (now - lastWaterRefreshAtRef.current >= 900) {
            lastWaterRefreshAtRef.current = now;
            setWaterRevision((value) => value + 1);
          }
        }, 320);
        props.onCameraHeadingChange(nextBearing);
        props.onRegionChangeComplete({
          latitude: center[1],
          longitude: center[0],
          latitudeDelta: Math.max(0.00001, bounds[3] - bounds[1]),
          longitudeDelta: Math.max(0.00001, bounds[2] - bounds[0]),
        });
      }}
      onRegionIsChanging={(event) => {
        if (waterSettleTimeoutRef.current) {
          clearTimeout(waterSettleTimeoutRef.current);
          waterSettleTimeoutRef.current = null;
        }
        setMapIsMoving(true);
        setRenderedBearing(event.nativeEvent.bearing);
        setRenderedZoom(event.nativeEvent.zoom);
        props.onCameraHeadingChange(event.nativeEvent.bearing);
        props.onRegionChange();
      }}
      preferredFramesPerSecond={props.isCovered ? 1 : props.isObscured ? 15 : 60}
      scaleBar={false}
      style={StyleSheet.absoluteFill}
      touchPitch
      touchRotate
      >
      <Camera
        initialViewState={{ center: initialCenter, zoom, pitch, bearing }}
        maxZoom={MAP_MAX_GAMEPLAY_ZOOM}
        minZoom={MAP_MIN_GAMEPLAY_ZOOM}
        ref={cameraRef}
      />

      <Layer
        beforeId="landcover_sand"
        id="earthity-water"
        paint={{
          'fill-color': palette.water,
          'fill-opacity': 0.96,
          'fill-outline-color': palette.waterEdge,
        }}
        source="openmaptiles"
        source-layer="water"
        type="fill"
      />
      <Layer
        beforeId="waterway_tunnel"
        id="earthity-park"
        paint={{ 'fill-color': palette.park, 'fill-opacity': 0.72 }}
        source="openmaptiles"
        source-layer="park"
        type="fill"
      />
      <Layer
        beforeId="waterway_tunnel"
        filter={['==', ['get', 'class'], 'wood']}
        id="earthity-wood"
        paint={{ 'fill-color': palette.wood, 'fill-opacity': 0.72 }}
        source="openmaptiles"
        source-layer="landcover"
        type="fill"
      />
      <Layer
        beforeId="waterway_tunnel"
        filter={['==', ['get', 'class'], 'grass']}
        id="earthity-grass"
        paint={{ 'fill-color': palette.grass, 'fill-opacity': 0.68 }}
        source="openmaptiles"
        source-layer="landcover"
        type="fill"
      />
      <Layer
        beforeId="building-3d"
        id="earthity-building-roofs"
        minzoom={14}
        paint={{ 'fill-color': palette.buildingRoof, 'fill-opacity': 0.92 }}
        source="openmaptiles"
        source-layer="building"
        type="fill"
      />
      <Layer
        beforeId="building"
        filter={[
          'all',
          ['==', ['geometry-type'], 'LineString'],
          [
            'match',
            ['get', 'class'],
            ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'],
            true,
            false,
          ],
        ]}
        id="earthity-night-road-glow"
        minzoom={13}
        paint={{
          'line-blur': 2.4,
          'line-color': palette.windowGlow,
          'line-opacity': nightStrength * 0.2,
          'line-width': ['interpolate', ['linear'], ['zoom'], 13, 1.2, 18, 4.5],
        }}
        source="openmaptiles"
        source-layer="transportation"
        type="line"
      />
      <Layer
        beforeId="boundary_3"
        id="earthity-buildings-3d"
        minzoom={15}
        paint={{
          'fill-extrusion-base': [
            'coalesce',
            ['get', 'render_min_height'],
            ['get', 'min_height'],
            0,
          ],
          'fill-extrusion-color': palette.building,
          'fill-extrusion-height': [
            'coalesce',
            ['get', 'render_height'],
            ['get', 'height'],
            7,
          ],
          'fill-extrusion-opacity': 0.9,
          'fill-extrusion-vertical-gradient': true,
        }}
        source="openmaptiles"
        source-layer="building"
        type="fill-extrusion"
      />
      <Layer
        beforeId="boundary_3"
        filter={['has', 'name']}
        id="earthity-lit-buildings"
        minzoom={15}
        paint={{
          'fill-extrusion-base': [
            'coalesce',
            ['get', 'render_min_height'],
            ['get', 'min_height'],
            0,
          ],
          'fill-extrusion-color': palette.windowGlow,
          'fill-extrusion-height': [
            'coalesce',
            ['get', 'render_height'],
            ['get', 'height'],
            7,
          ],
          'fill-extrusion-opacity': nightStrength * 0.16,
        }}
        source="openmaptiles"
        source-layer="building"
        type="fill-extrusion"
      />

      <MapLibreHomeMapLayer
        {...props.homeMapLayerProps}
        mapLatitudeDelta={props.mapLatitudeDelta}
        mapZoom={renderedZoom}
        mapRenderPhase={props.mapRenderPhase}
        arCreatureSpawnIds={props.arCreatureSpawnIds}
        hideUserMarker={props.hideUserMarker}
        isObscured={props.isObscured}
        userAvatarId={props.userAvatarId}
        userAvatarSource={props.userAvatarSource}
      />
      </Map>
      <MapLibreWaterShaderOverlay
        bearingDeg={renderedBearing}
        cycle={props.solarCycle}
        weather={props.weather}
        enabled={!props.isObscured && appIsActive && mapNativeReady}
        height={viewportSize.height}
        mapRef={mapRef}
        moving={mapIsMoving}
        revision={waterRevision}
        width={viewportSize.width}
      />
    </View>
  );
}
