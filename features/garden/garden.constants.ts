import type { GardenCropDef } from './garden.types';
import { ROSE_HARVEST_YIELD } from '../perfume/perfume.constants';

export const GARDEN_BED_COUNT = 3;
export const GARDEN_BED_IDS = Array.from({ length: GARDEN_BED_COUNT }, (_, i) => `bed_${i}`);

export const GARDEN_SEED_PACK_SIZE = 5;
export const GARDEN_SEED_PACK_PRICE_DOBRI = 5;
export const MAX_GARDEN_SEEDS = 99;
export const MAX_GARDEN_HARVEST = 999;

const HOUR = 60 * 60 * 1000;
const MIN = 60 * 1000;

/** Radish — быстрый корнеплод, отлично в грядке и горшке. */
export const RADISH_GROW_MS = 12 * HOUR;
/** Carrot — глубокая грядка предпочтительнее, в горшке тоже растёт. */
export const CARROT_GROW_MS = 24 * HOUR;
/** Rose — луковицы, быстрый цветок для парфюмерии. */
export const ROSE_GROW_MS = 10 * MIN;

export const GARDEN_CROPS: Record<GardenCropDef['id'], GardenCropDef> = {
  radish: {
    id: 'radish',
    emoji: '🌱',
    harvestEmoji: '🥬',
    label: {
      ru: 'Редис',
      en: 'Radish',
      de: 'Rettich',
      uk: 'Редис',
      ar: 'فجل',
    },
    growDurationMs: RADISH_GROW_MS,
    minWaterings: 2,
    waterIntervalMs: 4 * HOUR,
    allowedContainers: ['bed', 'pot'],
    harvestYield: [2, 3],
  },
  carrot: {
    id: 'carrot',
    emoji: '🌱',
    harvestEmoji: '🥕',
    label: {
      ru: 'Морковь',
      en: 'Carrot',
      de: 'Karotte',
      uk: 'Морква',
      ar: 'جزر',
    },
    growDurationMs: CARROT_GROW_MS,
    minWaterings: 3,
    waterIntervalMs: 6 * HOUR,
    allowedContainers: ['bed', 'pot'],
    harvestYield: [1, 2],
  },
  rose: {
    id: 'rose',
    emoji: '🌱',
    harvestEmoji: '🌹',
    label: {
      ru: 'Роза',
      en: 'Rose',
      de: 'Rose',
      uk: 'Троянда',
      ar: 'وردة',
    },
    growDurationMs: ROSE_GROW_MS,
    minWaterings: 1,
    waterIntervalMs: 4 * MIN,
    allowedContainers: ['bed', 'pot'],
    harvestYield: [ROSE_HARVEST_YIELD, ROSE_HARVEST_YIELD],
  },
};

export const GARDEN_CROP_LIST = Object.values(GARDEN_CROPS);
