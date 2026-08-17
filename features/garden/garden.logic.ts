import {
  GARDEN_BED_IDS,
  GARDEN_CROPS,
} from './garden.constants';
import { FERTILIZER_GROW_DURATION_FACTOR } from './compost.constants';
import { GARDEN_YARD_GRID } from '../homeRoom/homeRoom.constants';
import {
  defaultHomeRoomSave,
  floorCellsFit,
} from '../homeRoom/homeRoom.logic';
import type { HomeRoomSave, RoomPlacedItem } from '../homeRoom/homeRoom.types';
import type {
  GardenContainerKind,
  GardenCropId,
  GardenJourneyStep,
  GardenPlant,
  GardenPlantStage,
  CompostJobSave,
  HomeGardenSave,
  HomeYardSave,
} from './garden.types';

export function defaultHomeGardenSave(): HomeGardenSave {
  return { plants: [], compostJobs: [], yard: { placed: [] }, journey: 'idle' };
}

export function asYardRoom(yard: HomeYardSave | undefined): HomeRoomSave {
  return {
    wallStyle: 'sage',
    floorStyle: 'sage',
    shell: 'open',
    placed: yard?.placed ?? [],
  };
}

export function newGardenPlantId(): string {
  return `plant-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getCropDef(cropId: GardenCropId) {
  return GARDEN_CROPS[cropId];
}

export function plantAtContainer(
  garden: HomeGardenSave,
  cropId: GardenCropId,
  containerKind: GardenContainerKind,
  containerId: string,
  now = Date.now()
): HomeGardenSave | null {
  const crop = getCropDef(cropId);
  if (!crop.allowedContainers.includes(containerKind)) return null;
  if (findPlantAtContainer(garden, containerKind, containerId)) return null;

  return {
    ...garden,
    plants: [
      ...garden.plants,
      {
        id: newGardenPlantId(),
        cropId,
        containerKind,
        containerId,
        plantedAt: now,
        lastWateredAt: 0,
        waterings: 0,
      },
    ],
  };
}

export function findPlantAtContainer(
  garden: HomeGardenSave,
  containerKind: GardenContainerKind,
  containerId: string
): GardenPlant | undefined {
  return garden.plants.find(
    (p) => p.containerKind === containerKind && p.containerId === containerId
  );
}

export function getEffectiveGrowDurationMs(plant: GardenPlant): number {
  const crop = getCropDef(plant.cropId);
  return plant.fertilized
    ? Math.round(crop.growDurationMs * FERTILIZER_GROW_DURATION_FACTOR)
    : crop.growDurationMs;
}

export function getPlantGrowthProgress(plant: GardenPlant, now = Date.now()): number {
  const duration = getEffectiveGrowDurationMs(plant);
  return Math.min(1, (now - plant.plantedAt) / duration);
}

export function getPlantStage(plant: GardenPlant, now = Date.now()): GardenPlantStage {
  const crop = getCropDef(plant.cropId);
  const progress = getPlantGrowthProgress(plant, now);
  const ready = progress >= 1 && plant.waterings >= crop.minWaterings;
  if (ready) return 'ready';
  if (progress < 0.2) return 'seed';
  if (progress < 0.55) return 'sprout';
  return 'growing';
}

export function canWaterPlant(plant: GardenPlant, now = Date.now()): boolean {
  const crop = getCropDef(plant.cropId);
  if (plant.waterings >= crop.minWaterings && getPlantGrowthProgress(plant, now) >= 1) {
    return false;
  }
  if (plant.waterings === 0) return true;
  const sinceLast =
    plant.lastWateredAt > 0 ? now - plant.lastWateredAt : now - plant.plantedAt;
  return sinceLast >= crop.waterIntervalMs;
}

export function waterPlant(
  garden: HomeGardenSave,
  plantId: string,
  now = Date.now()
): HomeGardenSave | null {
  const plant = garden.plants.find((p) => p.id === plantId);
  if (!plant || !canWaterPlant(plant, now)) return null;

  return {
    ...garden,
    plants: garden.plants.map((p) =>
      p.id === plantId
        ? {
            ...p,
            waterings: p.waterings + 1,
            lastWateredAt: now,
          }
        : p
    ),
  };
}

export function canHarvestPlant(plant: GardenPlant, now = Date.now()): boolean {
  return getPlantStage(plant, now) === 'ready';
}

export function harvestYieldForPlant(
  plant: GardenPlant,
  containerKind: GardenContainerKind
): number {
  const crop = getCropDef(plant.cropId);
  const [min, max] = crop.harvestYield;
  const span = max - min + 1;
  const roll = min + (plant.waterings % span);
  const bedBonus = containerKind === 'bed' && plant.cropId === 'carrot' ? 1 : 0;
  const potBonus = containerKind === 'pot' && plant.cropId === 'radish' ? 1 : 0;
  return roll + bedBonus + potBonus;
}

export function removePlant(garden: HomeGardenSave, plantId: string): HomeGardenSave {
  return {
    ...garden,
    plants: garden.plants.filter((p) => p.id !== plantId),
  };
}

export function formatGardenRemaining(ms: number): string {
  const totalMin = Math.ceil(ms / 60000);
  if (totalMin < 60) return `${totalMin} мин`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m > 0 ? `${h} ч ${m} мин` : `${h} ч`;
}

export function remainingGrowMs(plant: GardenPlant, now = Date.now()): number {
  const duration = getEffectiveGrowDurationMs(plant);
  const elapsed = now - plant.plantedAt;
  return Math.max(0, duration - elapsed);
}

export function canFertilizePlant(plant: GardenPlant, now = Date.now()): boolean {
  if (plant.fertilized) return false;
  return getPlantStage(plant, now) !== 'ready';
}

export function fertilizePlant(
  garden: HomeGardenSave,
  plantId: string,
  now = Date.now()
): HomeGardenSave | null {
  const plant = garden.plants.find((p) => p.id === plantId);
  if (!plant || !canFertilizePlant(plant, now)) return null;
  return {
    ...garden,
    plants: garden.plants.map((p) =>
      p.id === plantId ? { ...p, fertilized: true } : p
    ),
  };
}

export function normalizeHomeGardenSave(input: unknown): HomeGardenSave {
  const base = defaultHomeGardenSave();
  if (!input || typeof input !== 'object') return base;
  const src = input as Partial<HomeGardenSave>;
  const validCrops = new Set<GardenCropId>(['carrot', 'radish', 'rose']);

  const plants: GardenPlant[] = [];
  if (Array.isArray(src.plants)) {
    for (const row of src.plants) {
      if (!row || typeof row !== 'object') continue;
      const p = row as Partial<GardenPlant>;
      if (
        typeof p.id !== 'string' ||
        !validCrops.has(p.cropId as GardenCropId) ||
        (p.containerKind !== 'bed' && p.containerKind !== 'pot') ||
        typeof p.containerId !== 'string' ||
        typeof p.plantedAt !== 'number'
      ) {
        continue;
      }
      if (p.containerKind === 'bed' && p.containerId.length < 1) continue;
      plants.push({
        id: p.id,
        cropId: p.cropId as GardenCropId,
        containerKind: p.containerKind,
        containerId: p.containerId,
        plantedAt: p.plantedAt,
        lastWateredAt: typeof p.lastWateredAt === 'number' ? p.lastWateredAt : 0,
        waterings: typeof p.waterings === 'number' ? Math.max(0, p.waterings) : 0,
        fertilized: Boolean(p.fertilized),
      });
    }
  }

  const journey = normalizeGardenJourney(src.journey);
  const yard = migrateLegacyBeds(plants, normalizeHomeYardSave(src.yard));

  return { plants, compostJobs: normalizeCompostJobs(src.compostJobs), yard, journey };
}

const VALID_JOURNEY = new Set<GardenJourneyStep>([
  'idle',
  'seeds_found',
  'place_gate',
  'enter_yard',
  'place_bed',
  'plant',
  'water',
  'done',
]);

function normalizeGardenJourney(input: unknown): GardenJourneyStep {
  if (typeof input === 'string' && VALID_JOURNEY.has(input as GardenJourneyStep)) {
    return input as GardenJourneyStep;
  }
  return 'idle';
}

function normalizeHomeYardSave(input: unknown): HomeYardSave {
  const placed: RoomPlacedItem[] = [];
  if (!input || typeof input !== 'object') return { placed };
  const src = input as Partial<HomeYardSave>;
  if (!Array.isArray(src.placed)) return { placed };
  const shell = { ...defaultHomeRoomSave(), placed: [] as RoomPlacedItem[] };
  for (const row of src.placed) {
    if (!row || typeof row !== 'object') continue;
    const item = row as Partial<RoomPlacedItem>;
    if (
      typeof item.id !== 'string' ||
      item.itemId !== 'earth_planter' ||
      typeof item.gridX !== 'number' ||
      typeof item.gridY !== 'number'
    ) {
      continue;
    }
    const candidate: RoomPlacedItem = {
      id: item.id,
      itemId: 'earth_planter',
      mount: 'floor',
      gridX: item.gridX,
      gridY: item.gridY,
      rotation:
        item.rotation === 1 || item.rotation === 2 || item.rotation === 3 ? item.rotation : 0,
    };
    if (!floorCellsFit({ ...shell, placed }, candidate, GARDEN_YARD_GRID)) continue;
    placed.push(candidate);
  }
  return { placed };
}

function migrateLegacyBeds(plants: GardenPlant[], yard: HomeYardSave): HomeYardSave {
  const placed = [...yard.placed];
  const occupied = new Set(placed.map((item) => `${item.gridX}:${item.gridY}`));
  for (const plant of plants) {
    if (plant.containerKind !== 'bed') continue;
    if (!GARDEN_BED_IDS.includes(plant.containerId)) continue;
    if (placed.some((item) => item.id === plant.containerId)) continue;
    const index = Math.max(0, GARDEN_BED_IDS.indexOf(plant.containerId));
    let gridX = 2 + (index % 4);
    let gridY = 3 + Math.floor(index / 4);
    while (occupied.has(`${gridX}:${gridY}`)) {
      gridX = (gridX + 1) % GARDEN_YARD_GRID.w;
      if (gridX === 0) gridY = (gridY + 1) % GARDEN_YARD_GRID.d;
    }
    occupied.add(`${gridX}:${gridY}`);
    placed.push({
      id: plant.containerId,
      itemId: 'earth_planter',
      mount: 'floor',
      gridX,
      gridY,
      rotation: 0,
    });
  }
  return { placed };
}

function normalizeCompostJobs(input: unknown): CompostJobSave[] {
  if (!Array.isArray(input)) return [];
  const jobs: CompostJobSave[] = [];
  for (const row of input) {
    if (!row || typeof row !== 'object') continue;
    const job = row as Partial<CompostJobSave>;
    if (
      typeof job.id !== 'string' ||
      typeof job.binId !== 'string' ||
      typeof job.startedAt !== 'number' ||
      typeof job.completesAt !== 'number'
    ) {
      continue;
    }
    jobs.push({
      id: job.id,
      binId: job.binId,
      startedAt: job.startedAt,
      completesAt: job.completesAt,
    });
  }
  return jobs;
}

export type PlantSeedResult =
  | { ok: true; garden: HomeGardenSave }
  | { ok: false; reason: 'no_seeds' | 'occupied' | 'invalid_container' | 'wrong_container' };

export function tryPlantSeed(
  garden: HomeGardenSave,
  cropId: GardenCropId,
  containerKind: GardenContainerKind,
  containerId: string,
  seedsAvailable: number,
  now = Date.now()
): PlantSeedResult {
  if (seedsAvailable < 1) return { ok: false, reason: 'no_seeds' };
  const crop = getCropDef(cropId);
  if (!crop.allowedContainers.includes(containerKind)) {
    return { ok: false, reason: 'wrong_container' };
  }
  if (findPlantAtContainer(garden, containerKind, containerId)) {
    return { ok: false, reason: 'occupied' };
  }
  const next = plantAtContainer(garden, cropId, containerKind, containerId, now);
  if (!next) return { ok: false, reason: 'invalid_container' };
  return { ok: true, garden: next };
}
