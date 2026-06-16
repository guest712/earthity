export const BUMBLEBEE_CREATURE_ID = 'bumblebee';

/** Host flowers with high care — extend when more flora get care stages. */
export const BUMBLEBEE_HOST_FLOWER_IDS = ['flower1'] as const;

/** Min `CareDiaryEntry.interactions` for host species (care stage index 3+). */
export const BUMBLEBEE_MIN_HOST_CARE_INTERACTIONS = 6;

/** Per spawn-refresh roll while stage is `idle`. Lower than white fox / raccoon SIT. */
export const BUMBLEBEE_SPAWN_CHANCE = 0.002;

export const BUMBLEBEE_SPAWN_LIFETIME_MS = 30 * 60 * 1000;
export const BUMBLEBEE_SPAWN_ROLL_COOLDOWN_MS = 10 * 60 * 1000;

/** Offset from the host flower spawn — bee stays visually near the bloom. */
export const BUMBLEBEE_SPAWN_OFFSET_MIN_M = 8;
export const BUMBLEBEE_SPAWN_OFFSET_MAX_M = 18;

/** Tap only when the player is very close. */
export const BUMBLEBEE_TAP_DISTANCE_M = 14;
