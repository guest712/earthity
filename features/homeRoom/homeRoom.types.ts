import type { CraftedItemId } from '../../lib/shared/types';

/** Default surface + three paint variants. */
export type RoomSurfaceStyle = 'default' | 'sage' | 'clay' | 'mist';

export type RoomPlaceableItemId = Extract<
  CraftedItemId,
  | 'workbench' | 'flowerpot' | 'compost_bin' | 'paper_lantern' | 'papier_vase' | 'papier_mask' | 'perfume_table' | 'bed' | 'earth_planter' | 'yard_gate' | 'kitchen_cabinet' | 'crate' | 'tape_recorder'
>;

/** @deprecated use RoomPlaceableItemId */
export type RoomPlacedItemId = RoomPlaceableItemId;

export type RoomItemMount = 'floor' | 'wall' | 'ceiling' | 'surface';
export type RoomItemRotation = 0 | 1 | 2 | 3;
export type HomeRoomShell = 'open' | 'ruin' | 'built' | 'legacy';

export type RoomPlacedItem = {
  id: string;
  itemId: RoomPlaceableItemId;
  mount: RoomItemMount;
  gridX: number;
  gridY: number;
  /** Quarter turns around the vertical axis, clockwise on the room grid. */
  rotation: RoomItemRotation;
  /** Placed countertop id when mount is `surface`. */
  supportId?: string;
};

/** Live placement preview before the item is committed to the save. */
export type RoomGhostPreview = {
  itemId: RoomPlaceableItemId;
  mount: RoomItemMount;
  gridX: number;
  gridY: number;
  rotation: RoomItemRotation;
  valid: boolean;
  supportId?: string;
  cells: { gridX: number; gridY: number }[];
};

export type HomeRoomSave = {
  wallStyle: RoomSurfaceStyle;
  floorStyle: RoomSurfaceStyle;
  /** Open plot has no walls; ruin and built are usable home shells. */
  shell: HomeRoomShell;
  placed: RoomPlacedItem[];
};
