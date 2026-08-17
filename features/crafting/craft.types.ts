import type { CraftedItemId, TrashId, Translation, UpcycleMaterialId } from '../../lib/shared/types';

export type CraftCostSlot = {
  type: TrashId;
  amount: number;
};

export type CraftMaterialCost = {
  type: UpcycleMaterialId;
  amount: number;
};

export type CraftRecipeCategory = 'bootstrap' | 'decor' | 'consumable' | 'material';

export type CraftRecipe = {
  id: CraftedItemId;
  category: CraftRecipeCategory;
  emoji: string;
  label: Translation;
  description: Translation;
  /** Trash from map pickups (optional). */
  cost: CraftCostSlot[];
  /** Upcycled materials from the workbench (optional). */
  materialCost?: CraftMaterialCost[];
  waterCost?: number;
  glueCost?: number;
  /** When set, craft output goes to upcycle materials instead of `crafted`. */
  producesMaterial?: UpcycleMaterialId;
  yield?: number;
  /** Real-time wait before the item lands in inventory (ms). */
  craftDurationMs?: number;
};

export type CraftCheckResult =
  | { ok: true }
  | { ok: false; reason: 'not_enough'; missing: CraftCostSlot[] }
  | {
      ok: false;
      reason: 'missing_material';
      material: UpcycleMaterialId;
      need: number;
      have: number;
    };