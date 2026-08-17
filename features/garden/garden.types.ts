import type { Translation } from '../../lib/shared/types';
import type { RoomPlacedItem } from '../homeRoom/homeRoom.types';

/** Vegetable and flower crops the player can grow from shop seeds. */
export type GardenCropId = 'carrot' | 'radish' | 'rose';

export type GardenContainerKind = 'bed' | 'pot';

export type GardenPlantStage = 'seed' | 'sprout' | 'growing' | 'ready';

export type GardenCropDef = {
  id: GardenCropId;
  emoji: string;
  harvestEmoji: string;
  label: Translation;
  /** Real-time from planting until harvest-ready (with enough water). */
  growDurationMs: number;
  /** Minimum successful waterings to finish the crop. */
  minWaterings: number;
  /** Minimum time between waterings. */
  waterIntervalMs: number;
  /** Beds suit deep roots; pots suit shallow/fast crops equally. */
  allowedContainers: GardenContainerKind[];
  /** Harvest yield range [min, max]. */
  harvestYield: [number, number];
};

export type GardenPlant = {
  id: string;
  cropId: GardenCropId;
  containerKind: GardenContainerKind;
  /** `bed_0` … or a placed earth_planter / flowerpot id. */
  containerId: string;
  plantedAt: number;
  lastWateredAt: number;
  waterings: number;
  /** One fertilizer application per plant — shortens grow time. */
  fertilized?: boolean;
};

export type GardenJourneyStep =
  | 'idle'
  | 'seeds_found'
  | 'place_gate'
  | 'enter_yard'
  | 'place_bed'
  | 'plant'
  | 'water'
  | 'done';

export type HomeYardSave = {
  placed: RoomPlacedItem[];
};

export type HomeGardenSave = {
  plants: GardenPlant[];
  compostJobs?: CompostJobSave[];
  /** 8×8 outdoor plot. Beds live here; the house keeps the door. */
  yard?: HomeYardSave;
  /** First-seed Eva tutorial. Monotonic. */
  journey?: GardenJourneyStep;
};

export type CompostJobSave = {
  id: string;
  /** Placed compost_bin item id in the mini-room. */
  binId: string;
  startedAt: number;
  completesAt: number;
};

export type GardenSeedsSave = Partial<Record<GardenCropId, number>>;
export type GardenHarvestSave = Partial<Record<GardenCropId, number>>;
