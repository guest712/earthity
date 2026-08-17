import type { CraftedItemId } from '../../lib/shared/types';
import type { HomeRoomSave, RoomItemMount, RoomPlacedItemId } from './homeRoom.types';

export type RoomItemRole =
  | 'decor'
  | 'workbench'
  | 'perfume'
  | 'compost'
  | 'bed'
  | 'planter'
  | 'gate'
  | 'countertop';

export type RoomItemDef = {
  id: RoomPlacedItemId;
  role: RoomItemRole;
  emoji: string;
  mounts: readonly RoomItemMount[];
  footprint: { width: number; depth: number };
  /**
   * Vertical extent in world units. Hit boxes are built from it, so a tap on
   * the visible body of a tall model resolves to that model and not to the
   * floor tile drawn behind it.
   */
  height: number;
  /** A floor fixture that accepts one small `surface` item. */
  acceptsSurfaceItem?: boolean;
  /** Max copies on the floor at once (undefined = unlimited). */
  maxPerRoom?: number;
};

export const ROOM_ITEM_DEFS: Record<RoomPlacedItemId, RoomItemDef> = {
  workbench: { id: 'workbench', role: 'workbench', emoji: '🪚', mounts: ['floor'], footprint: { width: 2, depth: 1 }, height: 0.95, maxPerRoom: 1 },
  flowerpot: { id: 'flowerpot', role: 'decor', emoji: '🪴', mounts: ['floor'], footprint: { width: 1, depth: 1 }, height: 0.62 },
  compost_bin: { id: 'compost_bin', role: 'compost', emoji: '♻️', mounts: ['floor'], footprint: { width: 1, depth: 1 }, height: 0.86, maxPerRoom: 1 },
  paper_lantern: { id: 'paper_lantern', role: 'decor', emoji: '🏮', mounts: ['ceiling'], footprint: { width: 1, depth: 1 }, height: 0.72 },
  papier_vase: { id: 'papier_vase', role: 'decor', emoji: '🏺', mounts: ['floor', 'surface'], footprint: { width: 1, depth: 1 }, height: 0.58 },
  papier_mask: { id: 'papier_mask', role: 'decor', emoji: '🎭', mounts: ['wall'], footprint: { width: 1, depth: 1 }, height: 0.68 },
  perfume_table: { id: 'perfume_table', role: 'perfume', emoji: '🧪', mounts: ['floor'], footprint: { width: 2, depth: 1 }, height: 1.05, maxPerRoom: 1 },
  bed: { id: 'bed', role: 'bed', emoji: '🛏️', mounts: ['floor'], footprint: { width: 2, depth: 1 }, height: 0.62, maxPerRoom: 1 },
  earth_planter: { id: 'earth_planter', role: 'planter', emoji: '🌱', mounts: ['floor', 'surface'], footprint: { width: 1, depth: 1 }, height: 0.76 },
  yard_gate: { id: 'yard_gate', role: 'gate', emoji: '🚪', mounts: ['floor'], footprint: { width: 1, depth: 1 }, height: 1.46, maxPerRoom: 1 },
  kitchen_cabinet: { id: 'kitchen_cabinet', role: 'countertop', emoji: '🗄️', mounts: ['floor'], footprint: { width: 1, depth: 1 }, height: 0.9, acceptsSurfaceItem: true },
  crate: { id: 'crate', role: 'decor', emoji: '📦', mounts: ['floor'], footprint: { width: 1, depth: 1 }, height: 0.9 },
  tape_recorder: { id: 'tape_recorder', role: 'decor', emoji: '📻', mounts: ['floor', 'surface'], footprint: { width: 1, depth: 1 }, height: 0.5 },
};

export const ROOM_PLACEABLE_ITEM_IDS = Object.keys(ROOM_ITEM_DEFS) as RoomPlacedItemId[];

export const ROOM_DECOR_ITEM_IDS = ROOM_PLACEABLE_ITEM_IDS.filter(
  (id) => id !== 'workbench'
);

export const ROOM_FLOOR_ITEM_IDS = ROOM_PLACEABLE_ITEM_IDS.filter(
  (id) => ROOM_ITEM_DEFS[id].mounts.includes('floor')
);

export const ROOM_WALL_ITEM_IDS = ROOM_PLACEABLE_ITEM_IDS.filter(
  (id) => ROOM_ITEM_DEFS[id].mounts.includes('wall')
);

export const ROOM_CEILING_ITEM_IDS = ROOM_PLACEABLE_ITEM_IDS.filter(
  (id) => ROOM_ITEM_DEFS[id].mounts.includes('ceiling')
);

/** Recipes that can be crafted without a placed workbench (bootstrap). */
export const CRAFT_WITHOUT_WORKBENCH: ReadonlySet<CraftedItemId> = new Set(['workbench']);
export const PERFUME_TABLE_CRAFT_ITEMS: ReadonlySet<CraftedItemId> = new Set([
  'vetiver_perfume',
]);

export function roomItemEmoji(itemId: RoomPlacedItemId): string {
  return ROOM_ITEM_DEFS[itemId].emoji;
}

export function roomItemMount(itemId: RoomPlacedItemId): RoomItemMount {
  return ROOM_ITEM_DEFS[itemId].mounts[0];
}

export function countPlacedItem(room: HomeRoomSave, itemId: RoomPlacedItemId): number {
  return room.placed.filter((p) => p.itemId === itemId).length;
}

export function hasWorkbenchInRoom(room: HomeRoomSave): boolean {
  return countPlacedItem(room, 'workbench') > 0;
}

export function requiresWorkbenchForCraft(recipeId: CraftedItemId): boolean {
  return !CRAFT_WITHOUT_WORKBENCH.has(recipeId);
}

/** Garden harvest / essential-oil recipes belong to the perfume station. */
export function canCraftItemAtWorkbench(recipeId: CraftedItemId): boolean {
  return !PERFUME_TABLE_CRAFT_ITEMS.has(recipeId);
}

export type PlaceItemResult =
  | { ok: true }
  | { ok: false; reason: 'occupied' | 'max_reached' | 'not_owned' | 'wrong_mount' };

export function canPlaceRoomItem(
  room: HomeRoomSave,
  itemId: RoomPlacedItemId,
  ownedCount: number,
  mount: RoomItemMount
): PlaceItemResult {
  const def = ROOM_ITEM_DEFS[itemId];
  if (!def.mounts.includes(mount)) return { ok: false, reason: 'wrong_mount' };
  if (ownedCount < 1) return { ok: false, reason: 'not_owned' };
  if (def.maxPerRoom != null && countPlacedItem(room, itemId) >= def.maxPerRoom) {
    return { ok: false, reason: 'max_reached' };
  }
  return { ok: true };
}

export function workbenchAtCell(
  room: HomeRoomSave,
  gridX: number,
  gridY: number
): boolean {
  return room.placed.some(
    (p) =>
      p.mount === 'floor' &&
      p.itemId === 'workbench' &&
      p.gridX === gridX &&
      p.gridY === gridY
  );
}
