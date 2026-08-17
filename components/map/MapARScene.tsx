import { Canvas, useFrame, useThree } from '@react-three/fiber/native';
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AppState,
  Dimensions,
  Platform,
  StyleSheet,
  View,
  type AppStateStatus,
} from 'react-native';
import type MapView from 'react-native-maps';
import type { Region } from 'react-native-maps';
import {
  DoubleSide,
  OrthographicCamera,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
} from 'three';

import { getDistance } from '../../lib/shared/game-utils';
import {
  mapFlatPoseRotationX,
  mapTiltGroundSquashY,
  mapTiltUprightPoseRotationX,
} from '../../lib/map/mapTiltConstants';
import { overlayWorldYawRad } from '../../lib/map/mapOverlayHeading';
import Model from '../three/Model';
import type { ARObject, ARObjectPose, ModelSource } from './mapAR.types';
import type { MapARSceneProps } from './mapARSceneProps';

export type { ARObject, ARObjectPose, ModelSource } from './mapAR.types';

/**
 * R3F default ortho bounds are roughly [-1,1]; our scene uses ~1 GL unit ≈ 1 px (scale groups up to tens).
 * Without matching the overlay pixel size to the projection, the wolf is clipped and looks "missing".
 */
function AlignOrthoToOverlayPx({ width, height }: { width: number; height: number }) {
  const cam = useThree((s) => s.camera as OrthographicCamera);

  useLayoutEffect(() => {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    cam.left = -w / 2;
    cam.right = w / 2;
    cam.top = h / 2;
    cam.bottom = -h / 2;
    cam.near = 0.1;
    cam.far = 2000;
    cam.position.set(0, 0, 100);
    cam.updateProjectionMatrix();
  }, [cam, width, height]);

  return null;
}

/** Hysteresis band for locomotion idle/walk flip (must be ENTER > EXIT). */
const LOC_WALK_BLEND_ENTER = 0.42;
const LOC_WALK_BLEND_EXIT = 0.26;
const LOC_WALK_MIN_SPEED_MPS = 0.45;
const LOC_WALK_MIN_DISTANCE_M = 1.2;
/** Must outlive the foreground GPS interval so Walk stays continuous between fixes. */
const LOC_WALK_SIGNAL_HOLD_MS = 6_500;

/** Smooth asynchronous native-map projection samples without making AR feel floaty. */
const AR_POSITION_DAMP_RATE = 18;
const AR_ROTATION_DAMP_RATE = 14;
const AR_POSITION_SNAP_DISTANCE_PX = 180;

function frameDampAlpha(rate: number, deltaSeconds: number): number {
  return 1 - Math.exp(-rate * Math.min(Math.max(deltaSeconds, 0), 0.1));
}

function dampAngleRad(
  current: number,
  target: number,
  alpha: number
): number {
  const rawDelta = target - current;
  const shortestDelta = Math.atan2(Math.sin(rawDelta), Math.cos(rawDelta));
  return current + shortestDelta * alpha;
}

/** Player AR debug (inner transform + `Model.debugPlayerGltf`). Must stay `false` for normal map. */
const DEBUG_PLAYER_AR_MODEL = false;

/**
 * MapARScene — generic AR overlay over a `react-native-maps` MapView.
 *
 * One transparent r3f Canvas hosts ALL AR-objects (player, creatures, drops,
 * landmarks). Each `ARObject` is geo-anchored: its on-screen position is
 * resolved via `mapRef.pointForCoordinate(...)` every frame, then mapped to
 * ortho world units (1 unit = 1 px).
 *
 * Why a single scene with a list (vs many `MapAvatar3D` instances):
 *  - One GL context, one render loop, one set of lights.
 *  - Cheaper to scale to dozens of objects.
 *  - All AR entities share the same camera/projection, so their relative
 *    positions on screen stay coherent.
 *
 * Coordinate mapping:
 *  - Map screen point (x, y) in pixels (origin = top-left of overlay view).
 *  - World point (X, Y, 0) in r3f, with X = x - w/2 and Y = -(y - h/2).
 *    This makes "screen up" equal to "+Y world" (ortho camera looks down -Z).
 *
 * Posing:
 *  - "flat":    +90° around X — top-down in 2D; in 3D tilt, plane follows map pitch (~60°).
 *               Compass rotates around Z (in-screen-plane rotation).
 *  - "upright": stand the model on its feet. Compass rotates around Y (world up).
 *  - "auto":    use 'flat' for mapMode='2D', 'upright' for '3D_Tilt'.
 *
 * Ground anchoring:
 *  - For 'upright' pose, scale group lifts the mesh so bbox.min.y sits at y=0 of the
 *    pose group (feet at anchor); pose group then leans by map pitch around that pivot.
 */

/**
 * Pulsing ring rendered beneath the player model.
 *
 * pose='flat'   (2D top-down) → ring in XY plane, appears as a circle = disc on map ✓
 * pose='upright' (3D tilt)    → same ring squished on Y (scaleY≈0.28) to simulate
 *                               perspective foreshortening, looks parallel to ground ✓
 *
 * proximity:
 *   0   – no spawn nearby   → dim green, slow pulse (2.8 s/cycle)
 *   ≥ 1 – within range      → bright lime, faster (1.5 s/cycle), second ring
 */
function PulseRing({
  proximity = 0,
  pose = 'flat',
}: {
  proximity?: number;
  pose?: 'flat' | 'upright';
}) {
  const ringRef = useRef<Mesh>(null);
  const matRef = useRef<MeshBasicMaterial>(null);
  const ring2Ref = useRef<Mesh>(null);
  const mat2Ref = useRef<MeshBasicMaterial>(null);
  // Randomise starting phase so multiple rings on screen don't pulse in sync.
  const timeRef = useRef(Math.random());

  const inRange = proximity >= 1;

  // In 3D-tilt mode, squish the ring on Y to mimic a disc on the tilted ground plane.
  const groundScaleY = pose === 'upright' ? mapTiltGroundSquashY() : 1;

  useFrame((_, delta) => {
    const speed = inRange ? 1.5 : 2.8;
    timeRef.current = (timeRef.current + delta / speed) % 1;
    const t = timeRef.current;

    if (ringRef.current && matRef.current) {
      const s = 1 + t * 0.7;          // expands to 1.7× (was 2.2×, less wild)
      ringRef.current.scale.set(s, s * groundScaleY, 1);
      matRef.current.opacity = (inRange ? 0.7 : 0.38) * (1 - t);
      matRef.current.color.set(inRange ? '#57FF7E' : '#2ECC71');
    }

    if (ring2Ref.current && mat2Ref.current) {
      const t2 = (t + 0.5) % 1;
      const s2 = 1 + t2 * 0.7;
      ring2Ref.current.scale.set(s2, s2 * groundScaleY, 1);
      mat2Ref.current.opacity = 0.5 * (1 - t2);
      ring2Ref.current.visible = inRange;
    }
  });

  return (
    <group position={[0, 0, -1]}>
      <mesh ref={ringRef}>
        <ringGeometry args={[15, 20, 52]} />
        <meshBasicMaterial
          ref={matRef}
          color="#2ECC71"
          transparent
          opacity={0.38}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
      <mesh ref={ring2Ref} visible={false}>
        <ringGeometry args={[15, 20, 52]} />
        <meshBasicMaterial
          ref={mat2Ref}
          color="#57FF7E"
          transparent
          opacity={0}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
    </group>
  );
}

function resolvePose(pose: ARObjectPose | undefined, mapMode: '2D' | '3D_Tilt' | undefined): 'flat' | 'upright' {
  if (pose === 'flat' || pose === 'upright') return pose;
  return mapMode === '3D_Tilt' ? 'upright' : 'flat';
}

/** 2D map: lat/lng → overlay px (origin top-left), then MapARScene world units. */
function projectLatLngToOverlay(
  lat: number,
  lng: number,
  region: Region,
  width: number,
  height: number
): { x: number; y: number } {
  const west = region.longitude - region.longitudeDelta / 2;
  const north = region.latitude + region.latitudeDelta / 2;
  const px = ((lng - west) / region.longitudeDelta) * width;
  const py = ((north - lat) / region.latitudeDelta) * height;
  return {
    x: px - width / 2,
    y: -(py - height / 2),
  };
}

/**
 * Renders a single AR object: anchor → pose → scale → <Model />.
 *
 *   anchorGroup  — screen position; rotation axis depends on pose
 *   poseGroup    — lay-flat tilt + ground offset
 *   scaleGroup   — uniform scale; bbox is measured here (post-scale)
 *
 * useFrame loop:
 *   0) Locomotion blend (updates skinAnimationRef before child <Model>/mixer).
 *   1) Measure bbox once when the GLTF has populated geometry.
 *   2) Async-poll `pointForCoordinate` (fire-and-forget).
 *   3) Apply transforms based on the latest known screen position + heading.
 */
function ARNode({
  object,
  mapRef,
  mapMode,
  mapRegion,
  regionTickRef,
  mapCameraHeadingRef,
  size,
}: {
  object: ARObject;
  mapRef: React.RefObject<MapView | null>;
  mapMode: '2D' | '3D_Tilt' | undefined;
  mapRegion?: Region | null;
  regionTickRef?: React.RefObject<number>;
  mapCameraHeadingRef?: React.RefObject<number>;
  size: { w: number; h: number };
}) {
  const anchorRef = useRef<Group>(null);
  const poseRef = useRef<Group>(null);
  const scaleRef = useRef<Group>(null);
  const yawPivotRef = useRef<Group>(null);
  const modelOffsetRef = useRef<Group>(null);
  // posRef stays null until the first successful native projection. Until
  // then we keep the model hidden so it never flashes at screen-center (which
  // visually looks like the model is "stuck" to whatever marker is there).
  const posRef = useRef<{ x: number; y: number } | null>(null);
  /** Rendered transform; follows discrete native projection samples smoothly. */
  const displayPosRef = useRef<{ x: number; y: number } | null>(null);
  const displayYawRef = useRef<number | null>(null);
  const inflightRef = useRef(false);
  const measuredRef = useRef(false);

  const walkBlendRef = useRef(0);
  const locomotionPrevGeoRef = useRef<{
    lat: number;
    lng: number;
    t: number;
  } | null>(null);
  const locomotionAnimRef = useRef<'idle' | 'walk'>('idle');
  /** Wall-clock stamp of last frame where geo jump implied walking speed. Keeps blend high between React updates (~GPS interval / dev sim ticks). */
  const lastWalkSignalAtRef = useRef<number | null>(null);

  // Tick + coordinate captured at the time of the last successful poll.
  // Used to decide whether a new `pointForCoordinate` request is needed.
  const lastTickRef = useRef(-1);
  const lastCoordRef = useRef<{ lat: number; lng: number } | null>(null);
  const lastSizeRef = useRef({ w: 0, h: 0 });
  const projErrLoggedRef = useRef(false);

  // Raw (unscaled) model metrics measured in neutral pose; multiplied by the
  // effective scale when applied (supports `fitPx` auto-fit).
  const rawBottomRef = useRef(0);
  const rawCenterRef = useRef({ x: 0, y: 0, z: 0 });
  const rawMaxDimRef = useRef(0);
  const lastBboxSizeSqRef = useRef(0);
  /** Keep last good screen pos if native projection hiccups (pan / GLB still loading). */
  const lastKnownPosRef = useRef<{ x: number; y: number } | null>(null);

  const scale = object.scale ?? 30;
  const headingOffsetDeg = object.headingOffsetDeg ?? 0;
  const modelYawDeg = object.modelYawDeg ?? 0;
  const pose = resolvePose(object.pose, mapMode);
  const deviceHeading = object.heading;
  const coordinate = object.coordinate;
  const modelSource = object.modelSource;

  // If the same ARNode (same key/id) ever receives a different GLB, force a
  // fresh bbox measurement — otherwise the upright pose would keep using the
  // previous model's bottom offset and the new mesh would sink/float.
  useEffect(() => {
    measuredRef.current = false;
    rawBottomRef.current = 0;
    rawCenterRef.current = { x: 0, y: 0, z: 0 };
    rawMaxDimRef.current = 0;
    locomotionPrevGeoRef.current = null;
    walkBlendRef.current = 0;
    locomotionAnimRef.current = 'idle';
    lastWalkSignalAtRef.current = null;
    posRef.current = null;
    displayPosRef.current = null;
    displayYawRef.current = null;
    lastKnownPosRef.current = null;
    lastBboxSizeSqRef.current = 0;
    lastCoordRef.current = null;
    lastTickRef.current = -1;
  }, [modelSource]);

  useFrame((_, delta) => {
    /** Player fallback: overlay center immediately once layout exists. Native projection overwrites when it works — avoids deadlock when map ref / API is flaky. */
    if (
      object.fallbackProjectionCenter &&
      posRef.current == null &&
      size.w > 0 &&
      size.h > 0
    ) {
      posRef.current = { x: 0, y: 0 };
    }

    if (object.locomotion) {
      const now =
        typeof globalThis.performance !== 'undefined'
          ? globalThis.performance.now()
          : Date.now();
      const cur = {
        lat: coordinate.latitude,
        lng: coordinate.longitude,
      };
      const prev = locomotionPrevGeoRef.current;

      if (!prev) {
        locomotionPrevGeoRef.current = { lat: cur.lat, lng: cur.lng, t: now };
      } else if (prev.lat !== cur.lat || prev.lng !== cur.lng) {
        const d = getDistance(prev.lat, prev.lng, cur.lat, cur.lng);
        const dtMs = Math.max(Math.min(now - prev.t, 30_000), 80);
        const speed = d / (dtMs / 1000);
        if (
          speed > LOC_WALK_MIN_SPEED_MPS &&
          d > LOC_WALK_MIN_DISTANCE_M
        ) {
          lastWalkSignalAtRef.current = now;
        }
        locomotionPrevGeoRef.current = { lat: cur.lat, lng: cur.lng, t: now };
      }

      const moveTarget =
        lastWalkSignalAtRef.current !== null &&
        now - lastWalkSignalAtRef.current < LOC_WALK_SIGNAL_HOLD_MS
          ? 1
          : 0;

      const rate = Math.min(delta * 8, 0.55);
      walkBlendRef.current +=
        (moveTarget - walkBlendRef.current) * rate;

      const mode = locomotionAnimRef.current;
      if (mode === 'idle') {
        if (walkBlendRef.current >= LOC_WALK_BLEND_ENTER) {
          locomotionAnimRef.current = 'walk';
        }
      } else if (walkBlendRef.current <= LOC_WALK_BLEND_EXIT) {
        locomotionAnimRef.current = 'idle';
      }
    } else {
      walkBlendRef.current = 0;
      locomotionAnimRef.current = 'idle';
      locomotionPrevGeoRef.current = null;
      lastWalkSignalAtRef.current = null;
    }

    const a = anchorRef.current;
    const ps = poseRef.current;
    const sc = scaleRef.current;
    const yp = yawPivotRef.current;
    const mo = modelOffsetRef.current;
    if (!a || !ps || !sc || !yp || !mo) return;

    const effScale =
      object.fitPx != null && rawMaxDimRef.current > 1e-6
        ? object.fitPx / rawMaxDimRef.current
        : scale;
    sc.scale.set(effScale, effScale, effScale);

    // ─── decide whether to refresh screen position via native projection ──
    const currentTick = regionTickRef?.current ?? 0;
    const coordChanged =
      !lastCoordRef.current ||
      lastCoordRef.current.lat !== coordinate.latitude ||
      lastCoordRef.current.lng !== coordinate.longitude;
    const sizeChanged =
      lastSizeRef.current.w !== size.w || lastSizeRef.current.h !== size.h;
    const needsRefresh =
      posRef.current == null ||
      currentTick !== lastTickRef.current ||
      coordChanged ||
      sizeChanged;

    if (
      needsRefresh &&
      !inflightRef.current &&
      mapRef.current &&
      size.w > 0 &&
      size.h > 0 &&
      typeof (mapRef.current as any).pointForCoordinate === 'function'
    ) {
      inflightRef.current = true;
      const requestedCoord = {
        latitude: coordinate.latitude,
        longitude: coordinate.longitude,
      };
      const requestedTick = currentTick;
      const requestedSize = { w: size.w, h: size.h };
      (mapRef.current as any)
        .pointForCoordinate(requestedCoord)
        .then((p: { x: number; y: number }) => {
          projErrLoggedRef.current = false;
          const next = {
            x: p.x - requestedSize.w / 2,
            y: -(p.y - requestedSize.h / 2),
          };
          posRef.current = next;
          lastKnownPosRef.current = next;
          lastTickRef.current = requestedTick;
          lastCoordRef.current = {
            lat: requestedCoord.latitude,
            lng: requestedCoord.longitude,
          };
          lastSizeRef.current = requestedSize;
        })
        .catch((err: unknown) => {
          if (mapRegion && size.w > 0 && size.h > 0) {
            const fb = projectLatLngToOverlay(
              requestedCoord.latitude,
              requestedCoord.longitude,
              mapRegion,
              requestedSize.w,
              requestedSize.h
            );
            posRef.current = fb;
            lastKnownPosRef.current = fb;
            lastTickRef.current = requestedTick;
            lastCoordRef.current = {
              lat: requestedCoord.latitude,
              lng: requestedCoord.longitude,
            };
            lastSizeRef.current = requestedSize;
          }
          if (__DEV__ && !projErrLoggedRef.current) {
            projErrLoggedRef.current = true;
            console.warn('[MapARScene] pointForCoordinate failed:', err);
          }
        })
        .finally(() => {
          inflightRef.current = false;
        });
    }

    let screenPos = posRef.current ?? lastKnownPosRef.current;
    if (
      screenPos == null &&
      mapRegion &&
      mapMode !== '3D_Tilt' &&
      size.w > 0 &&
      size.h > 0
    ) {
      screenPos = projectLatLngToOverlay(
        coordinate.latitude,
        coordinate.longitude,
        mapRegion,
        size.w,
        size.h
      );
    }
    if (
      screenPos == null &&
      object.fallbackProjectionCenter &&
      size.w > 0 &&
      size.h > 0
    ) {
      screenPos = { x: 0, y: 0 };
    }
    if (screenPos == null) {
      sc.visible = false;
      return;
    }
    lastKnownPosRef.current = screenPos;
    const displayPos = displayPosRef.current;
    if (displayPos == null) {
      displayPosRef.current = { x: screenPos.x, y: screenPos.y };
      a.position.set(screenPos.x, screenPos.y, 0);
    } else {
      const dx = screenPos.x - displayPos.x;
      const dy = screenPos.y - displayPos.y;
      const snapDistanceSq = AR_POSITION_SNAP_DISTANCE_PX ** 2;
      if (dx * dx + dy * dy >= snapDistanceSq) {
        displayPos.x = screenPos.x;
        displayPos.y = screenPos.y;
      } else {
        const alpha = frameDampAlpha(AR_POSITION_DAMP_RATE, delta);
        displayPos.x += dx * alpha;
        displayPos.y += dy * alpha;
      }
      a.position.set(displayPos.x, displayPos.y, 0);
    }

    const mapBearingDeg = mapCameraHeadingRef?.current ?? 0;
    const anchorYawRad = object.followCompass
      ? overlayWorldYawRad(
          deviceHeading ?? mapBearingDeg,
          mapBearingDeg,
          headingOffsetDeg
        )
      : overlayWorldYawRad(modelYawDeg, mapBearingDeg, headingOffsetDeg);
    const targetDisplayYawRad = -anchorYawRad;
    const previousDisplayYawRad = displayYawRef.current;
    const displayYawRad =
      previousDisplayYawRad == null
        ? targetDisplayYawRad
        : dampAngleRad(
            previousDisplayYawRad,
            targetDisplayYawRad,
            frameDampAlpha(AR_ROTATION_DAMP_RATE, delta)
          );
    displayYawRef.current = displayYawRad;
    const flatAdj = object.flatPoseAdjust;
    const uprightAdj = object.uprightPoseAdjust;
    const onTiltedMap = mapMode === '3D_Tilt';
    if (pose === 'flat') {
      a.rotation.set(0, 0, displayYawRad);
      ps.rotation.set(
        mapFlatPoseRotationX(flatAdj?.x ?? 0, onTiltedMap),
        flatAdj?.y ?? 0,
        flatAdj?.z ?? 0
      );
      ps.scale.set(1, onTiltedMap ? mapTiltGroundSquashY() : 1, 1);
      ps.position.set(0, 0, 0);
      sc.position.set(
        -rawCenterRef.current.x * effScale,
        -rawCenterRef.current.y * effScale,
        -rawCenterRef.current.z * effScale
      );
      yp.position.set(0, 0, 0);
      yp.rotation.set(0, 0, 0);
      mo.rotation.set(0, 0, 0);
      mo.position.set(0, 0, 0);
    } else {
      const footLift = rawBottomRef.current * effScale;
      sc.position.set(
        -rawCenterRef.current.x * effScale,
        footLift,
        -rawCenterRef.current.z * effScale
      );
      // Keep the map-slope correction independent from the model heading.
      // Applying yaw on the parent made the pitch axis rotate with every
      // creature, so the same ground lean looked like a random left/right roll.
      a.rotation.set(0, 0, 0);
      ps.rotation.set(onTiltedMap ? mapTiltUprightPoseRotationX() : 0, 0, 0);
      ps.scale.set(1, 1, 1);
      ps.position.set(0, 0, 0);
      yp.position.set(0, 0, 0);
      yp.rotation.set(0, displayYawRad, 0);
      mo.rotation.set(
        uprightAdj?.x ?? 0,
        uprightAdj?.y ?? 0,
        uprightAdj?.z ?? 0
      );
      mo.position.set(0, 0, 0);
    }

    sc.visible = measuredRef.current || rawMaxDimRef.current > 1e-6;
  });

  return (
    <group ref={anchorRef}>
      {object.pulseRing && (
        <PulseRing proximity={object.nearestSpawnProximity ?? 0} pose={pose} />
      )}
      <group ref={poseRef}>
        <group ref={scaleRef}>
          <group ref={yawPivotRef}>
            <group ref={modelOffsetRef}>
              <Suspense fallback={null}>
                <Model
                  source={object.modelSource}
                  useDreiClone={object.useDreiClone ?? true}
                  debugPlayerGltf={DEBUG_PLAYER_AR_MODEL}
                  basicMaterialColor={object.basicMaterialColor}
                  onModelMetrics={(metrics) => {
                    rawBottomRef.current = metrics.bottom;
                    rawCenterRef.current = metrics.center;
                    rawMaxDimRef.current = metrics.maxDim;
                    lastBboxSizeSqRef.current = metrics.sizeSq;
                    measuredRef.current = true;
                  }}
                  {...(object.locomotion
                    ? {
                        skinAnimationRef: locomotionAnimRef,
                        skinClipHints: object.locomotionClipHints,
                        skinLocomotionHardSwitch: object.locomotionHardSwitch,
                      }
                    : {})}
                />
              </Suspense>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

export default function MapARScene({
  mapRef,
  objects,
  mapMode,
  mapRegion,
  regionTickRef,
  mapCameraHeadingRef,
  paused = false,
  style,
}: MapARSceneProps) {
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const [size, setSize] = useState(() => {
    const { width } = Dimensions.get('window');
    return { w: Math.max(160, width - 40), h: 220 };
  });

  useEffect(() => {
    const sub = AppState.addEventListener(
      'change',
      (state: AppStateStatus) => setAppActive(state === 'active')
    );
    return () => sub.remove();
  }, []);

  const runCanvasLoop = appActive && !paused && objects.length > 0;

  return (
    <View
      pointerEvents="none"
      collapsable={false}
      style={[
        StyleSheet.absoluteFill,
        style,
        {
          zIndex: 16,
          elevation: Platform.OS === 'android' ? 28 : 16,
        },
      ]}
      onLayout={(e) => {
        const layout = e.nativeEvent?.layout;
        if (layout == null) return;
        setSize((prev) => {
          const next = {
            w: Math.round(Math.max(1, layout.width > 0 ? layout.width : prev.w)),
            h: Math.round(Math.max(1, layout.height > 0 ? layout.height : prev.h)),
          };
          return next.w === prev.w && next.h === prev.h ? prev : next;
        });
      }}
    >
      <Canvas
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          backgroundColor: 'transparent',
        }}
        frameloop={runCanvasLoop ? 'always' : 'never'}
        gl={{
          alpha: true,
          antialias: false,
          powerPreference: 'low-power',
        }}
        orthographic
        camera={{ position: [0, 0, 100], zoom: 1, near: 0.1, far: 1000 }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          // Some Android GPUs return null from getProgramInfoLog/getShaderInfoLog;
          // three's `.trim()` would crash on first draw — see Scene3D for the
          // same workaround.
          gl.debug.checkShaderErrors = false;
        }}
      >
        <AlignOrthoToOverlayPx width={size.w} height={size.h} />
        <ambientLight intensity={1.2} />
        <hemisphereLight args={['#ffffff', '#445566', 0.8]} />
        <directionalLight position={[0, 0, 100]} intensity={2.0} />
        <directionalLight position={[50, 80, 60]} intensity={1.5} />
        {objects.map((obj) => (
          <ARNode
            key={obj.id}
            object={obj}
            mapRef={mapRef}
            mapMode={mapMode}
            mapRegion={mapRegion}
            regionTickRef={regionTickRef}
            mapCameraHeadingRef={mapCameraHeadingRef}
            size={size}
          />
        ))}
      </Canvas>
    </View>
  );
}

/** Preload one or many GLB sources to avoid first-frame loading hitches. */
MapARScene.preload = (sources: ModelSource | ModelSource[]) => {
  const list = Array.isArray(sources) ? sources : [sources];
  for (const s of list) Model.preload(s);
};
