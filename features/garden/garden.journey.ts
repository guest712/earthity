import { mergeFeatureUnlocks } from '../tutorial/tutorial.progression';
import type { EarthitySave } from '../../lib/shared/types';
import { normalizeHomeGardenSave } from './garden.logic';
import type { GardenJourneyStep, HomeGardenSave } from './garden.types';

export const GARDEN_JOURNEY_ORDER: readonly GardenJourneyStep[] = [
  'idle',
  'seeds_found',
  'place_gate',
  'enter_yard',
  'place_bed',
  'plant',
  'water',
  'done',
];

export function gardenJourneyStep(garden: HomeGardenSave): GardenJourneyStep {
  return garden.journey ?? 'idle';
}

/** Journey only moves forward so a stale UI cannot rewind Eva. */
export function advanceGardenJourney(
  garden: HomeGardenSave,
  to: GardenJourneyStep
): HomeGardenSave {
  const fromIdx = GARDEN_JOURNEY_ORDER.indexOf(gardenJourneyStep(garden));
  const toIdx = GARDEN_JOURNEY_ORDER.indexOf(to);
  if (toIdx < fromIdx) return garden;
  return { ...garden, journey: to };
}

export function hadAnyGardenSeeds(save: Pick<EarthitySave, 'gardenSeeds'>): boolean {
  return Object.values(save.gardenSeeds ?? {}).some((amount) => (amount ?? 0) > 0);
}

export function gardenLooksUnused(garden: HomeGardenSave): boolean {
  return (
    garden.plants.length === 0 &&
    (garden.yard?.placed.length ?? 0) === 0 &&
    (garden.compostJobs?.length ?? 0) === 0
  );
}

/**
 * First pack of any seed starts Eva's garden tutorial and grants the door
 * plus one bed so the player is not sent to craft before they can plant.
 * An unused garden with a leftover journey (DEV save reset that missed the
 * yard) still counts as first seeds.
 */
export function beginGardenJourneyOnFirstSeeds(save: EarthitySave): Partial<EarthitySave> {
  const garden = normalizeHomeGardenSave(save.homeGarden);
  if (hadAnyGardenSeeds(save)) return {};
  const step = gardenJourneyStep(garden);
  if (step !== 'idle' && !gardenLooksUnused(garden)) return {};
  return {
    homeGarden: { ...garden, journey: 'seeds_found' },
    crafted: {
      ...save.crafted,
      yard_gate: Math.max(save.crafted.yard_gate ?? 0, 1),
      earth_planter: Math.max(save.crafted.earth_planter ?? 0, 1),
    },
    unlockedFeatures: mergeFeatureUnlocks(save.unlockedFeatures, ['garden']),
  };
}
