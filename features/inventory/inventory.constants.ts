import type { InventoryCategory, InventoryItemId } from './inventory.types';

export const ITEM_CATEGORY: Record<InventoryItemId, InventoryCategory> = {
  water: 'resources',
  watering_can: 'resources',
  plastic: 'resources',
  glass: 'resources',
  paper: 'resources',
  bio: 'resources',
  glue: 'resources',
  fertilizer: 'resources',
  papier_mache: 'crafted',

  feed: 'food',
  carrot: 'food',
  radish: 'food',
  rose: 'food',
  garden_harvest_rose: 'food',
  essential_oil_rose: 'food',
  garden_harvest_carrot: 'food',
  garden_harvest_radish: 'food',

  feather: 'quest_items',
  wool: 'quest_items',
  pollen: 'quest_items',
  scale: 'quest_items',
  petal: 'quest_items',
  seed: 'quest_items',
  e_parts: 'quest_items',

  papier_vase: 'crafted',
  papier_mask: 'crafted',
  workbench: 'crafted',
  flowerpot: 'crafted',
  compost_bin: 'crafted',
  perfume_table: 'crafted',
  paper_lantern: 'crafted',
  bed: 'crafted',
  earth_planter: 'crafted',
  yard_gate: 'crafted',
  kitchen_cabinet: 'crafted',
  crate: 'crafted',
  tape_recorder: 'crafted',
  galleys_tail: 'crafted',
  flora_drone: 'crafted',
  vetiver_perfume: 'crafted',
};

export const INVENTORY_CATEGORIES: InventoryCategory[] = [
  'resources',
  'food',
  'quest_items',
  'crafted',
];
