import {
  HOME_ROOM_GRID,
  ROOM_CANVAS_H,
  ROOM_CANVAS_W,
  ROOM_GRID_D,
  ROOM_GRID_W,
  ROOM_ITEM_HIT_PADDING,
  ROOM_ITEM_MODEL_H,
  ROOM_ITEM_MODEL_W,
  ROOM_ORBIT_BASE,
  ROOM_ORBIT_BASE_PITCH,
  ROOM_ORBIT_BASE_ZOOM,
  ROOM_ORBIT_HORIZONTAL,
  ROOM_ORBIT_LOOK,
  ROOM_ORBIT_PITCH_MAX,
  ROOM_ORBIT_PITCH_MIN,
  ROOM_ORBIT_RADIUS,
  ROOM_ORBIT_ZOOM_MAX,
  ROOM_ORBIT_ZOOM_MIN,
  ROOM_ORIGIN_X,
  ROOM_ORIGIN_Y,
  ROOM_TILE_H,
  ROOM_TILE_W,
  ROOM_WALL_H,
  type RoomGridSize,
} from './homeRoom.constants';
import { ROOM_ITEM_DEFS, ROOM_PLACEABLE_ITEM_IDS, roomItemMount } from './homeRoomItems';
import type {
  HomeRoomSave,
  RoomGhostPreview,
  RoomItemMount,
  RoomItemRotation,
  HomeRoomShell,
  RoomPlacedItem,
  RoomPlaceableItemId,
  RoomSurfaceStyle,
} from './homeRoom.types';

export const LEGACY_STARTER_WORKBENCH_ID = 'starter-workbench';

export const defaultHomeRoomSave = (): HomeRoomSave => ({
  wallStyle: 'default',
  floorStyle: 'default',
  shell: 'open',
  placed: [],
});

/** Fresh empty plot for the origin picker — never spread the in-memory room. */
export function roomSaveForHomeOrigin(origin: 'abandoned' | 'custom'): HomeRoomSave {
  return {
    ...defaultHomeRoomSave(),
    shell: origin === 'abandoned' ? 'ruin' : 'open',
    wallStyle: origin === 'abandoned' ? 'clay' : 'default',
  };
}

const VALID_SURFACE = new Set<RoomSurfaceStyle>(['default', 'sage', 'clay', 'mist']);
const VALID_ITEMS = new Set<RoomPlaceableItemId>(ROOM_PLACEABLE_ITEM_IDS);
const VALID_SHELLS = new Set<HomeRoomShell>(['open', 'ruin', 'built', 'legacy']);
const VALID_MOUNTS = new Set<RoomItemMount>(['floor', 'wall', 'ceiling', 'surface']);

export function roomItemFootprint(
  itemId: RoomPlaceableItemId,
  rotation: RoomItemRotation
): { width: number; depth: number } {
  const base = ROOM_ITEM_DEFS[itemId].footprint;
  return rotation % 2 === 1
    ? { width: base.depth, depth: base.width }
    : base;
}

export function roomItemFloorCells(
  item: Pick<RoomPlacedItem, 'itemId' | 'gridX' | 'gridY' | 'rotation'>
): { gridX: number; gridY: number }[] {
  const footprint = roomItemFootprint(item.itemId, item.rotation);
  const cells: { gridX: number; gridY: number }[] = [];
  for (let dy = 0; dy < footprint.depth; dy += 1) {
    for (let dx = 0; dx < footprint.width; dx += 1) {
      cells.push({ gridX: item.gridX + dx, gridY: item.gridY + dy });
    }
  }
  return cells;
}

export function floorCellsFit(
  room: HomeRoomSave,
  candidate: Pick<RoomPlacedItem, 'id' | 'itemId' | 'gridX' | 'gridY' | 'rotation'>,
  grid: RoomGridSize = HOME_ROOM_GRID
): boolean {
  const cells = roomItemFloorCells(candidate);
  if (
    cells.some(
      ({ gridX, gridY }) =>
        gridX < 0 || gridX >= grid.w || gridY < 0 || gridY >= grid.d
    )
  ) return false;
  return !room.placed.some(
    (other) =>
      other.id !== candidate.id &&
      other.mount === 'floor' &&
      roomItemFloorCells(other).some((otherCell) =>
        cells.some(
          (cell) => cell.gridX === otherCell.gridX && cell.gridY === otherCell.gridY
        )
      )
  );
}

export function normalizeHomeRoomSave(input: unknown): HomeRoomSave {
  const base = defaultHomeRoomSave();
  if (!input || typeof input !== 'object') return base;
  const src = input as Partial<HomeRoomSave>;
  const wallStyle = VALID_SURFACE.has(src.wallStyle as RoomSurfaceStyle)
    ? (src.wallStyle as RoomSurfaceStyle)
    : base.wallStyle;
  const floorStyle = VALID_SURFACE.has(src.floorStyle as RoomSurfaceStyle)
    ? (src.floorStyle as RoomSurfaceStyle)
    : base.floorStyle;
  // Missing shell means the room predates the home-origin choice and must keep
  // its previous, fully usable walls.
  const shell = VALID_SHELLS.has(src.shell as HomeRoomShell)
    ? (src.shell as HomeRoomShell)
    : 'legacy';

  const placed: RoomPlacedItem[] = [];
  if (Array.isArray(src.placed)) {
    for (const row of src.placed) {
      if (!row || typeof row !== 'object') continue;
      const r = row as Partial<RoomPlacedItem>;
      if (
        typeof r.id !== 'string' ||
        !VALID_ITEMS.has(r.itemId as RoomPlaceableItemId) ||
        typeof r.gridX !== 'number' ||
        typeof r.gridY !== 'number'
      ) {
        continue;
      }
      // Old builds placed a free starter bench automatically. It is returned
      // to inventory by save normalization so every player performs placement.
      if (r.id === LEGACY_STARTER_WORKBENCH_ID && r.itemId === 'workbench') {
        continue;
      }
      const itemId = r.itemId as RoomPlaceableItemId;
      const mount: RoomItemMount = VALID_MOUNTS.has(r.mount as RoomItemMount)
        ? (r.mount as RoomItemMount)
        : roomItemMount(itemId);
      if (!ROOM_ITEM_DEFS[itemId].mounts.includes(mount)) continue;
      const rotation: RoomItemRotation =
        r.rotation === 1 || r.rotation === 2 || r.rotation === 3 ? r.rotation : 0;
      const candidate: RoomPlacedItem = {
        id: r.id,
        itemId,
        mount,
        gridX: r.gridX,
        gridY: mount === 'wall' ? 0 : r.gridY,
        rotation,
        supportId: typeof r.supportId === 'string' ? r.supportId : undefined,
      };
      if (mount === 'floor' && !floorCellsFit({ ...base, placed }, candidate)) continue;
      if (
        mount === 'wall' &&
        (r.gridX < 0 || r.gridX >= ROOM_GRID_W ||
          placed.some((item) => item.mount === 'wall' && item.gridX === r.gridX))
      ) continue;
      if (mount === 'ceiling' && (
        r.gridX < 0 || r.gridX >= ROOM_GRID_W || r.gridY < 0 || r.gridY >= ROOM_GRID_D ||
        placed.some(
          (item) => item.mount === 'ceiling' && item.gridX === r.gridX && item.gridY === r.gridY
        )
      )) continue;
      if (mount === 'surface') {
        const support = placed.find((item) => item.id === candidate.supportId);
        if (!support || !ROOM_ITEM_DEFS[support.itemId].acceptsSurfaceItem) continue;
        if (placed.some((item) => item.mount === 'surface' && item.supportId === support.id)) continue;
        candidate.gridX = support.gridX;
        candidate.gridY = support.gridY;
      }
      placed.push(candidate);
    }
  }

  return { wallStyle, floorStyle, shell, placed };
}

export function gridToScreen(gx: number, gy: number): { x: number; y: number } {
  return {
    x: ROOM_ORIGIN_X + (gx - gy) * (ROOM_TILE_W / 2),
    y: ROOM_ORIGIN_Y + (gx + gy) * (ROOM_TILE_H / 2),
  };
}

export function backWallSlotCenter(slotX: number): { x: number; y: number } {
  const { x, y } = gridToScreen(slotX, 0);
  return { x, y: y - ROOM_WALL_H / 2 - ROOM_TILE_H / 2 + 4 };
}

export function floorDiamondPath(gx: number, gy: number) {
  const { x: cx, y: cy } = gridToScreen(gx, gy);
  return [
    { x: cx, y: cy - ROOM_TILE_H / 2 },
    { x: cx + ROOM_TILE_W / 2, y: cy },
    { x: cx, y: cy + ROOM_TILE_H / 2 },
    { x: cx - ROOM_TILE_W / 2, y: cy },
  ];
}

export function pointInDiamond(px: number, py: number, gx: number, gy: number): boolean {
  const { x: cx, y: cy } = gridToScreen(gx, gy);
  const dx = Math.abs(px - cx);
  const dy = Math.abs(py - cy);
  return dx / (ROOM_TILE_W / 2) + dy / (ROOM_TILE_H / 2) <= 1.01;
}

export function pointInBackWallSlot(px: number, py: number, slotX: number): boolean {
  const { x, y } = backWallSlotCenter(slotX);
  return Math.abs(px - x) <= 22 && Math.abs(py - y) <= 26;
}

export function screenToGrid(px: number, py: number): { gridX: number; gridY: number } | null {
  for (let gy = ROOM_GRID_D - 1; gy >= 0; gy -= 1) {
    for (let gx = ROOM_GRID_W - 1; gx >= 0; gx -= 1) {
      if (pointInDiamond(px, py, gx, gy)) return { gridX: gx, gridY: gy };
    }
  }
  return null;
}

export function screenToBackWallSlot(px: number, py: number): number | null {
  for (let slotX = ROOM_GRID_W - 1; slotX >= 0; slotX -= 1) {
    if (pointInBackWallSlot(px, py, slotX)) return slotX;
  }
  return null;
}

type Vec3 = { x: number; y: number; z: number };

function vec3(x: number, y: number, z: number): Vec3 {
  return { x, y, z };
}

function hypot3(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z);
}

function normalize3(v: Vec3): Vec3 {
  const len = hypot3(v) || 1;
  return vec3(v.x / len, v.y / len, v.z / len);
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return vec3(
    a.y * b.z - a.z * b.y,
    a.z * b.x - a.x * b.z,
    a.x * b.y - a.y * b.x
  );
}

export function clampRoomOrbitZoom(zoom: number): number {
  return Math.min(ROOM_ORBIT_ZOOM_MAX, Math.max(ROOM_ORBIT_ZOOM_MIN, zoom));
}

export function clampRoomOrbitPitch(pitch: number): number {
  return Math.min(ROOM_ORBIT_PITCH_MAX, Math.max(ROOM_ORBIT_PITCH_MIN, pitch));
}

/**
 * Ortho zoom that keeps the designed 300×230 world view readable on any
 * canvas. Width-only scaling used to clip the room on a short landscape
 * viewport; the tighter of the two axes now wins, so portrait fullscreen
 * stays the same size and a rotated phone still shows the whole grid.
 */
export function roomCanvasCameraZoom(
  userZoom: number,
  width: number,
  height: number = ROOM_CANVAS_H
): number {
  const widthFit = width / ROOM_CANVAS_W;
  const heightFit = height > 0 ? height / ROOM_CANVAS_H : widthFit;
  return ROOM_ORBIT_BASE_ZOOM * Math.min(widthFit, heightFit) * userZoom;
}

/** Orbit state shared by the canvas, the gesture layer and hit testing. */
export type RoomCameraState = {
  /** Horizontal orbit around the room, radians. */
  yaw: number;
  /** Vertical orbit, radians above the floor plane. */
  pitch: number;
  /** User zoom multiplier on top of the responsive base zoom. */
  zoom: number;
};

export const defaultRoomCamera = (): RoomCameraState => ({
  yaw: 0,
  pitch: ROOM_ORBIT_BASE_PITCH,
  zoom: 1,
});

export type RoomViewport = { width?: number; height?: number; grid?: RoomGridSize };

function viewportGrid(viewport: RoomViewport): RoomGridSize {
  return viewport.grid ?? HOME_ROOM_GRID;
}

function viewportSize(viewport: RoomViewport): { width: number; height: number } {
  return {
    width: viewport.width ?? ROOM_CANVAS_W,
    height: viewport.height ?? ROOM_CANVAS_H,
  };
}

/** Camera basis matching `DomMiniRoomCanvas` orthographic lookAt. */
export function roomOrbitCamera(camera: RoomCameraState): {
  position: Vec3;
  xAxis: Vec3;
  yAxis: Vec3;
  lookDir: Vec3;
} {
  const look = ROOM_ORBIT_LOOK;
  const ox = ROOM_ORBIT_BASE.x - look.x;
  const oz = ROOM_ORBIT_BASE.z - look.z;
  const pitch = clampRoomOrbitPitch(camera.pitch);
  // Keep the default azimuth but re-derive the distance from the pitch so the
  // camera slides along a sphere instead of drifting away from the room.
  const horizontal = (ROOM_ORBIT_RADIUS * Math.cos(pitch)) / ROOM_ORBIT_HORIZONTAL;
  const c = Math.cos(camera.yaw);
  const s = Math.sin(camera.yaw);
  const position = vec3(
    look.x + (ox * c - oz * s) * horizontal,
    look.y + ROOM_ORBIT_RADIUS * Math.sin(pitch),
    look.z + (ox * s + oz * c) * horizontal
  );
  const lookDir = normalize3(
    vec3(look.x - position.x, look.y - position.y, look.z - position.z)
  );
  const zAxis = vec3(-lookDir.x, -lookDir.y, -lookDir.z);
  const xAxis = normalize3(cross3(vec3(0, 1, 0), zAxis));
  const yAxis = cross3(zAxis, xAxis);
  return { position, xAxis, yAxis, lookDir };
}

function unprojectRoomOrbitRay(
  px: number,
  py: number,
  camera: RoomCameraState,
  width: number,
  height: number
): { origin: Vec3; dir: Vec3 } {
  const { position, xAxis, yAxis, lookDir } = roomOrbitCamera(camera);
  const ndcX = (px / width) * 2 - 1;
  const ndcY = 1 - (py / height) * 2;
  const cameraZoom = roomCanvasCameraZoom(camera.zoom, width, height);
  const halfW = width / (2 * cameraZoom);
  const halfH = height / (2 * cameraZoom);
  return {
    origin: vec3(
      position.x + xAxis.x * ndcX * halfW + yAxis.x * ndcY * halfH,
      position.y + xAxis.y * ndcX * halfW + yAxis.y * ndcY * halfH,
      position.z + xAxis.z * ndcX * halfW + yAxis.z * ndcY * halfH
    ),
    dir: lookDir,
  };
}

function worldToFloorCell(
  x: number,
  z: number,
  clampToGrid: boolean,
  grid: RoomGridSize = HOME_ROOM_GRID
): { gridX: number; gridY: number } | null {
  const rawX = Math.floor(x + grid.w / 2);
  const rawY = Math.floor(z + grid.d / 2);
  if (clampToGrid) {
    return {
      gridX: Math.min(grid.w - 1, Math.max(0, rawX)),
      gridY: Math.min(grid.d - 1, Math.max(0, rawY)),
    };
  }
  if (rawX < 0 || rawX >= grid.w || rawY < 0 || rawY >= grid.d) {
    return null;
  }
  return { gridX: rawX, gridY: rawY };
}

export function screenToFloorCellOrbit(
  px: number,
  py: number,
  camera: RoomCameraState,
  options: RoomViewport & { clamp?: boolean } = {}
): { gridX: number; gridY: number } | null {
  const { width, height } = viewportSize(options);
  const { origin, dir } = unprojectRoomOrbitRay(px, py, camera, width, height);
  if (Math.abs(dir.y) < 1e-5) return null;
  const t = -origin.y / dir.y;
  if (!Number.isFinite(t)) return null;
  return worldToFloorCell(
    origin.x + dir.x * t,
    origin.z + dir.z * t,
    options.clamp === true,
    viewportGrid(options)
  );
}

export function screenToWallSlotOrbit(
  px: number,
  py: number,
  camera: RoomCameraState,
  options: RoomViewport = {}
): number | null {
  const { width, height } = viewportSize(options);
  const { origin, dir } = unprojectRoomOrbitRay(px, py, camera, width, height);
  if (Math.abs(dir.z) < 1e-5) return null;
  const planeZ = -ROOM_GRID_D / 2;
  const t = (planeZ - origin.z) / dir.z;
  if (!Number.isFinite(t) || t < 0) return null;
  const hitY = origin.y + dir.y * t;
  const hitX = origin.x + dir.x * t;
  if (hitY < 0.18 || hitY > 2.2) return null;
  const slot = Math.floor(hitX + ROOM_GRID_W / 2);
  if (slot < 0 || slot >= ROOM_GRID_W) return null;
  return slot;
}

/** Y anchors shared by the 3D renderer and the hit boxes. */
export const ROOM_FLOOR_ITEM_Y = 0.055;
/** Fallback countertop height when a surface item's support is missing. */
export const ROOM_SURFACE_ITEM_Y = 0.92;
export const ROOM_CEILING_ITEM_Y = 1.72;
export const ROOM_WALL_ITEM_Y = 1.0;

/**
 * World anchor of a placed item. Floor and surface items are anchored at their
 * base, wall and ceiling items at their centre — exactly how the canvas mounts
 * the model, so hit boxes cannot drift away from what the player sees.
 */
export function roomItemWorldPosition(
  room: HomeRoomSave,
  item: Pick<RoomPlacedItem, 'itemId' | 'mount' | 'gridX' | 'gridY' | 'rotation' | 'supportId'>,
  grid: RoomGridSize = HOME_ROOM_GRID
): [number, number, number] {
  if (item.mount === 'wall') {
    return [item.gridX - grid.w / 2 + 0.04, ROOM_WALL_ITEM_Y, -grid.d / 2 + 0.035];
  }
  if (item.mount === 'surface') {
    const support = room.placed.find((placed) => placed.id === item.supportId);
    const footprint = roomItemFootprint(item.itemId, item.rotation);
    const x = item.gridX - grid.w / 2 + footprint.width / 2;
    const z = item.gridY - grid.d / 2 + footprint.depth / 2;
    if (support) {
      const [sx, supportY, sz] = roomItemWorldPosition(room, support, grid);
      return [sx, supportY + ROOM_ITEM_DEFS[support.itemId].height, sz];
    }
    return [x, ROOM_SURFACE_ITEM_Y, z];
  }
  const footprint = roomItemFootprint(item.itemId, item.rotation);
  const x = item.gridX - grid.w / 2 + footprint.width / 2;
  const z = item.gridY - grid.d / 2 + footprint.depth / 2;
  if (item.mount === 'ceiling') return [x, ROOM_CEILING_ITEM_Y, z];
  return [x, ROOM_FLOOR_ITEM_Y, z];
}

/** Padded axis-aligned box around the visible model of a placed item. */
export function roomItemWorldBounds(
  room: HomeRoomSave,
  item: RoomPlacedItem,
  grid: RoomGridSize = HOME_ROOM_GRID
): { min: Vec3; max: Vec3 } {
  const [x, y, z] = roomItemWorldPosition(room, item, grid);
  const def = ROOM_ITEM_DEFS[item.itemId];
  const pad = ROOM_ITEM_HIT_PADDING;

  if (item.mount === 'wall') {
    const halfH = def.height / 2 + pad;
    return {
      min: vec3(x - 0.5 - pad, y - halfH, z - 0.3),
      max: vec3(x + 0.5 + pad, y + halfH, z + 0.3),
    };
  }

  const footprint =
    item.mount === 'surface'
      ? { width: 1, depth: 1 }
      : roomItemFootprint(item.itemId, item.rotation);
  const halfW = footprint.width / 2 + pad;
  const halfD = footprint.depth / 2 + pad;

  if (item.mount === 'ceiling') {
    return {
      min: vec3(x - halfW, y - def.height, z - halfD),
      max: vec3(x + halfW, y + def.height / 2, z + halfD),
    };
  }

  let maxY = y + def.height + pad;
  // A vase on the countertop owns the top of this cell. Extra pad on the
  // cabinet would swallow taps meant for the surface item.
  if (
    item.mount === 'floor' &&
    def.acceptsSurfaceItem &&
    surfaceItemOnSupport(room, item.id)
  ) {
    maxY = y + def.height;
  }

  return {
    min: vec3(x - halfW, Math.max(0, y - pad), z - halfD),
    max: vec3(x + halfW, maxY, z + halfD),
  };
}

/** Slab test; returns the entry distance along the ray, or null when missed. */
function rayHitsBox(origin: Vec3, dir: Vec3, min: Vec3, max: Vec3): number | null {
  let near = -Infinity;
  let far = Infinity;
  const axes: ('x' | 'y' | 'z')[] = ['x', 'y', 'z'];
  for (const axis of axes) {
    const d = dir[axis];
    const o = origin[axis];
    if (Math.abs(d) < 1e-8) {
      if (o < min[axis] || o > max[axis]) return null;
      continue;
    }
    const t1 = (min[axis] - o) / d;
    const t2 = (max[axis] - o) / d;
    near = Math.max(near, Math.min(t1, t2));
    far = Math.min(far, Math.max(t1, t2));
  }
  if (far < Math.max(near, 0)) return null;
  return near >= 0 ? near : far;
}

type RoomRayHit = { item: RoomPlacedItem; distance: number };

/**
 * Closest hit, except a countertop loses to the item sitting on it when both
 * are under the finger. Orbit rays graze the cabinet AABB first, so nearest-
 * only picking stole taps from the vase and then hid it while the cabinet moved.
 */
export function choosePickedRoomItem(hits: RoomRayHit[]): RoomPlacedItem | null {
  if (hits.length === 0) return null;
  const occupiedSupportIds = new Set(
    hits
      .filter((hit) => hit.item.mount === 'surface' && hit.item.supportId)
      .map((hit) => hit.item.supportId as string)
  );
  const pool =
    occupiedSupportIds.size > 0
      ? hits.filter((hit) => !occupiedSupportIds.has(hit.item.id))
      : hits;
  const use = pool.length > 0 ? pool : hits;
  return use.reduce((best, hit) => (hit.distance < best.distance ? hit : best)).item;
}

/**
 * Pick the placed item whose 3D body is under the touch. Replaces floor-cell
 * lookup, which only matched the sliver of a model that overlapped its own
 * tile and forced players to tap the very bottom of tall props.
 */
export function roomItemAtScreenPointOrbit(
  room: HomeRoomSave,
  px: number,
  py: number,
  camera: RoomCameraState,
  options: RoomViewport & { ignoreId?: string } = {}
): RoomPlacedItem | null {
  const { width, height } = viewportSize(options);
  const grid = viewportGrid(options);
  const { origin, dir } = unprojectRoomOrbitRay(px, py, camera, width, height);
  const hits: RoomRayHit[] = [];
  for (const item of room.placed) {
    if (item.id === options.ignoreId) continue;
    const { min, max } = roomItemWorldBounds(room, item, grid);
    const distance = rayHitsBox(origin, dir, min, max);
    if (distance == null) continue;
    hits.push({ item, distance });
  }
  return choosePickedRoomItem(hits);
}

/**
 * `ignoreId` lets an item being moved preview against the room it will leave:
 * its own cells, wall slot or countertop must not block its new position.
 */
export type RoomPlacementOptions = { ignoreId?: string; grid?: RoomGridSize };

export function previewRoomPlacement(
  room: HomeRoomSave,
  itemId: RoomPlaceableItemId,
  gridX: number,
  gridY: number,
  rotation: RoomItemRotation,
  options: RoomPlacementOptions = {}
): RoomGhostPreview {
  const def = ROOM_ITEM_DEFS[itemId];
  const ignoreId = options.ignoreId;
  const grid = options.grid ?? HOME_ROOM_GRID;

  if (def.mounts.includes('surface')) {
    const floorItem = itemAtFloorCell(room, gridX, gridY, ignoreId);
    if (floorItem && ROOM_ITEM_DEFS[floorItem.itemId].acceptsSurfaceItem) {
      return {
        itemId,
        mount: 'surface',
        gridX: floorItem.gridX,
        gridY: floorItem.gridY,
        rotation,
        valid: surfaceItemOnSupport(room, floorItem.id, ignoreId) == null,
        supportId: floorItem.id,
        cells: [{ gridX: floorItem.gridX, gridY: floorItem.gridY }],
      };
    }
  }

  if (def.mounts.includes('wall') && !def.mounts.includes('floor')) {
    const inBounds = gridX >= 0 && gridX < grid.w;
    return {
      itemId,
      mount: 'wall',
      gridX,
      gridY: 0,
      rotation,
      valid: inBounds && itemAtWallSlot(room, gridX, ignoreId) == null,
      cells: [{ gridX, gridY: 0 }],
    };
  }

  if (def.mounts.includes('ceiling') && !def.mounts.includes('floor')) {
    const inBounds =
      gridX >= 0 && gridX < grid.w && gridY >= 0 && gridY < grid.d;
    return {
      itemId,
      mount: 'ceiling',
      gridX,
      gridY,
      rotation,
      valid: inBounds && itemAtCeilingCell(room, gridX, gridY, ignoreId) == null,
      cells: [{ gridX, gridY }],
    };
  }

  const cells = roomItemFloorCells({ itemId, gridX, gridY, rotation });
  return {
    itemId,
    mount: 'floor',
    gridX,
    gridY,
    rotation,
    valid:
      def.mounts.includes('floor') &&
      floorCellsFit(
        room,
        { id: ignoreId ?? '__ghost__', itemId, gridX, gridY, rotation },
        grid
      ),
    cells,
  };
}

export function itemAtFloorCell(
  room: HomeRoomSave,
  gridX: number,
  gridY: number,
  ignoreId?: string
): RoomPlacedItem | null {
  return (
    room.placed.find(
      (p) =>
        p.mount === 'floor' &&
        p.id !== ignoreId &&
        roomItemFloorCells(p).some((cell) => cell.gridX === gridX && cell.gridY === gridY)
    ) ?? null
  );
}

export function itemAtWallSlot(
  room: HomeRoomSave,
  slotX: number,
  ignoreId?: string
): RoomPlacedItem | null {
  return (
    room.placed.find(
      (p) => p.mount === 'wall' && p.gridX === slotX && p.id !== ignoreId
    ) ?? null
  );
}

export function itemAtCeilingCell(
  room: HomeRoomSave,
  gridX: number,
  gridY: number,
  ignoreId?: string
): RoomPlacedItem | null {
  return room.placed.find(
    (item) =>
      item.mount === 'ceiling' &&
      item.gridX === gridX &&
      item.gridY === gridY &&
      item.id !== ignoreId
  ) ?? null;
}

export function surfaceItemOnSupport(
  room: HomeRoomSave,
  supportId: string,
  ignoreId?: string
): RoomPlacedItem | null {
  return room.placed.find(
    (item) =>
      item.mount === 'surface' && item.supportId === supportId && item.id !== ignoreId
  ) ?? null;
}

/** Hit-test the visible code-native floor model, not only its diamond cell. */
export function floorItemAtScreenPoint(
  room: HomeRoomSave,
  px: number,
  py: number
): RoomPlacedItem | null {
  const floorItems = room.placed
    .filter((item) => item.mount === 'floor' || item.mount === 'surface')
    .sort((a, b) => {
      const surfaceOrder = Number(b.mount === 'surface') - Number(a.mount === 'surface');
      return surfaceOrder || b.gridX + b.gridY - (a.gridX + a.gridY);
    });

  for (const item of floorItems) {
    const center = gridToScreen(item.gridX, item.gridY);
    if (
      Math.abs(px - center.x) <= ROOM_ITEM_MODEL_W / 2 &&
      py >= center.y - ROOM_ITEM_MODEL_H &&
      py <= center.y + ROOM_TILE_H / 2
    ) {
      return item;
    }
  }
  return null;
}

/** @deprecated use itemAtFloorCell */
export function itemAtCell(room: HomeRoomSave, gridX: number, gridY: number): RoomPlacedItem | null {
  return itemAtFloorCell(room, gridX, gridY);
}

export function newPlacedItemId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function placeRoomItem(
  room: HomeRoomSave,
  itemId: RoomPlaceableItemId,
  mount: RoomItemMount,
  gridX: number,
  gridY: number,
  options: { supportId?: string; rotation?: RoomItemRotation; grid?: RoomGridSize } = {}
): HomeRoomSave | null {
  const def = ROOM_ITEM_DEFS[itemId];
  if (!def.mounts.includes(mount)) return null;
  const rotation = options.rotation ?? 0;
  const id = newPlacedItemId();
  const grid = options.grid ?? HOME_ROOM_GRID;

  if (mount === 'floor') {
    if (!floorCellsFit(room, { id, itemId, gridX, gridY, rotation }, grid)) return null;
  } else if (mount === 'wall') {
    if (gridX < 0 || gridX >= grid.w) return null;
    if (itemAtWallSlot(room, gridX)) return null;
  } else if (mount === 'ceiling') {
    if (gridX < 0 || gridX >= grid.w || gridY < 0 || gridY >= grid.d) return null;
    if (itemAtCeilingCell(room, gridX, gridY)) return null;
  } else {
    const support = room.placed.find((item) => item.id === options.supportId);
    if (!support || !def.mounts.includes('surface')) return null;
    if (!ROOM_ITEM_DEFS[support.itemId].acceptsSurfaceItem) return null;
    if (surfaceItemOnSupport(room, support.id)) return null;
    gridX = support.gridX;
    gridY = support.gridY;
  }

  return {
    ...room,
    placed: [
      ...room.placed,
      {
        id,
        itemId,
        mount,
        gridX,
        gridY: mount === 'wall' ? 0 : gridY,
        rotation,
        supportId: mount === 'surface' ? options.supportId : undefined,
      },
    ],
  };
}

/**
 * Relocate an already placed item **in place**: the stable id survives, so
 * garden plants, compost jobs and perfume jobs keep pointing at it. Anything
 * standing on the moved countertop travels with it.
 *
 * Returns `null` when the target is invalid; the caller keeps the old save,
 * which is why a move never has to delete the item first.
 */
export function moveRoomItem(
  room: HomeRoomSave,
  placedId: string,
  mount: RoomItemMount,
  gridX: number,
  gridY: number,
  options: { rotation?: RoomItemRotation; supportId?: string; grid?: RoomGridSize } = {}
): HomeRoomSave | null {
  const existing = room.placed.find((item) => item.id === placedId);
  if (!existing) return null;
  const def = ROOM_ITEM_DEFS[existing.itemId];
  if (!def.mounts.includes(mount)) return null;
  const rotation = options.rotation ?? existing.rotation;
  const grid = options.grid ?? HOME_ROOM_GRID;

  let nextX = gridX;
  let nextY = gridY;
  let supportId: string | undefined;

  if (mount === 'floor') {
    if (!floorCellsFit(room, { id: placedId, itemId: existing.itemId, gridX, gridY, rotation }, grid)) {
      return null;
    }
  } else if (mount === 'wall') {
    if (gridX < 0 || gridX >= grid.w) return null;
    if (itemAtWallSlot(room, gridX, placedId)) return null;
    nextY = 0;
  } else if (mount === 'ceiling') {
    if (gridX < 0 || gridX >= grid.w || gridY < 0 || gridY >= grid.d) return null;
    if (itemAtCeilingCell(room, gridX, gridY, placedId)) return null;
  } else {
    const support = room.placed.find((item) => item.id === options.supportId);
    if (!support || support.id === placedId) return null;
    if (!ROOM_ITEM_DEFS[support.itemId].acceptsSurfaceItem) return null;
    if (surfaceItemOnSupport(room, support.id, placedId)) return null;
    supportId = support.id;
    nextX = support.gridX;
    nextY = support.gridY;
  }

  const dx = nextX - existing.gridX;
  const dy = nextY - existing.gridY;

  return {
    ...room,
    placed: room.placed.map((item) => {
      if (item.id === placedId) {
        return { ...item, mount, gridX: nextX, gridY: nextY, rotation, supportId };
      }
      // A vase riding on the moved countertop must not stay behind.
      if (item.supportId === placedId) {
        return { ...item, gridX: item.gridX + dx, gridY: item.gridY + dy };
      }
      return item;
    }),
  };
}

export function rotateRoomItem(
  room: HomeRoomSave,
  placedId: string,
  grid: RoomGridSize = HOME_ROOM_GRID
): HomeRoomSave {
  const existing = room.placed.find((item) => item.id === placedId);
  if (!existing) return room;
  const nextRotation = ((existing.rotation + 1) % 4) as RoomItemRotation;
  if (
    existing.mount === 'floor' &&
    !floorCellsFit(room, { ...existing, rotation: nextRotation }, grid)
  ) return room;
  return {
    ...room,
    placed: room.placed.map((item) =>
      item.id === placedId
        ? {
            ...item,
            rotation: nextRotation,
          }
        : item
    ),
  };
}

export function removeRoomItem(room: HomeRoomSave, placedId: string): HomeRoomSave {
  return {
    ...room,
    placed: room.placed.filter((p) => p.id !== placedId && p.supportId !== placedId),
  };
}
