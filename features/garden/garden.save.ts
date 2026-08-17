import type { GardenCropId } from '../../features/garden/garden.types';
import type { EarthitySave } from '../../lib/shared/types';

const VALID_GARDEN_CROPS: GardenCropId[] = ['carrot', 'radish', 'rose'];
const VALID_GARDEN_CROP_SET = new Set<string>(VALID_GARDEN_CROPS);

function toNonNegativeNumber(value: unknown, fallback: number): number {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.max(0, numeric);
}

export function normalizeGardenSeeds(source: unknown): EarthitySave['gardenSeeds'] {
  if (!source || typeof source !== 'object') return {};
  return Object.fromEntries(
    Object.entries(source as Record<string, unknown>)
      .filter(([k]) => VALID_GARDEN_CROP_SET.has(k))
      .map(([k, v]) => [k, toNonNegativeNumber(v, 0)])
  ) as EarthitySave['gardenSeeds'];
}

export function normalizeGardenHarvest(source: unknown): EarthitySave['gardenHarvest'] {
  if (!source || typeof source !== 'object') return {};
  return Object.fromEntries(
    Object.entries(source as Record<string, unknown>)
      .filter(([k]) => VALID_GARDEN_CROP_SET.has(k))
      .map(([k, v]) => [k, toNonNegativeNumber(v, 0)])
  ) as EarthitySave['gardenHarvest'];
}
