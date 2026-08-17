import { RARE_CREATURE_SPAWN_CHANCE_BASE } from '../../creatures/rareSpawn.constants';

export const OILED_CROW_CREATURE_ID = 'crow_oiled';
export const OILED_CROW_CLEANED_CREATURE_ID = 'crow_cleaned';

/** Same base rate as other rare story/map rolls (see `rareSpawn.constants`). */
export const OILED_CROW_SPAWN_CHANCE = RARE_CREATURE_SPAWN_CHANCE_BASE;

export const OILED_CROW_WATER_REQUIRED = 6;

export const OILED_CROW_INTERACT_DISTANCE_M = 12;

export const OILED_CROW_SPAWN_LIFETIME_MS = 45 * 60 * 1000;
export const OILED_CROW_MIN_SPAWN_RADIUS_M = 120;
export const OILED_CROW_MAX_SPAWN_RADIUS_M = 240;
export const OILED_CROW_SPAWN_ROLL_COOLDOWN_MS = 8 * 60 * 1000;
