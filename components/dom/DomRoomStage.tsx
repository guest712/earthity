import {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from 'react';
import { Platform, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import { HOME_ROOM_GRID, ROOM_CANVAS_H, ROOM_CANVAS_W, type RoomGridSize } from '../../features/homeRoom/homeRoom.constants';
import {
  clampRoomOrbitPitch,
  clampRoomOrbitZoom,
  defaultRoomCamera,
  floorItemAtScreenPoint,
  roomItemAtScreenPointOrbit,
  screenToBackWallSlot,
  screenToFloorCellOrbit,
  screenToGrid,
  screenToWallSlotOrbit,
  type RoomCameraState,
} from '../../features/homeRoom/homeRoom.logic';
import type {
  HomeRoomSave,
  RoomGhostPreview,
  RoomPlacedItem,
} from '../../features/homeRoom/homeRoom.types';

import DomMiniRoomCanvas from './DomMiniRoomCanvas';

export type RoomCell = { gridX: number; gridY: number };

export type RoomPointerHit = {
  /** Floor cell under the finger, or null when the ray misses the grid. */
  cell: RoomCell | null;
  /** Same ray, clamped into the grid — used while dragging a ghost. */
  clampedCell: RoomCell | null;
  wallSlot: number | null;
  /** Nearest placed item whose 3D body is under the finger. */
  item: RoomPlacedItem | null;
};

export type RoomStageHandle = {
  resetView: () => void;
};

type Props = {
  room: HomeRoomSave;
  ghost?: RoomGhostPreview | null;
  highlightCell?: RoomCell | null;
  selectedPlacedId?: string | null;
  /** Item currently held in hand: hidden in the scene and ignored by picking. */
  hiddenPlacedId?: string | null;
  width: number;
  height: number;
  /** A ghost follows the finger instead of orbiting the camera. */
  placing: boolean;
  /** Build mode with nothing in hand: a long-press may pick up a placed item. */
  canLift?: boolean;
  /** A sheet is open above the scene — swallow gestures entirely. */
  interactive?: boolean;
  /**
   * Camera store owned by the host. Survives unmounting the canvas (garden
   * trip, orientation change) so the room reopens at the same angle.
   */
  cameraStore?: MutableRefObject<RoomCameraState | null>;
  grid?: RoomGridSize;
  variant?: 'room' | 'yard';
  onHover: (hit: RoomPointerHit) => void;
  onPlace: (hit: RoomPointerHit) => void;
  onTap: (hit: RoomPointerHit) => void;
  onLongPress: (hit: RoomPointerHit) => void;
};

/** Movement beyond this many px is a drag, not a tap. */
const TAP_SLOP = 12;
const LONG_PRESS_MS = 420;
/** A full swipe across the canvas is half a turn. */
const YAW_PER_CANVAS = Math.PI;
const PITCH_PER_CANVAS = Math.PI * 0.75;
/** Ignore the first jitter of a pinch so the baseline is stable. */
const MIN_PINCH_DISTANCE = 24;

function touchDistance(event: GestureResponderEvent): number | null {
  const touches = event.nativeEvent.touches;
  if (!touches || touches.length < 2) return null;
  return Math.hypot(
    touches[0].pageX - touches[1].pageX,
    touches[0].pageY - touches[1].pageY
  );
}

function touchCount(event: GestureResponderEvent): number {
  return event.nativeEvent.touches?.length ?? 0;
}

function DomRoomStage(
  {
    room,
    ghost,
    highlightCell,
    selectedPlacedId,
    hiddenPlacedId,
    width,
    height,
    placing,
    canLift = false,
    interactive = true,
    cameraStore,
    grid = HOME_ROOM_GRID,
    variant = 'room',
    onHover,
    onPlace,
    onTap,
    onLongPress,
  }: Props,
  ref: React.Ref<RoomStageHandle>
) {
  const cameraRef = useRef<RoomCameraState>(cameraStore?.current ?? defaultRoomCamera());
  const [camera, setCamera] = useState<RoomCameraState>(cameraRef.current);
  const frameRef = useRef<number | null>(null);
  const sizeRef = useRef({ width, height });
  sizeRef.current = { width, height };
  const roomRef = useRef(room);
  roomRef.current = room;
  const placingRef = useRef(placing);
  placingRef.current = placing;
  const canLiftRef = useRef(canLift);
  canLiftRef.current = canLift;
  const hiddenRef = useRef(hiddenPlacedId);
  hiddenRef.current = hiddenPlacedId;
  const interactiveRef = useRef(interactive);
  interactiveRef.current = interactive;
  const gridRef = useRef(grid);
  gridRef.current = grid;

  const gestureRef = useRef({
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    pointers: 0,
    moved: false,
    pinched: false,
    lifting: false,
    pinchDistance: 0,
    pinchZoom: 1,
  });
  const longPressRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rnghPinchingRef = useRef(false);

  const scheduleCamera = useCallback(() => {
    if (frameRef.current != null) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null;
      setCamera(cameraRef.current);
    });
  }, []);

  // Gesture frames mutate a ref and repaint at most once per frame, so a drag
  // never re-renders the HUD or sheets sitting above the canvas.
  const applyCamera = useCallback(
    (patch: Partial<RoomCameraState>) => {
      cameraRef.current = { ...cameraRef.current, ...patch };
      if (cameraStore) cameraStore.current = cameraRef.current;
      scheduleCamera();
    },
    [cameraStore, scheduleCamera]
  );

  useEffect(
    () => () => {
      if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
      if (longPressRef.current) clearTimeout(longPressRef.current);
    },
    []
  );

  const clearLongPress = useCallback(() => {
    if (!longPressRef.current) return;
    clearTimeout(longPressRef.current);
    longPressRef.current = null;
  }, []);

  const resetView = useCallback(() => {
    cameraRef.current = defaultRoomCamera();
    if (cameraStore) cameraStore.current = cameraRef.current;
    scheduleCamera();
  }, [cameraStore, scheduleCamera]);

  useImperativeHandle(ref, () => ({ resetView }), [resetView]);

  const resolveHit = useCallback((px: number, py: number): RoomPointerHit => {
    const { width: w, height: h } = sizeRef.current;
    const currentRoom = roomRef.current;
    const ignoreId = hiddenRef.current ?? undefined;

    if (Platform.OS === 'web') {
      const sx = px * (ROOM_CANVAS_W / w);
      const sy = py * (ROOM_CANVAS_H / h);
      const cell = screenToGrid(sx, sy);
      const item = floorItemAtScreenPoint(currentRoom, sx, sy);
      return {
        cell,
        clampedCell: cell,
        wallSlot: screenToBackWallSlot(sx, sy),
        item: item && item.id === ignoreId ? null : item,
      };
    }

    const orbit = cameraRef.current;
    const viewport = { width: w, height: h, grid: gridRef.current };
    return {
      cell: screenToFloorCellOrbit(px, py, orbit, viewport),
      clampedCell: screenToFloorCellOrbit(px, py, orbit, { ...viewport, clamp: true }),
      wallSlot: screenToWallSlotOrbit(px, py, orbit, viewport),
      item: roomItemAtScreenPointOrbit(currentRoom, px, py, orbit, { ...viewport, ignoreId }),
    };
  }, []);

  const beginPinch = useCallback((distance: number) => {
    const gesture = gestureRef.current;
    gesture.pinched = true;
    gesture.moved = true;
    gesture.pinchDistance = distance;
    gesture.pinchZoom = cameraRef.current.zoom;
    clearLongPress();
  }, [clearLongPress]);

  const touchPoint = (event: GestureResponderEvent) => {
    const { locationX, locationY } = event.nativeEvent;
    return { x: locationX, y: locationY };
  };

  const onTouchStart = useCallback(
    (event: GestureResponderEvent) => {
      if (!interactiveRef.current) return;
      const pointers = touchCount(event);
      const distance = touchDistance(event);
      const { x, y } = touchPoint(event);

      if (pointers >= 2 && distance != null) {
        beginPinch(distance);
        return;
      }

      gestureRef.current = {
        startX: x,
        startY: y,
        lastX: x,
        lastY: y,
        pointers,
        moved: false,
        pinched: false,
        lifting: false,
        pinchDistance: 0,
        pinchZoom: cameraRef.current.zoom,
      };
      clearLongPress();
      if (placingRef.current) {
        onHover(resolveHit(x, y));
        return;
      }
      if (!canLiftRef.current) return;
      longPressRef.current = setTimeout(() => {
        longPressRef.current = null;
        const gesture = gestureRef.current;
        if (gesture.moved || gesture.pinched || gesture.lifting) return;
        const hit = resolveHit(gesture.startX, gesture.startY);
        if (!hit.item) return;
        // Mark the drag immediately so the camera cannot steal the same
        // finger while React applies `movingId`.
        gesture.lifting = true;
        onLongPress(hit);
      }, LONG_PRESS_MS);
    },
    [beginPinch, clearLongPress, onHover, onLongPress, resolveHit]
  );

  const onTouchMove = useCallback(
    (event: GestureResponderEvent) => {
      if (!interactiveRef.current) return;
      const gesture = gestureRef.current;
      const { x, y } = touchPoint(event);
      const pointers = touchCount(event);
      const distance = touchDistance(event);

      if (pointers !== gesture.pointers) {
        gesture.pointers = pointers;
        gesture.lastX = x;
        gesture.lastY = y;
        gesture.moved = true;
        clearLongPress();
        if (distance != null) {
          beginPinch(distance);
          return;
        }
      }

      if (distance != null) {
        gesture.pinched = true;
        gesture.moved = true;
        clearLongPress();
        if (rnghPinchingRef.current) return;
        if (gesture.pinchDistance < MIN_PINCH_DISTANCE) {
          beginPinch(distance);
          return;
        }
        applyCamera({
          zoom: clampRoomOrbitZoom(gesture.pinchZoom * (distance / gesture.pinchDistance)),
        });
        return;
      }

      const dx = x - gesture.startX;
      const dy = y - gesture.startY;
      if (!gesture.moved && dx * dx + dy * dy > TAP_SLOP * TAP_SLOP) {
        gesture.moved = true;
        clearLongPress();
      }

      if (placingRef.current || gesture.lifting) {
        gesture.lastX = x;
        gesture.lastY = y;
        onHover(resolveHit(x, y));
        return;
      }

      if (!gesture.moved) return;

      const stepX = x - gesture.lastX;
      const stepY = y - gesture.lastY;
      gesture.lastX = x;
      gesture.lastY = y;
      const { width: w, height: h } = sizeRef.current;
      const orbit = cameraRef.current;
      applyCamera({
        yaw: orbit.yaw - (stepX * YAW_PER_CANVAS) / Math.max(1, w),
        pitch: clampRoomOrbitPitch(orbit.pitch + (stepY * PITCH_PER_CANVAS) / Math.max(1, h)),
      });
    },
    [applyCamera, beginPinch, clearLongPress, onHover, resolveHit]
  );

  const finishGesture = useCallback(
    (event: GestureResponderEvent) => {
      if (!interactiveRef.current) return;
      const remaining = touchCount(event);
      const gesture = gestureRef.current;
      if (remaining > 0) {
        const { x, y } = touchPoint(event);
        gesture.pointers = remaining;
        gesture.lastX = x;
        gesture.lastY = y;
        return;
      }
      clearLongPress();
      const { x, y } = touchPoint(event);
      if (gesture.pinched) return;
      if (placingRef.current || gesture.lifting) {
        onPlace(resolveHit(x, y));
        gesture.lifting = false;
        return;
      }
      if (!gesture.moved) onTap(resolveHit(x, y));
    },
    [clearLongPress, onPlace, onTap, resolveHit]
  );

  const onTouchCancel = useCallback(() => {
    clearLongPress();
    gestureRef.current.moved = true;
    gestureRef.current.lifting = false;
  }, [clearLongPress]);

  const pinchGesture = useMemo(
    () =>
      Gesture.Pinch()
        .enabled(interactive)
        .runOnJS(true)
        .onStart(() => {
          if (!interactiveRef.current) return;
          rnghPinchingRef.current = true;
          const gesture = gestureRef.current;
          gesture.pinched = true;
          gesture.moved = true;
          gesture.pinchZoom = cameraRef.current.zoom;
          clearLongPress();
        })
        .onUpdate((event) => {
          if (!interactiveRef.current || !rnghPinchingRef.current) return;
          applyCamera({
            zoom: clampRoomOrbitZoom(gestureRef.current.pinchZoom * event.scale),
          });
        })
        .onFinalize(() => {
          rnghPinchingRef.current = false;
        }),
    [applyCamera, clearLongPress, interactive]
  );

  return (
    <GestureDetector gesture={pinchGesture}>
    <View
      collapsable={false}
      style={[StyleSheet.absoluteFill, styles.root]}
      onLayout={(event) => {
        const { width: w, height: h } = event.nativeEvent.layout;
        if (w > 0 && h > 0) sizeRef.current = { width: w, height: h };
      }}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={finishGesture}
      onTouchCancel={onTouchCancel}
    >
      <DomMiniRoomCanvas
        room={room}
        highlightCell={highlightCell}
        selectedPlacedId={selectedPlacedId}
        hiddenPlacedId={hiddenPlacedId}
        ghost={ghost}
        camera={camera}
        width={width}
        height={height}
        grid={grid}
        variant={variant}
      />
    </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden' },
});

export default memo(forwardRef<RoomStageHandle, Props>(DomRoomStage));
