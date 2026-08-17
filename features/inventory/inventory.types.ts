import type {
  ActiveBuffsSave,
  ConsumableBuffKind,
  CraftedItemId,
  DropId,
  GardenCropId,
  GardenHarvestSave,
  GardenSeedsSave,
  EssentialOilsSave,
  InventoryItemId,
  TrashId,
  UpcycleMaterialId,
  WorkbenchCraftJobSave,
} from '../../lib/shared/types';
import type { CraftRecipe } from '../crafting/craft.types';
import type { HomeRoomSave } from '../homeRoom/homeRoom.types';
import type { Resources } from '../resources/resource.types';

export type InventoryCategory =
  | 'resources'
  | 'food'
  | 'quest_items'
  | 'crafted';

export type InventoryDrops = Partial<Record<DropId, number>>;
export type InventoryCrafted = Partial<Record<CraftedItemId, number>>;
export type InventoryUpcycleMaterials = Partial<Record<UpcycleMaterialId, number>>;
export type InventoryGardenSeeds = GardenSeedsSave;
export type InventoryGardenHarvest = GardenHarvestSave;
export type InventoryEssentialOils = EssentialOilsSave;

export type InventoryState = {
  resources: Resources;
  drops: InventoryDrops;
  crafted: InventoryCrafted;
  upcycleMaterials: InventoryUpcycleMaterials;
  gardenSeeds: InventoryGardenSeeds;
  gardenHarvest: InventoryGardenHarvest;
  essentialOils: InventoryEssentialOils;
  workbenchCraftJobs: WorkbenchCraftJobSave[];
  activeBuffs: ActiveBuffsSave;
  isHydrated: boolean;
};

export type ActivateConsumableResult =
  | { ok: true }
  | { ok: false; reason: 'not_owned' | 'already_active' | 'not_consumable' };

export type CommitCraftResult =
  | { ok: true; timed: boolean }
  | {
      ok: false;
      reason:
        | 'no_workbench'
        | 'not_enough'
        | 'not_enough_water'
        | 'not_enough_glue'
        | 'already_in_progress'
        | 'max_reached'
        | 'save_failed';
    }
  | {
      ok: false;
      reason: 'not_enough_water' | 'not_enough_glue';
      need: number;
      have: number;
    }
  | {
      ok: false;
      reason: 'missing_material';
      material: UpcycleMaterialId;
      need: number;
      have: number;
    };

export type InventoryApi = InventoryState & {
  addDrop: (id: DropId, amount?: number) => void;
  consumeFeed: (amount?: number) => void;
  consumeWater: (amount?: number) => void;
  addFeed: (amount: number) => void;
  addWater: (amount: number) => void;
  addGlue: (amount: number) => void;
  consumeGlue: (amount?: number) => void;
  addFertilizer: (amount: number) => void;
  consumeFertilizer: (amount?: number) => boolean;
  consumeTrash: (type: TrashId, amount: number) => boolean;
  setResourcesSnapshot: (next: Resources) => void;
  addTrash: (type: TrashId, amount: number) => void;
  setTrash: (next: Resources['trash']) => void;
  refillWater: () => void;
  addCrafted: (id: CraftedItemId, amount?: number) => void;
  consumeCrafted: (id: CraftedItemId, amount?: number) => boolean;
  addUpcycleMaterial: (id: UpcycleMaterialId, amount?: number) => void;
  consumeUpcycleMaterial: (id: UpcycleMaterialId, amount?: number) => boolean;
  setUpcycleMaterials: (next: InventoryUpcycleMaterials) => void;
  enqueueWorkbenchCraft: (recipe: CraftRecipe) => boolean;
  commitCraft: (recipe: CraftRecipe, room: HomeRoomSave) => Promise<CommitCraftResult>;
  syncWorkbenchCraftJobs: () => void;
  activateConsumable: (id: CraftedItemId) => ActivateConsumableResult;
  isBuffActive: (kind: ConsumableBuffKind) => boolean;
  getBuffRemainingMs: (kind: ConsumableBuffKind) => number;
  getDropCount: (id: DropId) => number;
  getCraftedCount: (id: CraftedItemId) => number;
  getUpcycleMaterialCount: (id: UpcycleMaterialId) => number;
  consumeGardenSeed: (id: GardenCropId, amount?: number) => boolean;
  consumeGardenHarvest: (id: GardenCropId, amount?: number) => boolean;
  addGardenHarvest: (id: GardenCropId, amount?: number) => void;
  getGardenSeedCount: (id: GardenCropId) => number;
  getGardenHarvestCount: (id: GardenCropId) => number;
  setEssentialOilsSnapshot: (next: InventoryEssentialOils) => void;
  getEssentialOilCount: (id: 'rose') => number;
  reload: () => Promise<void>;
};

export type { InventoryItemId };
