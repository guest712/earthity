/** Max outdoor creatures around the player at once (excludes story-only spawns). */
export const CREATURE_MAP_TARGET_COUNT = 8;

/** Spawn ring — tuned for ~350 m map view: visible without crowding. */
export const CREATURE_SPAWN_MIN_RADIUS_M = 55;
export const CREATURE_SPAWN_MAX_RADIUS_M = 210;

/** Min distance between two creature markers. */
export const CREATURE_SPAWN_MIN_GAP_M = 52;

/** Drop spawns farther than this from the player. */
export const CREATURE_SPAWN_PRUNE_RADIUS_M = 340;

/** Re-roll missing spawns after the player walks this far from last spawn center. */
export const CREATURE_SPAWN_REFRESH_DISTANCE_M = 140;

/** Marker sprite size on the map (dp). */
export { CREATURE_MAP_MARKER_SIZE_DP } from '../../lib/map/mapMarker.constants';
