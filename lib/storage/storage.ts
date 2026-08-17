import AsyncStorage from '@react-native-async-storage/async-storage';
import { applyAchievementAwards } from '../../features/achievements/achievements.logic';
import { normalizeCleanupFootprints } from '../../features/cleanupSpots/cleanupFootprint';
import {
  defaultHomeRoomSave,
  LEGACY_STARTER_WORKBENCH_ID,
  normalizeHomeRoomSave,
} from '../../features/homeRoom/homeRoom.logic';
import {
  defaultHomeGardenSave,
  normalizeHomeGardenSave,
} from '../../features/garden/garden.logic';
import { normalizeGardenHarvest, normalizeGardenSeeds } from '../../features/garden/garden.save';
import {
  defaultHomePerfumeSave,
  normalizeEssentialOilsSave,
  normalizeHomePerfumeSave,
} from '../../features/perfume/perfume.logic';
import { STARTER_AVATAR_IDS } from '../../features/profile/avatar.constants';
import {
  defaultEnergySave,
  defaultHomeJourneySave,
  normalizeEnergySave,
  normalizeHomeJourneySave,
} from '../../features/energy/energy.logic';
import { defaultFirstAnomalyStorySave } from '../../features/storyQuests/firstAnomaly/firstAnomaly.logic';
import { normalizeUnlockedAvatars } from '../../features/profile/avatar.logic';
import {
  ALL_FEATURE_UNLOCKS,
  BASE_FEATURE_UNLOCKS,
  FREEDOM_FEATURE_UNLOCKS,
  TUTORIAL_V2_VERSION,
  getFeatureUnlocksForTutorialStep,
  getTutorialChapter,
  mergeFeatureUnlocks,
  migrateLegacyTutorialStep,
  normalizeFeatureUnlocks,
} from '../../features/tutorial/tutorial.progression';
import type {
  ActiveDailyQuest,
  ActiveBuffsSave,
  ConsumableBuffKind,
  CraftedItemId,
  DailyQuestKind,
  DailyQuestsSave,
  DropId,
  EarthitySave,
  SpawnedCreature,
  UpcycleMaterialId,
  WorkbenchCraftJobSave,
  WeeklyQuestsSave,
} from '../shared/types';
import type {
  StoryPartPickup,
  StoryQuestsSave,
  FirstAnomalyStage,
  FirstAnomalyStorySave,
  RaccoonSitChapter1Stage,
  RaccoonSitStorySave,
  WhiteFoxChapter1Stage,
  WhiteFoxStorySave,
  BumblebeeChapter1Stage,
  BumblebeeStorySave,
  AnimonChapter1Stage,
  AnimonStorySave,
  OiledCrowChapter1Stage,
  OiledCrowStorySave,
} from '../shared/storyQuest.types';

const VALID_DAILY_KINDS: DailyQuestKind[] = [
  'walk_meters',
  'water_flowers',
  'feed_animals',
  'collect_trash',
  'collect_feed',
  'do_crafts',
];
const VALID_DAILY_KIND_SET = new Set<string>(VALID_DAILY_KINDS);

function normalizeActiveQuestList(source: unknown): ActiveDailyQuest[] {
  if (!Array.isArray(source)) return [];
  return source
    .filter(
      (q): q is ActiveDailyQuest =>
        Boolean(
          q &&
            typeof q === 'object' &&
            VALID_DAILY_KIND_SET.has((q as ActiveDailyQuest).kind) &&
            Number.isFinite((q as ActiveDailyQuest).target) &&
            Number.isFinite((q as ActiveDailyQuest).progress)
        )
    )
    .map((q) => ({
      kind: q.kind,
      target: toNonNegativeNumber(q.target, 1),
      progress: toNonNegativeNumber(q.progress, 0, q.target),
      rewardDobri: toNonNegativeNumber(q.rewardDobri, 0),
      rewardXp: toNonNegativeNumber(q.rewardXp, 0),
      claimed: Boolean(q.claimed),
    }));
}

const VALID_DROP_IDS: DropId[] = ['feather', 'wool', 'pollen', 'scale', 'petal', 'seed'];
const VALID_DROP_SET = new Set<string>(VALID_DROP_IDS);

const VALID_CRAFTED_IDS: CraftedItemId[] = [
  'workbench',
  'flowerpot',
  'compost_bin',
  'paper_lantern',
  'papier_vase',
  'papier_mask',
  'galleys_tail',
  'flora_drone',
  'vetiver_perfume',
  'perfume_table',
  'bed',
  'earth_planter',
  'yard_gate',
  'kitchen_cabinet',
  'crate',
  'tape_recorder',
];
const VALID_CRAFTED_SET = new Set<string>(VALID_CRAFTED_IDS);

const VALID_UPCYCLE_MATERIALS: UpcycleMaterialId[] = ['papier_mache'];
const VALID_UPCYCLE_SET = new Set<string>(VALID_UPCYCLE_MATERIALS);

const STORAGE_KEY = 'earthity_save';
const STORAGE_BACKUP_KEY = 'earthity_save_backup';
const LOCAL_MODIFIED_KEY = 'earthity_save_local_modified_at';
const SAVE_VERSION = 5;

type SaveUpdater =
  | Partial<EarthitySave>
  | ((current: EarthitySave) => Partial<EarthitySave> | EarthitySave);

export async function readLocalModifiedAt(): Promise<number> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_MODIFIED_KEY);
    const n = raw != null ? Number(raw) : 0;
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export async function setLocalModifiedAt(epochMs: number): Promise<void> {
  if (!Number.isFinite(epochMs) || epochMs <= 0) return;
  try {
    await AsyncStorage.setItem(LOCAL_MODIFIED_KEY, String(Math.floor(epochMs)));
  } catch {
    /* noop */
  }
}

async function touchLocalModifiedAt(): Promise<void> {
  await setLocalModifiedAt(Date.now());
}

let writeQueue: Promise<void> = Promise.resolve();

export type AchievementAwardEvent = {
  achievementIds: string[];
  rewardDobri: number;
};

type AchievementAwardListener = (event: AchievementAwardEvent) => void;
const achievementAwardListeners = new Set<AchievementAwardListener>();
type SaveSnapshotListener = (save: EarthitySave) => void;
const saveSnapshotListeners = new Set<SaveSnapshotListener>();

export function subscribeAchievementAwards(listener: AchievementAwardListener): () => void {
  achievementAwardListeners.add(listener);
  return () => achievementAwardListeners.delete(listener);
}

export function subscribeSaveSnapshots(listener: SaveSnapshotListener): () => void {
  saveSnapshotListeners.add(listener);
  return () => saveSnapshotListeners.delete(listener);
}

function emitAchievementAwards(event: AchievementAwardEvent): void {
  if (event.achievementIds.length === 0) return;
  achievementAwardListeners.forEach((listener) => {
    try {
      listener(event);
    } catch (error) {
      if (__DEV__) console.warn('Achievement award listener failed', error);
    }
  });
}

function emitSaveSnapshot(save: EarthitySave): void {
  saveSnapshotListeners.forEach((listener) => {
    try {
      listener(save);
    } catch (error) {
      if (__DEV__) console.warn('Save snapshot listener failed', error);
    }
  });
}

function enqueueWrite<T>(task: () => Promise<T>): Promise<T> {
  const result = writeQueue.then(task, task);
  writeQueue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

function toNonNegativeNumber(value: unknown, fallback: number, max?: number): number {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  const clamped = Math.max(0, numeric);
  return typeof max === 'number' ? Math.min(max, clamped) : clamped;
}

function normalizeResourceRespawnUntil(source: unknown): Record<string, number> {
  if (!source || typeof source !== 'object') return {};
  const now = Date.now();
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(source as Record<string, unknown>)) {
    if (typeof k !== 'string' || !k) continue;
    const n = Number(v);
    if (!Number.isFinite(n) || n <= now) continue;
    out[k] = n;
  }
  return out;
}

function normalizeHomeQuestCompletedAt(source: unknown): Record<string, number> {
  if (!source || typeof source !== 'object') return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(source as Record<string, unknown>)) {
    if (typeof k !== 'string' || !k) continue;
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0) continue;
    out[k] = n;
  }
  return out;
}

const VALID_BUFF_KINDS: ConsumableBuffKind[] = ['galleys_tail', 'flora_drone', 'vetiver_perfume'];

function normalizeActiveBuffs(source: unknown, now = Date.now()): ActiveBuffsSave {
  if (!source || typeof source !== 'object') return {};
  const out: ActiveBuffsSave = {};
  for (const kind of VALID_BUFF_KINDS) {
    const n = Number((source as Record<string, unknown>)[kind]);
    if (!Number.isFinite(n) || n <= now) continue;
    out[kind] = n;
  }
  return out;
}

function normalizeSpawnedCreature(raw: unknown): SpawnedCreature | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.spawnId !== 'string' || typeof o.creatureId !== 'string') return null;
  if (typeof o.latitude !== 'number' || !Number.isFinite(o.latitude)) return null;
  if (typeof o.longitude !== 'number' || !Number.isFinite(o.longitude)) return null;
  if (typeof o.spawnedAt !== 'number' || !Number.isFinite(o.spawnedAt)) return null;
  if (typeof o.expiresAt !== 'number' || !Number.isFinite(o.expiresAt)) return null;
  return {
    spawnId: o.spawnId,
    creatureId: o.creatureId,
    latitude: o.latitude,
    longitude: o.longitude,
    spawnedAt: o.spawnedAt,
    expiresAt: o.expiresAt,
  };
}

function normalizeCreatureMapSpawnsSave(
  source: unknown,
  fallback: EarthitySave['creatureMapSpawns']
): EarthitySave['creatureMapSpawns'] {
  if (!source || typeof source !== 'object') {
    return { ...fallback };
  }
  const o = source as Record<string, unknown>;
  const activeRaw = o.activeSpawns;
  const activeSpawns = Array.isArray(activeRaw)
    ? activeRaw.map(normalizeSpawnedCreature).filter((s): s is SpawnedCreature => s !== null)
    : fallback.activeSpawns;

  let lastSpawnCenter = fallback.lastSpawnCenter;
  const lc = o.lastSpawnCenter;
  if (lc && typeof lc === 'object') {
    const lat = Number((lc as Record<string, unknown>).latitude);
    const lng = Number((lc as Record<string, unknown>).longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      lastSpawnCenter = { latitude: lat, longitude: lng };
    }
  }

  const lr = Number(o.lastSpawnRefreshAt);
  const lastSpawnRefreshAt = Number.isFinite(lr) ? Math.max(0, lr) : fallback.lastSpawnRefreshAt;

  return { activeSpawns, lastSpawnCenter, lastSpawnRefreshAt };
}

const WHITE_FOX_STAGES: WhiteFoxChapter1Stage[] = [
  'idle',
  'spawned',
  'repair_active',
  'chapter1_done',
];

const RACCOON_SIT_STAGES: RaccoonSitChapter1Stage[] = ['idle', 'spawned', 'chapter1_done'];

const BUMBLEBEE_STAGES: BumblebeeChapter1Stage[] = ['idle', 'spawned', 'met', 'chapter1_done'];

const ANIMON_STAGES: AnimonChapter1Stage[] = ['idle', 'spawned', 'met', 'chapter1_done'];

const OILED_CROW_STAGES: OiledCrowChapter1Stage[] = ['idle', 'spawned'];

function normalizeStoryPartPickup(raw: unknown): StoryPartPickup | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.partId !== 'string') return null;
  if (typeof o.latitude !== 'number' || !Number.isFinite(o.latitude)) return null;
  if (typeof o.longitude !== 'number' || !Number.isFinite(o.longitude)) return null;
  return {
    partId: o.partId,
    itemId: 'e_parts',
    latitude: o.latitude,
    longitude: o.longitude,
    collected: Boolean(o.collected),
  };
}

function normalizeWhiteFoxStorySave(source: unknown, fallback: WhiteFoxStorySave): WhiteFoxStorySave {
  if (!source || typeof source !== 'object') return { ...fallback };
  const o = source as Record<string, unknown>;
  const stageRaw = o.stage;
  const stage = WHITE_FOX_STAGES.includes(stageRaw as WhiteFoxChapter1Stage)
    ? (stageRaw as WhiteFoxChapter1Stage)
    : fallback.stage;

  const spawn =
    o.spawn != null ? normalizeSpawnedCreature(o.spawn) : null;

  const partPickupsRaw = o.partPickups;
  const partPickups = Array.isArray(partPickupsRaw)
    ? partPickupsRaw.map(normalizeStoryPartPickup).filter((p): p is StoryPartPickup => p !== null)
    : fallback.partPickups;

  const partsCollected = Math.min(
    5,
    Math.max(0, toNonNegativeNumber(o.partsCollected, partPickups.filter((p) => p.collected).length))
  );

  const discoveredAt = Number(o.discoveredAt);
  const completedAt = Number(o.completedAt);
  const lastSpawnRollAt = Number(o.lastSpawnRollAt);

  return {
    stage,
    spawn,
    partsCollected,
    partPickups,
    discoveredAt: Number.isFinite(discoveredAt) && discoveredAt > 0 ? discoveredAt : undefined,
    completedAt: Number.isFinite(completedAt) && completedAt > 0 ? completedAt : undefined,
    lastSpawnRollAt:
      Number.isFinite(lastSpawnRollAt) && lastSpawnRollAt > 0 ? lastSpawnRollAt : undefined,
  };
}

function normalizeRaccoonSitStorySave(
  source: unknown,
  fallback: RaccoonSitStorySave
): RaccoonSitStorySave {
  if (!source || typeof source !== 'object') return { ...fallback };
  const o = source as Record<string, unknown>;
  const stageRaw = o.stage;
  const stage = RACCOON_SIT_STAGES.includes(stageRaw as RaccoonSitChapter1Stage)
    ? (stageRaw as RaccoonSitChapter1Stage)
    : fallback.stage;

  const spawn = o.spawn != null ? normalizeSpawnedCreature(o.spawn) : null;
  const firstSeenAt = Number(o.firstSeenAt);
  const completedAt = Number(o.completedAt);
  const lastSpawnRollAt = Number(o.lastSpawnRollAt);

  return {
    stage,
    spawn,
    firstSeenAt: Number.isFinite(firstSeenAt) && firstSeenAt > 0 ? firstSeenAt : undefined,
    completedAt: Number.isFinite(completedAt) && completedAt > 0 ? completedAt : undefined,
    lastSpawnRollAt:
      Number.isFinite(lastSpawnRollAt) && lastSpawnRollAt > 0 ? lastSpawnRollAt : undefined,
  };
}

function normalizeBumblebeeStorySave(
  source: unknown,
  fallback: BumblebeeStorySave
): BumblebeeStorySave {
  if (!source || typeof source !== 'object') return { ...fallback };
  const o = source as Record<string, unknown>;
  const stageRaw = o.stage;
  const stage = BUMBLEBEE_STAGES.includes(stageRaw as BumblebeeChapter1Stage)
    ? (stageRaw as BumblebeeChapter1Stage)
    : fallback.stage;

  const spawn = o.spawn != null ? normalizeSpawnedCreature(o.spawn) : null;
  const tapCount = Math.max(0, toNonNegativeNumber(o.tapCount, fallback.tapCount));
  const firstMetAt = Number(o.firstMetAt);
  const lastSpawnRollAt = Number(o.lastSpawnRollAt);
  const anchorSpawnId = typeof o.anchorSpawnId === 'string' ? o.anchorSpawnId : undefined;

  return {
    stage,
    spawn,
    anchorSpawnId,
    tapCount,
    firstMetAt: Number.isFinite(firstMetAt) && firstMetAt > 0 ? firstMetAt : undefined,
    lastSpawnRollAt:
      Number.isFinite(lastSpawnRollAt) && lastSpawnRollAt > 0 ? lastSpawnRollAt : undefined,
  };
}

function normalizeAnimonStorySave(source: unknown, fallback: AnimonStorySave): AnimonStorySave {
  if (!source || typeof source !== 'object') return { ...fallback };
  const o = source as Record<string, unknown>;
  const stageRaw = o.stage;
  const stage = ANIMON_STAGES.includes(stageRaw as AnimonChapter1Stage)
    ? (stageRaw as AnimonChapter1Stage)
    : fallback.stage;

  const spawn = o.spawn != null ? normalizeSpawnedCreature(o.spawn) : null;
  const tapCount = Math.max(0, toNonNegativeNumber(o.tapCount, fallback.tapCount));
  const firstMetAt = Number(o.firstMetAt);
  const lastSpawnRollAt = Number(o.lastSpawnRollAt);

  return {
    stage,
    spawn,
    tapCount,
    firstMetAt: Number.isFinite(firstMetAt) && firstMetAt > 0 ? firstMetAt : undefined,
    lastSpawnRollAt:
      Number.isFinite(lastSpawnRollAt) && lastSpawnRollAt > 0 ? lastSpawnRollAt : undefined,
  };
}

function normalizeOiledCrowStorySave(
  source: unknown,
  fallback: OiledCrowStorySave
): OiledCrowStorySave {
  if (!source || typeof source !== 'object') return { ...fallback };
  const o = source as Record<string, unknown>;
  const stageRaw = o.stage;
  const stage = OILED_CROW_STAGES.includes(stageRaw as OiledCrowChapter1Stage)
    ? (stageRaw as OiledCrowChapter1Stage)
    : fallback.stage;

  const spawn = o.spawn != null ? normalizeSpawnedCreature(o.spawn) : null;
  const helpCount = Math.max(0, toNonNegativeNumber(o.helpCount, fallback.helpCount));
  const discoveredAt = Number(o.discoveredAt);
  const completedAt = Number(o.completedAt);
  const lastSpawnRollAt = Number(o.lastSpawnRollAt);

  return {
    stage,
    spawn,
    helpCount,
    discoveredAt: Number.isFinite(discoveredAt) && discoveredAt > 0 ? discoveredAt : undefined,
    completedAt: Number.isFinite(completedAt) && completedAt > 0 ? completedAt : undefined,
    lastSpawnRollAt:
      Number.isFinite(lastSpawnRollAt) && lastSpawnRollAt > 0 ? lastSpawnRollAt : undefined,
  };
}

const FIRST_ANOMALY_STAGES: FirstAnomalyStage[] = [
  'dormant',
  'omen',
  'manifested',
  'cleansed',
];

function normalizeFirstAnomalyStorySave(
  source: unknown,
  fallback: FirstAnomalyStorySave
): FirstAnomalyStorySave {
  if (!source || typeof source !== 'object') return { ...fallback };
  const o = source as Record<string, unknown>;
  const stage = FIRST_ANOMALY_STAGES.includes(o.stage as FirstAnomalyStage)
    ? (o.stage as FirstAnomalyStage)
    : fallback.stage;
  const rawSpawn = o.spawn && typeof o.spawn === 'object'
    ? (o.spawn as Record<string, unknown>)
    : null;
  const latitude = Number(rawSpawn?.latitude);
  const longitude = Number(rawSpawn?.longitude);
  const spawnedAt = Number(rawSpawn?.spawnedAt);
  const spawn =
    rawSpawn &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Number.isFinite(spawnedAt) &&
    spawnedAt > 0
      ? { latitude, longitude, spawnedAt }
      : null;
  const omenSeenAt = Number(o.omenSeenAt);
  const firstCleansedAt = Number(o.firstCleansedAt);

  return {
    stage: stage === 'manifested' && !spawn ? 'omen' : stage,
    pressure: Math.min(10, toNonNegativeNumber(o.pressure, fallback.pressure)),
    digitalTraces: toNonNegativeNumber(o.digitalTraces, fallback.digitalTraces),
    verifiedCleanups: toNonNegativeNumber(o.verifiedCleanups, fallback.verifiedCleanups),
    omenSeenAt: Number.isFinite(omenSeenAt) && omenSeenAt > 0 ? omenSeenAt : undefined,
    spawn,
    cleansedCount: toNonNegativeNumber(o.cleansedCount, fallback.cleansedCount),
    firstCleansedAt:
      Number.isFinite(firstCleansedAt) && firstCleansedAt > 0
        ? firstCleansedAt
        : undefined,
  };
}

function normalizeStoryQuestsSave(source: unknown, fallback: StoryQuestsSave): StoryQuestsSave {
  if (!source || typeof source !== 'object') return { ...fallback };
  const o = source as Record<string, unknown>;
  return {
    firstAnomaly: normalizeFirstAnomalyStorySave(o.firstAnomaly, fallback.firstAnomaly),
    whiteFox: normalizeWhiteFoxStorySave(o.whiteFox, fallback.whiteFox),
    raccoonSit: normalizeRaccoonSitStorySave(o.raccoonSit, fallback.raccoonSit),
    bumblebee: normalizeBumblebeeStorySave(o.bumblebee, fallback.bumblebee),
    animon: normalizeAnimonStorySave(o.animon, fallback.animon),
    oiledCrow: normalizeOiledCrowStorySave(o.oiledCrow, fallback.oiledCrow),
  };
}

function normalizeSave(input: unknown): EarthitySave {
  const source = input && typeof input === 'object' ? (input as Partial<EarthitySave>) : {};
  const merged = { ...defaultSave, ...source };

  const legacyWater = (source as any)?.waterLevel;
  const legacyFeed = (source as any)?.feedCount;
  const legacyTrash = {
    plastic: (source as any)?.plastic,
    glass: (source as any)?.glass,
    paper: (source as any)?.paper,
    bio: (source as any)?.bio,
  };
  const sourceResources = (source as any)?.resources;

  const water = toNonNegativeNumber(
    sourceResources?.water ?? legacyWater ?? defaultSave.resources.water,
    defaultSave.resources.water
  );
  const feed = toNonNegativeNumber(
    sourceResources?.feed ?? legacyFeed ?? defaultSave.resources.feed,
    defaultSave.resources.feed
  );
  const trashPlastic = toNonNegativeNumber(
    sourceResources?.trash?.plastic ?? legacyTrash.plastic ?? defaultSave.resources.trash.plastic,
    defaultSave.resources.trash.plastic
  );
  const trashGlass = toNonNegativeNumber(
    sourceResources?.trash?.glass ?? legacyTrash.glass ?? defaultSave.resources.trash.glass,
    defaultSave.resources.trash.glass
  );
  const trashPaper = toNonNegativeNumber(
    sourceResources?.trash?.paper ?? legacyTrash.paper ?? defaultSave.resources.trash.paper,
    defaultSave.resources.trash.paper
  );
  const trashBio = toNonNegativeNumber(
    sourceResources?.trash?.bio ?? legacyTrash.bio ?? defaultSave.resources.trash.bio,
    defaultSave.resources.trash.bio
  );
  const glue = toNonNegativeNumber(
    sourceResources?.glue ?? defaultSave.resources.glue,
    defaultSave.resources.glue
  );
  const fertilizer = toNonNegativeNumber(
    sourceResources?.fertilizer ?? defaultSave.resources.fertilizer,
    defaultSave.resources.fertilizer
  );

  const completed = Array.isArray(source.completed)
    ? source.completed.filter((item): item is number => Number.isFinite(item as number))
    : defaultSave.completed;

  const unlockedTitles = Array.isArray(source.unlockedTitles)
    ? source.unlockedTitles.filter(
        (item): item is EarthitySave['unlockedTitles'][number] =>
          Boolean(item && typeof item === 'object' && 'id' in item && 'emoji' in item && 'title' in item)
      )
    : defaultSave.unlockedTitles;

  const claimedAchievementRewards = Array.isArray(source.claimedAchievementRewards)
    ? [
        ...new Set(
          source.claimedAchievementRewards.filter(
            (item): item is string => typeof item === 'string'
          )
        ),
      ]
    : defaultSave.claimedAchievementRewards;

  const careDiary = Array.isArray(source.careDiary)
    ? source.careDiary.filter(
        (entry): entry is EarthitySave['careDiary'][number] =>
          Boolean(
            entry &&
              typeof entry === 'object' &&
              typeof entry.creatureId === 'string' &&
              Number.isFinite(entry.firstSeenAt) &&
              Number.isFinite(entry.lastSeenAt) &&
              Number.isFinite(entry.interactions)
          )
      )
    : defaultSave.careDiary;

  const drops: EarthitySave['drops'] =
    source.drops && typeof source.drops === 'object'
      ? Object.fromEntries(
          Object.entries(source.drops)
            .filter(([k]) => VALID_DROP_SET.has(k))
            .map(([k, v]) => [k, toNonNegativeNumber(v, 0)])
        )
      : {};

  const crafted: EarthitySave['crafted'] =
    source.crafted && typeof source.crafted === 'object'
      ? Object.fromEntries(
          Object.entries(source.crafted)
            .filter(([k]) => VALID_CRAFTED_SET.has(k))
            .map(([k, v]) => [k, toNonNegativeNumber(v, 0)])
        )
      : {};

  const sourceHomeRoom =
    source.homeRoom && typeof source.homeRoom === 'object'
      ? source.homeRoom
      : null;
  const hadLegacyStarterWorkbench =
    sourceHomeRoom != null &&
    Array.isArray(sourceHomeRoom.placed) &&
    sourceHomeRoom.placed.some(
      (item) =>
        item?.id === LEGACY_STARTER_WORKBENCH_ID &&
        item?.itemId === 'workbench'
    );
  if (hadLegacyStarterWorkbench) {
    crafted.workbench = Math.max(1, crafted.workbench ?? 0);
  }

  const upcycleMaterials: EarthitySave['upcycleMaterials'] =
    source.upcycleMaterials && typeof source.upcycleMaterials === 'object'
      ? Object.fromEntries(
          Object.entries(source.upcycleMaterials)
            .filter(([k]) => VALID_UPCYCLE_SET.has(k))
            .map(([k, v]) => [k, toNonNegativeNumber(v, 0)])
        )
      : {};

  const workbenchCraftJobs: WorkbenchCraftJobSave[] = Array.isArray(source.workbenchCraftJobs)
    ? source.workbenchCraftJobs
        .filter(
          (row): row is WorkbenchCraftJobSave =>
            Boolean(
              row &&
                typeof row === 'object' &&
                typeof (row as WorkbenchCraftJobSave).id === 'string' &&
                VALID_CRAFTED_SET.has((row as WorkbenchCraftJobSave).recipeId) &&
                Number.isFinite((row as WorkbenchCraftJobSave).completesAt)
            )
        )
        .map((row) => ({
          id: row.id,
          recipeId: row.recipeId as CraftedItemId,
          completesAt: Number(row.completesAt),
        }))
    : [];

  const rawDaily = (source as Partial<EarthitySave>).dailyQuests;
  let dailyQuests: DailyQuestsSave | null = null;
  if (
    rawDaily &&
    typeof rawDaily === 'object' &&
    typeof (rawDaily as DailyQuestsSave).date === 'string' &&
    Array.isArray((rawDaily as DailyQuestsSave).quests)
  ) {
    const quests = normalizeActiveQuestList((rawDaily as DailyQuestsSave).quests);
    dailyQuests = { date: (rawDaily as DailyQuestsSave).date, quests };
  }

  const rawWeekly = (source as Partial<EarthitySave>).weeklyQuests;
  let weeklyQuests: WeeklyQuestsSave | null = null;
  if (
    rawWeekly &&
    typeof rawWeekly === 'object' &&
    typeof (rawWeekly as WeeklyQuestsSave).weekKey === 'string' &&
    Array.isArray((rawWeekly as WeeklyQuestsSave).quests)
  ) {
    const quests = normalizeActiveQuestList((rawWeekly as WeeklyQuestsSave).quests);
    weeklyQuests = { weekKey: (rawWeekly as WeeklyQuestsSave).weekKey, quests };
  }

  const totalDobri = Math.max(
    toNonNegativeNumber(source.totalDobri, defaultSave.totalDobri),
    toNonNegativeNumber(source.dobri, defaultSave.dobri)
  );

  const resourceRespawnUntil = normalizeResourceRespawnUntil(source.resourceRespawnUntil);
  const homeQuestCompletedAt = normalizeHomeQuestCompletedAt(source.homeQuestCompletedAt);
  const activeBuffs = normalizeActiveBuffs(source.activeBuffs);
  const creatureMapSpawns = normalizeCreatureMapSpawnsSave(source.creatureMapSpawns, defaultSave.creatureMapSpawns);

  const avatar =
    typeof merged.avatar === 'string'
      ? merged.avatar === 'loone'
        ? 'luna'
        : merged.avatar
      : defaultSave.avatar;
  const unlockedAvatars = normalizeUnlockedAvatars(source.unlockedAvatars, avatar);

  let homeRoom = normalizeHomeRoomSave(source.homeRoom);
  const homeGarden = normalizeHomeGardenSave(source.homeGarden);
  const gardenSeeds = normalizeGardenSeeds(source.gardenSeeds);
  const gardenHarvest = normalizeGardenHarvest(source.gardenHarvest);
  const essentialOils = normalizeEssentialOilsSave(source.essentialOils);
  const homePerfume = normalizeHomePerfumeSave(source.homePerfume);

  const legacyTutorialCompleted =
    typeof source.tutorialCompleted === 'boolean'
      ? source.tutorialCompleted
      : Boolean(merged.onboarded) && toNonNegativeNumber(source.deeds, 0) > 0;

  const rawTutorialVersion = Number(source.tutorialVersion);
  const isLegacyTutorialSave =
    !Number.isFinite(rawTutorialVersion) || rawTutorialVersion < TUTORIAL_V2_VERSION;
  const tutorialVersion = TUTORIAL_V2_VERSION;
  const tutorialStep = legacyTutorialCompleted
    ? null
    : migrateLegacyTutorialStep(source.tutorialStep);
  const completedTutorialSteps = Array.isArray(source.completedTutorialSteps)
    ? [
        ...new Set(
          source.completedTutorialSteps
            .filter((step) => typeof step === 'string')
            .map(migrateLegacyTutorialStep)
        ),
      ]
    : [];
  const claimedTutorialRewards = Array.isArray(source.claimedTutorialRewards)
    ? [
        ...new Set(
          source.claimedTutorialRewards.filter(
            (reward): reward is string => typeof reward === 'string'
          )
        ),
      ]
    : [];
  const claimedCleanupRewards = Array.isArray(source.claimedCleanupRewards)
    ? [
        ...new Set(
          source.claimedCleanupRewards.filter(
            (reward): reward is string => typeof reward === 'string'
          )
        ),
      ]
    : [];
  const tutorialChapter = legacyTutorialCompleted
    ? 'freedom'
    : getTutorialChapter(tutorialStep);
  const firstRealActionState =
    source.firstRealActionState === 'completed' || source.firstRealActionState === 'offered'
      ? source.firstRealActionState
      : 'not_started';

  const rawSaveVersion = Number(source.saveVersion);
  const predatesEnergyJourney =
    !Number.isFinite(rawSaveVersion) || rawSaveVersion < SAVE_VERSION;
  const establishedPlayer = predatesEnergyJourney && legacyTutorialCompleted;
  if (establishedPlayer && !source.homeRoom) {
    homeRoom = { ...homeRoom, shell: 'legacy' };
  }
  const energy = normalizeEnergySave(source.energy, { established: establishedPlayer });
  const homeJourney = normalizeHomeJourneySave(source.homeJourney, {
    established: establishedPlayer,
  });

  let unlockedFeatures = normalizeFeatureUnlocks(source.unlockedFeatures);
  unlockedFeatures = mergeFeatureUnlocks(unlockedFeatures, BASE_FEATURE_UNLOCKS);
  unlockedFeatures = mergeFeatureUnlocks(
    unlockedFeatures,
    getFeatureUnlocksForTutorialStep(tutorialStep, legacyTutorialCompleted)
  );

  // Completed v1 saves retain every pre-gating screen. Tutorial V2 saves keep
  // their explicit monotonic capability list and unlock through gameplay.
  if (legacyTutorialCompleted && isLegacyTutorialSave) {
    unlockedFeatures = [...ALL_FEATURE_UNLOCKS];
  } else if (legacyTutorialCompleted) {
    unlockedFeatures = mergeFeatureUnlocks(unlockedFeatures, FREEDOM_FEATURE_UNLOCKS);
  }
  // Existing players keep the home they already had before this staged unlock
  // was introduced. New saves reach it through three ordinary digital traces.
  if (establishedPlayer) {
    unlockedFeatures = mergeFeatureUnlocks(unlockedFeatures, ['home', 'energy']);
  }
  if (homeJourney.digitalTracesCollected >= 3) {
    unlockedFeatures = mergeFeatureUnlocks(unlockedFeatures, ['home']);
  }

  const hasInventoryContent =
    feed > 0 ||
    trashPlastic + trashGlass + trashPaper + trashBio > 0 ||
    Object.values(drops).some((amount) => (amount ?? 0) > 0) ||
    Object.values(crafted).some((amount) => (amount ?? 0) > 0) ||
    Object.values(upcycleMaterials).some((amount) => (amount ?? 0) > 0);
  if (hasInventoryContent) {
    unlockedFeatures = mergeFeatureUnlocks(unlockedFeatures, ['resources', 'inventory']);
  }
  if (careDiary.length > 0) {
    unlockedFeatures = mergeFeatureUnlocks(unlockedFeatures, ['creatures', 'diary']);
  }
  if (claimedAchievementRewards.length > 0) {
    unlockedFeatures = mergeFeatureUnlocks(unlockedFeatures, ['profile', 'achievements']);
  }

  const hasWorkbenchInInventory = (crafted.workbench ?? 0) > 0;
  const hasPlacedWorkbench = homeRoom.placed.some((item) => item.itemId === 'workbench');
  if (hasWorkbenchInInventory) {
    unlockedFeatures = mergeFeatureUnlocks(unlockedFeatures, ['home']);
  }
  if (hasPlacedWorkbench) {
    unlockedFeatures = mergeFeatureUnlocks(unlockedFeatures, ['home', 'workbench', 'shop']);
  }
  const hasComposter =
    trashBio > 0 ||
    (crafted.compost_bin ?? 0) > 0 ||
    homeRoom.placed.some((item) => item.itemId === 'compost_bin');
  if (hasComposter) {
    unlockedFeatures = mergeFeatureUnlocks(unlockedFeatures, ['composter']);
  }
  const hasGardenProgress =
    fertilizer > 0 ||
    homeGarden.plants.length > 0 ||
    Object.values(gardenSeeds).some((amount) => (amount ?? 0) > 0) ||
    Object.values(gardenHarvest).some((amount) => (amount ?? 0) > 0);
  if (hasGardenProgress) {
    unlockedFeatures = mergeFeatureUnlocks(unlockedFeatures, ['garden']);
  }
  const hasPerfumeProgress =
    (gardenHarvest.rose ?? 0) > 0 ||
    (crafted.perfume_table ?? 0) > 0 ||
    homeRoom.placed.some((item) => item.itemId === 'perfume_table') ||
    Object.values(essentialOils).some((amount) => (amount ?? 0) > 0) ||
    homePerfume.extractionJobs.length > 0;
  if (hasPerfumeProgress) {
    unlockedFeatures = mergeFeatureUnlocks(unlockedFeatures, ['perfume']);
  }
  const claimedDailyCount = dailyQuests?.quests.filter((quest) => quest.claimed).length ?? 0;
  if (claimedDailyCount >= 3) {
    unlockedFeatures = mergeFeatureUnlocks(unlockedFeatures, ['weekly']);
  }
  if (firstRealActionState === 'completed') {
    unlockedFeatures = mergeFeatureUnlocks(unlockedFeatures, ['energy', 'achievements']);
  }

  const seenContextHints = Array.isArray(source.seenContextHints)
    ? [...new Set(source.seenContextHints.filter((hint): hint is string => typeof hint === 'string'))]
    : [];

  return {
    saveVersion: SAVE_VERSION,
    dobri: toNonNegativeNumber(source.dobri, defaultSave.dobri),
    totalDobri,
    xp: toNonNegativeNumber(source.xp, defaultSave.xp),
    deeds: toNonNegativeNumber(source.deeds, defaultSave.deeds),
    completed,
    lang: merged.lang ?? defaultSave.lang,
    onboarded: Boolean(merged.onboarded),
    welcomeVideoSeen: Boolean(merged.welcomeVideoSeen),
    starterAvatarChosen: merged.onboarded
      ? true
      : Boolean(merged.starterAvatarChosen),
    outdoorDeeds: toNonNegativeNumber(source.outdoorDeeds, defaultSave.outdoorDeeds),
    homeDeeds: toNonNegativeNumber(source.homeDeeds, defaultSave.homeDeeds),
    petDeeds: toNonNegativeNumber(source.petDeeds, defaultSave.petDeeds),
    streak: toNonNegativeNumber(source.streak, defaultSave.streak),
    lastOpenDate: typeof merged.lastOpenDate === 'string' ? merged.lastOpenDate : defaultSave.lastOpenDate,
    testDeeds: toNonNegativeNumber(source.testDeeds, defaultSave.testDeeds),
    resources: {
      water,
      feed,
      glue,
      fertilizer,
      trash: {
        plastic: trashPlastic,
        glass: trashGlass,
        paper: trashPaper,
        bio: trashBio,
      },
    },
    avatar,
    name: typeof merged.name === 'string' ? merged.name : defaultSave.name,
    unlockedAvatars,
    selectedTitle: typeof merged.selectedTitle === 'string' ? merged.selectedTitle : defaultSave.selectedTitle,
    selectedTitleEmoji:
      typeof merged.selectedTitleEmoji === 'string' ? merged.selectedTitleEmoji : defaultSave.selectedTitleEmoji,
      selectedTitleName:
        typeof merged.selectedTitleName === 'string' ||
        (typeof merged.selectedTitleName === 'object' && merged.selectedTitleName !== null)
          ? merged.selectedTitleName
          : defaultSave.selectedTitleName,
      unlockedTitles,
      claimedAchievementRewards,
      careDiary,
    drops,
    crafted,
    upcycleMaterials,
    workbenchCraftJobs,
    resourceRespawnUntil,
    homeQuestCompletedAt,
    activeBuffs,
    creatureMapSpawns,
    dailyQuests,
    weeklyQuests,
    tutorialCompleted: legacyTutorialCompleted,
    tutorialStep,
    tutorialVersion,
    tutorialChapter,
    completedTutorialSteps,
    claimedTutorialRewards,
    claimedCleanupRewards,
    unlockedFeatures,
    seenContextHints,
    firstRealActionState,
    energy,
    homeJourney,
    storyQuests: normalizeStoryQuestsSave(source.storyQuests, defaultSave.storyQuests),
    cleanupFootprints: normalizeCleanupFootprints(source.cleanupFootprints),
    homeRoom,
    homeGarden,
    gardenSeeds,
    gardenHarvest,
    essentialOils,
    homePerfume,
  };
}

async function readSaveSnapshot(): Promise<EarthitySave> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  const backupRaw = await AsyncStorage.getItem(STORAGE_BACKUP_KEY);

  if (!raw && !backupRaw) return defaultSave;

  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      return normalizeSave(parsed);
    } catch (error) {
      console.warn('Primary save is corrupted, trying backup:', error);
    }
  }

  if (backupRaw) {
    try {
      const parsedBackup = JSON.parse(backupRaw);
      const restored = normalizeSave(parsedBackup);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(restored));
      return restored;
    } catch (error) {
      console.warn('Backup save is corrupted:', error);
    }
  }

  return defaultSave;
}

export const defaultSave: EarthitySave = {
  saveVersion: SAVE_VERSION,
  dobri: 0,
  totalDobri: 0,
  xp: 0,
  deeds: 0,
  completed: [],
  lang: 'en',
  onboarded: false,
  welcomeVideoSeen: false,
  starterAvatarChosen: false,
  outdoorDeeds: 0,
  homeDeeds: 0,
  petDeeds: 0,
  streak: 0,
  lastOpenDate: '',
  testDeeds: 0,
  resources: {
    water: 10,
    feed: 0,
    glue: 0,
    fertilizer: 0,
    trash: {
      plastic: 0,
      glass: 0,
      paper: 0,
      bio: 0,
    },
  },

  avatar: 'earthity',
  name: 'Earthling',

  unlockedAvatars: [...STARTER_AVATAR_IDS],

  selectedTitle: '',
  selectedTitleEmoji: '',
  selectedTitleName: '',

  unlockedTitles: [],
  claimedAchievementRewards: [],
  careDiary: [],
  drops: {},
  crafted: {},
  upcycleMaterials: {},
  resourceRespawnUntil: {},
  homeQuestCompletedAt: {},
  activeBuffs: {},
  creatureMapSpawns: {
    activeSpawns: [],
    lastSpawnCenter: null,
    lastSpawnRefreshAt: 0,
  },
  dailyQuests: null,
  weeklyQuests: null,
  tutorialCompleted: false,
  tutorialStep: 'eva_wakeup',
  tutorialVersion: TUTORIAL_V2_VERSION,
  tutorialChapter: 'awakening',
  completedTutorialSteps: [],
  claimedTutorialRewards: [],
  claimedCleanupRewards: [],
  unlockedFeatures: [...BASE_FEATURE_UNLOCKS],
  seenContextHints: [],
  firstRealActionState: 'not_started',
  energy: defaultEnergySave(),
  homeJourney: defaultHomeJourneySave(),
  storyQuests: {
    firstAnomaly: defaultFirstAnomalyStorySave(),
    whiteFox: {
      stage: 'idle',
      spawn: null,
      partsCollected: 0,
      partPickups: [],
    },
    raccoonSit: {
      stage: 'idle',
      spawn: null,
    },
    bumblebee: {
      stage: 'idle',
      spawn: null,
      tapCount: 0,
    },
    animon: {
      stage: 'idle',
      spawn: null,
      tapCount: 0,
    },
    oiledCrow: {
      stage: 'idle',
      spawn: null,
      helpCount: 0,
    },
  },
  cleanupFootprints: [],
  homeRoom: defaultHomeRoomSave(),
  homeGarden: defaultHomeGardenSave(),
  gardenSeeds: {},
  gardenHarvest: {},
  essentialOils: {},
  homePerfume: defaultHomePerfumeSave(),
  workbenchCraftJobs: [],
};

export async function loadSave(): Promise<EarthitySave> {
  try {
    return await readSaveSnapshot();
  } catch (error) {
    console.warn('Failed to load save:', error);
    return defaultSave;
  }
}

/** Wipes local progress (e.g. on sign-out) so the next account cannot inherit it. */
export async function clearLocalGameSave(): Promise<void> {
  await enqueueWrite(async () => {
    try {
      await AsyncStorage.multiRemove([STORAGE_KEY, STORAGE_BACKUP_KEY, LOCAL_MODIFIED_KEY]);
      emitSaveSnapshot(defaultSave);
    } catch (error) {
      console.warn('Failed to clear local save:', error);
    }
  });
}

export async function saveSave(save: EarthitySave): Promise<void> {
  await enqueueWrite(async () => {
    try {
      const normalized = normalizeSave(save);
      const awards = applyAchievementAwards(normalized);
      const finalSave = awards.save;
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(finalSave));
      await AsyncStorage.setItem(STORAGE_BACKUP_KEY, JSON.stringify(finalSave));
      await touchLocalModifiedAt();
      void import('../supabase/cloudSave')
        .then(({ scheduleCloudPushFromLocalSave }) => {
          scheduleCloudPushFromLocalSave(finalSave);
        })
        .catch(() => {});
      emitAchievementAwards({
        achievementIds: awards.newlyAwarded.map((achievement) => achievement.id),
        rewardDobri: awards.rewardDobri,
      });
      emitSaveSnapshot(finalSave);
    } catch (error) {
      console.warn('Failed to save data:', error);
    }
  });
}

export async function updateSave(updater: SaveUpdater): Promise<EarthitySave> {
  return enqueueWrite(async () => {
    const current = await readSaveSnapshot();
    const patch = typeof updater === 'function' ? updater(current) : updater;
    const normalized = normalizeSave({ ...current, ...patch });
    const awards = applyAchievementAwards(normalized);
    const next = awards.save;
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    await AsyncStorage.setItem(STORAGE_BACKUP_KEY, JSON.stringify(next));
    await touchLocalModifiedAt();
    void import('../supabase/cloudSave')
      .then(({ scheduleCloudPushFromLocalSave }) => {
        scheduleCloudPushFromLocalSave(next);
      })
      .catch(() => {
        /* cloud module optional at runtime */
      });
    emitAchievementAwards({
      achievementIds: awards.newlyAwarded.map((achievement) => achievement.id),
      rewardDobri: awards.rewardDobri,
    });
    emitSaveSnapshot(next);
    return next;
  });
}

/** Repairs legacy title unlocks and claims any pending achievement rewards atomically. */
export async function reconcileAchievementAwards(): Promise<EarthitySave> {
  return updateSave({});
}
