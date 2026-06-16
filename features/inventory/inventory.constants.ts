import type { InventoryCategory, InventoryItemId } from './inventory.types';

export const ITEM_CATEGORY: Record<InventoryItemId, InventoryCategory> = {
  water: 'resources',
  watering_can: 'resources',
  plastic: 'resources',
  glass: 'resources',
  paper: 'resources',
  bio: 'resources',

  feed: 'food',

  feather: 'quest_items',
  wool: 'quest_items',
  pollen: 'quest_items',
  scale: 'quest_items',
  petal: 'quest_items',
  seed: 'quest_items',
  e_parts: 'quest_items',

  flowerpot: 'crafted',
  paper_lantern: 'crafted',
  eco_seed: 'crafted',
  compost_brick: 'crafted',
  mosaic_tile: 'crafted',
  galleys_tail: 'crafted',
  flora_drone: 'crafted',
};

export const INVENTORY_CATEGORIES: InventoryCategory[] = [
  'resources',
  'food',
  'quest_items',
  'crafted',
];
