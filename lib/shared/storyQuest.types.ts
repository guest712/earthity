import type { SpawnedCreature } from './types';

/** Chapter 1: first encounter with the damaged android white fox. */
export type WhiteFoxChapter1Stage =
  | 'idle'
  | 'spawned'
  | 'repair_active'
  | 'chapter1_done';

export type StoryPartPickup = {
  partId: string;
  /** Item id when this becomes a general inventory resource. */
  itemId: 'e_parts';
  latitude: number;
  longitude: number;
  collected: boolean;
};

export type WhiteFoxStorySave = {
  stage: WhiteFoxChapter1Stage;
  spawn: SpawnedCreature | null;
  partsCollected: number;
  partPickups: StoryPartPickup[];
  discoveredAt?: number;
  completedAt?: number;
  /** Epoch ms — throttle spawn rolls after a failed attempt. */
  lastSpawnRollAt?: number;
};

/** Chapter 1: rare bumblebee near a well-cared flower — tap to meet (mechanics TBD). */
export type BumblebeeChapter1Stage = 'idle' | 'spawned' | 'met' | 'chapter1_done';

export type BumblebeeStorySave = {
  stage: BumblebeeChapter1Stage;
  spawn: SpawnedCreature | null;
  /** Host flower spawn id when the bee appeared. */
  anchorSpawnId?: string;
  tapCount: number;
  firstMetAt?: number;
  /** Epoch ms — throttle spawn rolls after a failed attempt. */
  lastSpawnRollAt?: number;
};

export type StoryQuestsSave = {
  /** First digital pollution anomaly and the cleansing tutorial. */
  firstAnomaly: FirstAnomalyStorySave;
  whiteFox: WhiteFoxStorySave;
  /** СИТ (SITH / SEED / SID) — story arc, spawn logic only for now. */
  raccoonSit: RaccoonSitStorySave;
  bumblebee: BumblebeeStorySave;
  /** Animon — druid polymorph, ultra-rare encounter. */
  animon: AnimonStorySave;
  /** Rare oiled crow — wash with water quest. */
  oiledCrow: OiledCrowStorySave;
};

export type FirstAnomalyStage =
  | 'dormant'
  | 'omen'
  | 'manifested'
  | 'cleansed';

export type FirstAnomalySpawn = {
  latitude: number;
  longitude: number;
  spawnedAt: number;
};

export type FirstAnomalyStorySave = {
  stage: FirstAnomalyStage;
  /** Hidden story signal. Digital traces add 1; verified cleanups add 5. */
  pressure: number;
  digitalTraces: number;
  verifiedCleanups: number;
  omenSeenAt?: number;
  spawn: FirstAnomalySpawn | null;
  cleansedCount: number;
  firstCleansedAt?: number;
};

/** Chapter 1: ultra-rare Animon encounter — tap to meet (mechanics TBD). */
export type AnimonChapter1Stage = 'idle' | 'spawned' | 'met' | 'chapter1_done';

export type AnimonStorySave = {
  stage: AnimonChapter1Stage;
  spawn: SpawnedCreature | null;
  tapCount: number;
  firstMetAt?: number;
  /** Epoch ms — throttle spawn rolls after a failed attempt. */
  lastSpawnRollAt?: number;
};

/** Chapter 1: first encounter with raccoon SIT (android). Mechanics TBD. */
export type RaccoonSitChapter1Stage = 'idle' | 'spawned' | 'chapter1_done';

export type RaccoonSitStorySave = {
  stage: RaccoonSitChapter1Stage;
  spawn: SpawnedCreature | null;
  firstSeenAt?: number;
  completedAt?: number;
  /** Epoch ms — throttle spawn rolls after a failed attempt. */
  lastSpawnRollAt?: number;
};

/** Rare oiled crow — help wash off oil with water. */
export type OiledCrowChapter1Stage = 'idle' | 'spawned';

export type OiledCrowStorySave = {
  stage: OiledCrowChapter1Stage;
  spawn: SpawnedCreature | null;
  helpCount: number;
  discoveredAt?: number;
  completedAt?: number;
  lastSpawnRollAt?: number;
};
