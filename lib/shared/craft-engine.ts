import type { Trash } from '../../features/resources/resource.types';

import type {

  CraftCheckResult,

  CraftRecipe,

} from '../../features/crafting/craft.types';

import type { HomeRoomSave } from '../../features/homeRoom/homeRoom.types';

import type { UpcycleMaterialId, UpcycleMaterialsSave } from '../../lib/shared/types';

import { hasWorkbenchInRoom, requiresWorkbenchForCraft } from '../../features/homeRoom/homeRoomItems';



export type CraftAtWorkbenchResult =

  | CraftCheckResult

  | { ok: false; reason: 'no_workbench' }

  | { ok: false; reason: 'not_enough_water'; need: number; have: number }

  | { ok: false; reason: 'not_enough_glue'; need: number; have: number };



export function checkMaterialAffordable(

  recipe: CraftRecipe,

  materials: UpcycleMaterialsSave

): CraftCheckResult {

  if (!recipe.materialCost?.length) return { ok: true };

  for (const slot of recipe.materialCost) {

    const have = materials[slot.type] ?? 0;

    if (have < slot.amount) {

      return {

        ok: false,

        reason: 'missing_material',

        material: slot.type,

        need: slot.amount,

        have,

      };

    }

  }

  return { ok: true };

}



export function applyMaterialCost(

  recipe: CraftRecipe,

  materials: UpcycleMaterialsSave

): UpcycleMaterialsSave {

  if (!recipe.materialCost?.length) return materials;

  const next: UpcycleMaterialsSave = { ...materials };

  for (const slot of recipe.materialCost) {

    next[slot.type] = Math.max(0, (next[slot.type] ?? 0) - slot.amount);

  }

  return next;

}



export function checkCraftAtWorkbench(

  recipe: CraftRecipe,

  trash: Trash,

  room: HomeRoomSave,

  materials: UpcycleMaterialsSave = {},

  supplies: { water?: number; glue?: number } = {}

): CraftAtWorkbenchResult {

  if (requiresWorkbenchForCraft(recipe.id) && !hasWorkbenchInRoom(room)) {

    return { ok: false, reason: 'no_workbench' };

  }

  const trashCheck = checkCraftAffordable(recipe, trash);

  if (!trashCheck.ok) return trashCheck;

  const waterNeed = recipe.waterCost ?? 0;
  const waterHave = supplies.water ?? 0;
  if (waterNeed > 0 && waterHave < waterNeed) {
    return { ok: false, reason: 'not_enough_water', need: waterNeed, have: waterHave };
  }

  const glueNeed = recipe.glueCost ?? 0;
  const glueHave = supplies.glue ?? 0;
  if (glueNeed > 0 && glueHave < glueNeed) {
    return { ok: false, reason: 'not_enough_glue', need: glueNeed, have: glueHave };
  }

  return checkMaterialAffordable(recipe, materials);

}



export function checkCraftAffordable(

  recipe: CraftRecipe,

  trash: Trash

): CraftCheckResult {

  if (!recipe.cost.length) return { ok: true };

  const missing = recipe.cost

    .filter((c) => trash[c.type] < c.amount)

    .map((c) => ({ type: c.type, amount: c.amount - trash[c.type] }));



  if (missing.length > 0) {

    return { ok: false, reason: 'not_enough', missing };

  }

  return { ok: true };

}



export function applyCraftCost(recipe: CraftRecipe, trash: Trash): Trash {

  const next: Trash = { ...trash };

  for (const c of recipe.cost) {

    next[c.type] = Math.max(0, next[c.type] - c.amount);

  }

  return next;

}



export function materialLabelKey(material: UpcycleMaterialId): 'craftMaterialPapierMache' {

  if (material === 'papier_mache') return 'craftMaterialPapierMache';

  return 'craftMaterialPapierMache';

}
