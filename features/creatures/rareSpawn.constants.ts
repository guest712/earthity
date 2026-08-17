/** Map creatures spawned only via the rare roll (not story-only). */
export const RARE_MAP_CREATURE_IDS = [
  'crow',
  'fawn',
  'soy_bush',
  'hummingbird',
  'hermit_frog',
] as const;

/** Per spawn refresh / story roll while vetiver buff is inactive (≈ white fox base). */
export const RARE_CREATURE_SPAWN_CHANCE_BASE = 0.004;

/** Vetiver perfume buff — target rare spawn rate on map & story rolls. */
export const RARE_CREATURE_SPAWN_CHANCE_VETIVER_BUFF = 0.03;
