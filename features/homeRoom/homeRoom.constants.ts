import {
  ROOM_DECOR_ITEM_IDS,
  ROOM_PLACEABLE_ITEM_IDS,
  roomItemEmoji,
} from './homeRoomItems';
import type { RoomPlacedItemId, RoomSurfaceStyle } from './homeRoom.types';

/** Compact builder footprint: 30 floor cells, still readable on a phone. */
export const ROOM_GRID_W = 6;
export const ROOM_GRID_D = 5;

/** Outdoor garden plot: same builder, larger grass grid. */
export const GARDEN_YARD_GRID_W = 8;
export const GARDEN_YARD_GRID_D = 8;

export type RoomGridSize = { w: number; d: number };
export const HOME_ROOM_GRID: RoomGridSize = { w: ROOM_GRID_W, d: ROOM_GRID_D };
export const GARDEN_YARD_GRID: RoomGridSize = { w: GARDEN_YARD_GRID_W, d: GARDEN_YARD_GRID_D };

/** Isometric tile size in canvas px (2:1 dimetric). */
export const ROOM_TILE_W = 46;
export const ROOM_TILE_H = 23;
export const ROOM_WALL_H = 58;

export const ROOM_CANVAS_W = 300;
export const ROOM_CANVAS_H = 230;

export const ROOM_ORIGIN_X = 150;
export const ROOM_ORIGIN_Y = 76;

/** Orthographic camera matched to the 3D mini-room canvas. */
export const ROOM_ORBIT_LOOK = { x: -0.5, y: 0.25, z: 0 };
export const ROOM_ORBIT_BASE = { x: 7.3, y: 6.75, z: 7.8 };
export const ROOM_ORBIT_BASE_ZOOM = 32;
export const ROOM_ORBIT_ZOOM_MIN = 0.55;
export const ROOM_ORBIT_ZOOM_MAX = 2.4;
export const ROOM_ORBIT_YAW_STEP = Math.PI / 10;

const ORBIT_OFFSET_X = ROOM_ORBIT_BASE.x - ROOM_ORBIT_LOOK.x;
const ORBIT_OFFSET_Y = ROOM_ORBIT_BASE.y - ROOM_ORBIT_LOOK.y;
const ORBIT_OFFSET_Z = ROOM_ORBIT_BASE.z - ROOM_ORBIT_LOOK.z;

/** Horizontal / total distance of the default camera from the look target. */
export const ROOM_ORBIT_HORIZONTAL = Math.hypot(ORBIT_OFFSET_X, ORBIT_OFFSET_Z);
export const ROOM_ORBIT_RADIUS = Math.hypot(ROOM_ORBIT_HORIZONTAL, ORBIT_OFFSET_Y);

/** Elevation of the default camera — the neutral value for vertical orbit. */
export const ROOM_ORBIT_BASE_PITCH = Math.atan2(ORBIT_OFFSET_Y, ROOM_ORBIT_HORIZONTAL);
/** Near-eye-level and near-top-down bounds keep the room readable. */
export const ROOM_ORBIT_PITCH_MIN = 0.16;
export const ROOM_ORBIT_PITCH_MAX = 1.28;
export const ROOM_ORBIT_PITCH_STEP = Math.PI / 18;

/** Slack added to item hit boxes so fingers do not need pixel accuracy. */
export const ROOM_ITEM_HIT_PADDING = 0.12;

/** Overlay bounds shared by rendering and hit testing. */
export const ROOM_ITEM_MODEL_W = 58;
export const ROOM_ITEM_MODEL_H = 60;

export const ROOM_SURFACE_STYLES: RoomSurfaceStyle[] = ['default', 'sage', 'clay', 'mist'];

/** All items that can be placed on the floor grid. */
export const ROOM_PLACEABLE_ITEMS: RoomPlacedItemId[] = ROOM_PLACEABLE_ITEM_IDS;

/** Decor-only (excludes workbench fixture). */
export const ROOM_DECOR_ITEMS: RoomPlacedItemId[] = ROOM_DECOR_ITEM_IDS;

export const ROOM_ITEM_EMOJI: Record<RoomPlacedItemId, string> = ROOM_PLACEABLE_ITEM_IDS.reduce(
  (acc, id) => {
    acc[id] = roomItemEmoji(id);
    return acc;
  },
  {} as Record<RoomPlacedItemId, string>
);
