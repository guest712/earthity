/* eslint-disable @typescript-eslint/no-require-imports */
import { Canvas, useFrame, useThree } from '@react-three/fiber/native';
import { Suspense, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { Color, Mesh, type Object3D } from 'three';

import {
  HOME_ROOM_GRID,
  ROOM_CANVAS_H,
  ROOM_CANVAS_W,
  ROOM_ORBIT_BASE,
  ROOM_ORBIT_LOOK,
  type RoomGridSize,
} from '../../features/homeRoom/homeRoom.constants';
import {
  defaultRoomCamera,
  roomCanvasCameraZoom,
  roomItemWorldPosition,
  roomOrbitCamera,
  type RoomCameraState,
} from '../../features/homeRoom/homeRoom.logic';
import type {
  HomeRoomSave,
  RoomGhostPreview,
  RoomPlaceableItemId,
  RoomPlacedItem,
} from '../../features/homeRoom/homeRoom.types';
import Model, { type ModelSource } from '../three/Model';

type Props = {
  room: HomeRoomSave;
  highlightCell?: { gridX: number; gridY: number } | null;
  selectedPlacedId?: string | null;
  /** Item held in hand while moving: drawn as the ghost instead of in place. */
  hiddenPlacedId?: string | null;
  ghost?: RoomGhostPreview | null;
  camera?: RoomCameraState;
  width?: number;
  height?: number;
  grid?: RoomGridSize;
  variant?: 'room' | 'yard';
};

const ROOM_MODELS: Record<RoomPlaceableItemId, ModelSource> = {
  workbench: require('../../assets/models/room/workbench.glb'),
  flowerpot: require('../../assets/models/room/flowerpot.glb'),
  compost_bin: require('../../assets/models/room/compost_bin.glb'),
  paper_lantern: require('../../assets/models/room/paper_lantern.glb'),
  papier_vase: require('../../assets/models/room/papier_vase.glb'),
  papier_mask: require('../../assets/models/room/papier_mask.glb'),
  perfume_table: require('../../assets/models/room/perfume_table.glb'),
  bed: require('../../assets/models/room/bed.glb'),
  earth_planter: require('../../assets/models/room/earth_planter.glb'),
  yard_gate: require('../../assets/models/room/yard_gate.glb'),
  kitchen_cabinet: require('../../assets/models/room/kitchen_cabinet.glb'),
  crate: require('../../assets/models/room/crate.glb'),
  tape_recorder: require('../../assets/models/room/tape_recorder.glb'),
};

const TARGET_MODEL_SIZE: Record<RoomPlaceableItemId, number> = {
  workbench: 1.65,
  flowerpot: 0.62,
  compost_bin: 0.86,
  paper_lantern: 0.72,
  papier_vase: 0.58,
  papier_mask: 0.68,
  perfume_table: 1.65,
  bed: 1.72,
  earth_planter: 0.76,
  yard_gate: 1.46,
  kitchen_cabinet: 0.9,
  crate: 0.9,
  tape_recorder: 0.78,
};

const SURFACE_COLORS = {
  default: { floor: '#788071', wall: '#909989' },
  sage: { floor: '#627c67', wall: '#78917c' },
  clay: { floor: '#886f61', wall: '#9c8171' },
  mist: { floor: '#6d7880', wall: '#849098' },
} as const;

function CameraRig({
  orbit,
  canvasWidth,
  canvasHeight,
  grid,
}: {
  orbit: RoomCameraState;
  canvasWidth: number;
  canvasHeight: number;
  grid: RoomGridSize;
}) {
  const { camera, invalidate } = useThree();
  useLayoutEffect(() => {
    const look = ROOM_ORBIT_LOOK;
    const { position } = roomOrbitCamera(orbit);
    camera.position.set(position.x, position.y, position.z);
    camera.lookAt(look.x, look.y, look.z);
    const fit = Math.min(HOME_ROOM_GRID.w / grid.w, HOME_ROOM_GRID.d / grid.d);
    camera.zoom = roomCanvasCameraZoom(orbit.zoom, canvasWidth, canvasHeight) * fit;
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, canvasHeight, canvasWidth, grid.d, grid.w, invalidate, orbit]);
  return null;
}

function InvalidateOnChange({ token }: { token: string }) {
  const { invalidate } = useThree();
  useLayoutEffect(() => {
    invalidate();
  }, [invalidate, token]);
  return null;
}

function applyGhostMaterials(root: Object3D) {
  let found = false;
  root.traverse((obj) => {
    if (!(obj instanceof Mesh) || !obj.material) return;
    found = true;
    const list = Array.isArray(obj.material) ? obj.material : [obj.material];
    const next = list.map((mat) => {
      if (!mat || mat.userData.earthityGhost) return mat;
      const cloned = mat.clone();
      cloned.transparent = true;
      cloned.opacity = 0.52;
      cloned.depthWrite = false;
      cloned.userData = { ...cloned.userData, earthityGhost: true };
      cloned.needsUpdate = true;
      return cloned;
    });
    obj.material = Array.isArray(obj.material) ? next : next[0];
  });
  return found;
}

function NormalizedRoomModel({
  room,
  item,
  selected,
  grid,
}: {
  room: HomeRoomSave;
  item: RoomPlacedItem;
  selected: boolean;
  grid: RoomGridSize;
}) {
  const [metrics, setMetrics] = useState<{
    bottom: number;
    center: { x: number; y: number; z: number };
    maxDim: number;
  } | null>(null);
  const onMetrics = useCallback((next: {
    bottom: number;
    center: { x: number; y: number; z: number };
    maxDim: number;
    sizeSq: number;
  }) => setMetrics((current) => current ?? next), []);
  const scale = metrics ? TARGET_MODEL_SIZE[item.itemId] / metrics.maxDim : 1;
  const position = roomItemWorldPosition(room, item, grid);
  const rotationY = -(item.rotation * Math.PI) / 2;
  const modelOffset: [number, number, number] = metrics
    ? [
        -metrics.center.x,
        item.mount === 'wall' || item.mount === 'ceiling'
          ? -metrics.center.y
          : metrics.bottom,
        -metrics.center.z,
      ]
    : [0, 0, 0];

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {selected ? (
        <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.46, 0.55, 32]} />
          <meshBasicMaterial color="#e8c97a" transparent opacity={0.92} />
        </mesh>
      ) : null}
      <group scale={scale}>
        <Model
          source={ROOM_MODELS[item.itemId]}
          position={modelOffset}
          onModelMetrics={onMetrics}
        />
      </group>
    </group>
  );
}

function GhostRoomModel({
  room,
  ghost,
  grid,
}: {
  room: HomeRoomSave;
  ghost: RoomGhostPreview;
  grid: RoomGridSize;
}) {
  const groupRef = useRef<Object3D>(null);
  const ghostItem: RoomPlacedItem = {
    id: 'ghost',
    itemId: ghost.itemId,
    mount: ghost.mount,
    gridX: ghost.gridX,
    gridY: ghost.gridY,
    rotation: ghost.rotation,
    supportId: ghost.supportId,
  };
  const [metrics, setMetrics] = useState<{
    bottom: number;
    center: { x: number; y: number; z: number };
    maxDim: number;
  } | null>(null);
  const onMetrics = useCallback((next: {
    bottom: number;
    center: { x: number; y: number; z: number };
    maxDim: number;
    sizeSq: number;
  }) => setMetrics((current) => current ?? next), []);
  const scale = metrics ? TARGET_MODEL_SIZE[ghost.itemId] / metrics.maxDim : 1;
  const position = roomItemWorldPosition(room, ghostItem, grid);
  const rotationY = -(ghost.rotation * Math.PI) / 2;
  const modelOffset: [number, number, number] = metrics
    ? [
        -metrics.center.x,
        ghost.mount === 'wall' || ghost.mount === 'ceiling'
          ? -metrics.center.y
          : metrics.bottom,
        -metrics.center.z,
      ]
    : [0, 0, 0];

  useFrame(() => {
    const root = groupRef.current;
    if (!root) return;
    applyGhostMaterials(root);
  });

  return (
    <group ref={groupRef} position={position} rotation={[0, rotationY, 0]}>
      <group scale={scale}>
        <Model
          source={ROOM_MODELS[ghost.itemId]}
          position={modelOffset}
          onModelMetrics={onMetrics}
        />
      </group>
    </group>
  );
}

function RoomScene({
  room,
  highlightCell,
  selectedPlacedId,
  hiddenPlacedId,
  ghost,
  camera,
  width = ROOM_CANVAS_W,
  height = ROOM_CANVAS_H,
  grid = HOME_ROOM_GRID,
  variant = 'room',
}: Props) {
  const orbit = camera ?? defaultRoomCamera();
  const isYard = variant === 'yard';
  const floorColor = isYard ? '#4d7a3e' : SURFACE_COLORS[room.floorStyle].floor;
  const altFloor = isYard ? '#5a8a48' : floorColor;
  const wallColor = SURFACE_COLORS[room.wallStyle].wall;
  const fenceColor = '#6b5a3d';
  const gridCells = useMemo(() => {
    const cells: { x: number; z: number; key: string; alt: boolean }[] = [];
    for (let y = 0; y < grid.d; y += 1) {
      for (let x = 0; x < grid.w; x += 1) {
        cells.push({
          x: x - grid.w / 2 + 0.5,
          z: y - grid.d / 2 + 0.5,
          key: `${x}:${y}`,
          alt: (x + y) % 2 === 0,
        });
      }
    }
    return cells;
  }, [grid.d, grid.w]);
  const highlightCells = ghost?.cells ?? (highlightCell ? [highlightCell] : []);
  const highlightColor = ghost ? (ghost.valid ? '#78dc96' : '#c9695e') : '#78dc96';

  return (
    <>
      <CameraRig orbit={orbit} canvasWidth={width} canvasHeight={height} grid={grid} />
      <InvalidateOnChange
        token={`${ghost?.itemId ?? ''}:${ghost?.gridX ?? ''}:${ghost?.gridY ?? ''}:${ghost?.rotation ?? ''}:${ghost?.valid ?? ''}:${selectedPlacedId ?? ''}:${hiddenPlacedId ?? ''}`}
      />
      <color attach="background" args={[isYard ? '#142016' : '#18221c']} />
      <ambientLight intensity={1.65} />
      <directionalLight position={[4, 8, 5]} intensity={2.1} color="#fff3d2" />
      <directionalLight position={[-5, 4, -3]} intensity={0.65} color="#9fd6bb" />

      {gridCells.map((cell) => (
        <mesh key={cell.key} position={[cell.x, 0, cell.z]} receiveShadow>
          <boxGeometry args={[0.98, 0.06, 0.98]} />
          <meshStandardMaterial color={cell.alt ? altFloor : floorColor} roughness={0.92} />
        </mesh>
      ))}

      {isYard ? (
        <group>
          <mesh position={[0, 0.28, -grid.d / 2 - 0.05]}>
            <boxGeometry args={[grid.w + 0.2, 0.56, 0.1]} />
            <meshStandardMaterial color={fenceColor} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.28, grid.d / 2 + 0.05]}>
            <boxGeometry args={[grid.w + 0.2, 0.56, 0.1]} />
            <meshStandardMaterial color={fenceColor} roughness={0.9} />
          </mesh>
          <mesh position={[-grid.w / 2 - 0.05, 0.28, 0]}>
            <boxGeometry args={[0.1, 0.56, grid.d + 0.2]} />
            <meshStandardMaterial color={fenceColor} roughness={0.9} />
          </mesh>
          <mesh position={[grid.w / 2 + 0.05, 0.28, 0]}>
            <boxGeometry args={[0.1, 0.56, grid.d + 0.2]} />
            <meshStandardMaterial color={fenceColor} roughness={0.9} />
          </mesh>
        </group>
      ) : room.shell !== 'open' ? (
        <group>
          <mesh position={[0, 1.05, -grid.d / 2 - 0.04]}>
            <boxGeometry args={[grid.w + 0.12, 2.1, 0.1]} />
            <meshStandardMaterial color={wallColor} roughness={0.95} transparent opacity={room.shell === 'ruin' ? 0.76 : 1} />
          </mesh>
          <mesh position={[-grid.w / 2 - 0.04, 1.05, 0]}>
            <boxGeometry args={[0.1, 2.1, grid.d + 0.12]} />
            <meshStandardMaterial color={new Color(wallColor).multiplyScalar(0.84)} roughness={0.95} transparent opacity={room.shell === 'ruin' ? 0.76 : 1} />
          </mesh>
        </group>
      ) : null}

      {highlightCells.map((cell) => (
        <mesh
          key={`hl-${cell.gridX}-${cell.gridY}`}
          position={[cell.gridX - grid.w / 2 + 0.5, 0.052, cell.gridY - grid.d / 2 + 0.5]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.9, 0.9]} />
          <meshBasicMaterial color={highlightColor} transparent opacity={ghost ? 0.5 : 0.42} />
        </mesh>
      ))}

      {ghost?.mount === 'wall' ? (
        <mesh position={[ghost.gridX - grid.w / 2 + 0.5, 1.0, -grid.d / 2 + 0.08]}>
          <planeGeometry args={[0.86, 1.45]} />
          <meshBasicMaterial color={highlightColor} transparent opacity={0.32} />
        </mesh>
      ) : null}

      <Suspense fallback={null}>
        {room.placed
          .filter((item) => item.id !== hiddenPlacedId && item.supportId !== hiddenPlacedId)
          .map((item) => (
            <NormalizedRoomModel
              key={item.id}
              room={room}
              item={item}
              selected={selectedPlacedId === item.id}
              grid={grid}
            />
          ))}
        {ghost ? <GhostRoomModel key={`ghost-${ghost.itemId}`} room={room} ghost={ghost} grid={grid} /> : null}
      </Suspense>
    </>
  );
}

export default function DomMiniRoomCanvas(props: Props) {
  const width = props.width ?? ROOM_CANVAS_W;
  const height = props.height ?? ROOM_CANVAS_H;
  return (
    <View pointerEvents="none" style={{ width, height }} collapsable={false}>
      <Canvas
        pointerEvents="none"
        style={{ width, height }}
        orthographic
        frameloop={props.ghost ? 'always' : 'demand'}
        camera={{
          position: [ROOM_ORBIT_BASE.x, ROOM_ORBIT_BASE.y, ROOM_ORBIT_BASE.z],
          zoom: roomCanvasCameraZoom(props.camera?.zoom ?? 1, width, height),
          near: 0.1,
          far: 100,
        }}
      >
        <RoomScene {...props} width={width} height={height} />
      </Canvas>
    </View>
  );
}
