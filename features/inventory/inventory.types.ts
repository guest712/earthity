import type {
  ActiveBuffsSave,
  ConsumableBuffKind,
  CraftedItemId,
  DropId,
  InventoryItemId,
  TrashId,
} from '../../lib/shared/types';
import type { Resources } from '../resources/resource.types';

export type InventoryCategory =
  | 'resources'
  | 'food'
  | 'quest_items'
  | 'crafted';

export type InventoryDrops = Partial<Record<DropId, number>>;
export type InventoryCrafted = Partial<Record<CraftedItemId, number>>;

export type InventoryState = {
  resources: Resources;
  drops: InventoryDrops;
  crafted: InventoryCrafted;
  activeBuffs: ActiveBuffsSave;
  isHydrated: boolean;
};

export type ActivateConsumableResult =
  | { ok: true }
  | { ok: false; reason: 'not_owned' | 'already_active' | 'not_consumable' };

export type InventoryApi = InventoryState & {
  addDrop: (id: DropId, amount?: number) => void;
  consumeFeed: (amount?: number) => void;
  consumeWater: (amount?: number) => void;
  addFeed: (amount: number) => void;
  addWater: (amount: number) => void;
  addTrash: (type: TrashId, amount: number) => void;
  setTrash: (next: Resources['trash']) => void;
  refillWater: () => void;
  addCrafted: (id: CraftedItemId, amount?: number) => void;
  consumeCrafted: (id: CraftedItemId, amount?: number) => boolean;
  activateConsumable: (id: CraftedItemId) => ActivateConsumableResult;
  isBuffActive: (kind: ConsumableBuffKind) => boolean;
  getBuffRemainingMs: (kind: ConsumableBuffKind) => number;
  getDropCount: (id: DropId) => number;
  getCraftedCount: (id: CraftedItemId) => number;
  reload: () => Promise<void>;
};

export type { InventoryItemId };
