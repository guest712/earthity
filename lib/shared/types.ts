import type { StoryQuestsSave } from './storyQuest.types';
import type { CleanupFootprint } from '../../features/cleanupSpots/cleanupFootprint';
import type { HomeRoomSave } from '../../features/homeRoom/homeRoom.types';
import type { Resources } from '../../features/resources/resource.types';
import type {
  GardenCropId,
  GardenHarvestSave,
  GardenSeedsSave,
  HomeGardenSave,
} from '../../features/garden/garden.types';
import type { EssentialOilsSave, HomePerfumeSave } from '../../features/perfume/perfume.types';

export type LanguageCode = 'ru' | 'de' | 'uk' | 'ar' | 'en';

export type Translation = Record<LanguageCode, string>;

export type QuestType = 'trash' | 'help' | 'home' | 'test';

export type DropId = 'feather' | 'wool' | 'pollen' | 'scale' | 'petal' | 'seed';

export type CreatureGroup =
  | 'mammal'
  | 'bird'
  | 'insect'
  | 'reptile'
  | 'flora_flower'
  | 'flora_seed'
  | 'anomaly';

export type ResourceRewardKind = 'dobri' | 'water' | 'feed';

export type ResourceReward = {
  kind: ResourceRewardKind;
  amount: number;
};

export type TrashId = 'plastic' | 'glass' | 'paper' | 'bio';

/** Purchasable / craftable supplies stored in player resources. */
export type ShopResourceId = 'glue';

export type { GardenCropId, GardenSeedsSave, GardenHarvestSave, HomeGardenSave };
export type { EssentialOilId, EssentialOilsSave, HomePerfumeSave } from '../../features/perfume/perfume.types';

/** Materials produced at the workbench upcycling station. */
export type UpcycleMaterialId = 'papier_mache';

export type UpcycleMaterialsSave = Partial<Record<UpcycleMaterialId, number>>;

export type ConsumableBuffKind = 'galleys_tail' | 'flora_drone' | 'vetiver_perfume';

export type ActiveBuffsSave = Partial<Record<ConsumableBuffKind, number>>;

export type CraftedItemId =
  | 'workbench'
  | 'flowerpot'
  | 'compost_bin'
  | 'paper_lantern'
  | 'papier_vase'
  | 'papier_mask'
  | 'galleys_tail'
  | 'flora_drone'
  | 'vetiver_perfume'
  | 'perfume_table'
  | 'bed'
  | 'earth_planter'
  | 'yard_gate'
  | 'kitchen_cabinet'
  | 'crate'
  | 'tape_recorder'
  | 'papier_mache';

export type WorkbenchCraftJobSave = {
  id: string;
  recipeId: CraftedItemId;
  completesAt: number;
};

export type QuestItemId = 'e_parts';

export type InventoryItemId =
  | 'water'
  | 'feed'
  | 'fertilizer'
  | ShopResourceId
  | TrashId
  | UpcycleMaterialId
  | 'watering_can'
  | DropId
  | QuestItemId
  | CraftedItemId
  | GardenCropId
  | `garden_harvest_${GardenCropId}`
  | 'essential_oil_rose';

export type QuestUnlockCondition = {
  dropId: DropId;
  amount: number;
};

export type HomeMiniGameKind = 'sort_trash';

export type Quest = {
  id: number;
  title: Translation;
  desc: Translation;
  reward: number;
  type: QuestType;
  emoji: string;
  unlockedBy?: QuestUnlockCondition;
  /** Optional ritual mini-game on the Dom tab (home quests). */
  homeMiniGame?: HomeMiniGameKind;
};

export type CreatureType = 'animal' | 'flower';

/**
 * GLB/GLTF asset reference for a poly-model. Either a Metro module id from
 * `require('../../assets/models/foo.glb')` (number) or a remote URL (string).
 * Mirror of `ModelSource` from `components/three/Model.tsx` — duplicated here
 * to avoid pulling three.js types into the shared types module.
 */
export type CreatureModelSource = number | string;

/** One visual step in a growth / mood arc; index = capped `CareDiaryEntry.interactions`. */
export type ARModelStage = {
  model: CreatureModelSource;
  arScale?: number;
  arHeadingOffsetDeg?: number;
};

export type Creature = {
  id: string;
  label: Translation;
  reward: number;
  cooldown: number;
  type: CreatureType;
  group: CreatureGroup;
  image: any;
  /** Small square source used only by 2D map markers. */
  markerImage?: any;
  /**
   * Optional 3D poly-model. When set, the creature is rendered in the AR
   * overlay (`MapARScene`) and the legacy 2D marker becomes a transparent
   * tap hitbox. When unset, the existing 2D image marker is used as before.
   * Ignored for AR when `stages` is set (stages define models instead).
   */
  model?: CreatureModelSource;
  /**
   * AR growth stages: model and scale follow `careDiary` interaction count
   * for this `creatureId` (0 → first stage, capped at last stage).
   */
  stages?: ARModelStage[];
  /** Per-creature visual scale in the AR scene (px units). Default ~20. */
  arScale?: number;
  /** Compensation for non-standard "forward" axis in the source GLB. */
  arHeadingOffsetDeg?: number;
  /** Radians added to flat map pose (after default +90° X). Tune per GLB export axis. */
  arFlatPoseAdjust?: { x?: number; y?: number; z?: number };
  /** Radians added to upright 3D-tilt pose (after map lean). Per-GLB export axis. */
  arUprightPoseAdjust?: { x?: number; y?: number; z?: number };
  /** Map overlay pose; `'auto'` = upright in 3D tilt, flat only if overlay runs in 2D. Default `'auto'`. */
  arMapPose?: 'flat' | 'upright' | 'auto';
  /** Map overlay render path for skinned GLB. Default drei `<Clone>`. */
  arUseDreiClone?: boolean;
  /** Temporary RN map material when GLB PBR fails to draw. */
  arBasicMaterialColor?: string;
  /** Max distance in meters to interact (water/feed); defaults to global resource radius. */
  interactionDistance?: number;
  requiredItem?: InventoryItemId;
  rewardResource?: ResourceReward;
  /** Story-only creatures are excluded from random map spawns. */
  storyOnly?: boolean;
  /** `story_tap` — no feed/water popup; map tap handled by story quest hooks. */
  interactionMode?: 'care' | 'story_tap';
};

export type SpawnedCreature = {
  spawnId: string;
  creatureId: string;
  latitude: number;
  longitude: number;
  spawnedAt: number;
  expiresAt: number;
};

/** Serializable home-map creature spawn state (persisted, variant B). */
export type CreatureMapSpawnsSave = {
  activeSpawns: SpawnedCreature[];
  lastSpawnCenter: { latitude: number; longitude: number } | null;
  lastSpawnRefreshAt: number;
};

export type CareDiaryEntry = {
  creatureId: string;
  firstSeenAt: number;
  lastSeenAt: number;
  interactions: number;
  firstCaredAt?: number;
  lastCaredAt?: number;
};

export type UnlockedTitle = {
  id: string;
  title: string | Record<string, string>;
  emoji: string;
};

export type EarthitySave = {
  saveVersion: number;
  dobri: number;
  totalDobri: number;
  xp: number;
  deeds: number;
  completed: number[];
  /** Home quest id (string key) -> epoch ms when last completed; used for repeat timers. */
  homeQuestCompletedAt: Record<string, number>;

  lang: LanguageCode;
  onboarded: boolean;
  welcomeVideoSeen: boolean;
  starterAvatarChosen: boolean;

  outdoorDeeds: number;
  homeDeeds: number;
  petDeeds: number;
  streak: number;
  lastOpenDate: string;
  testDeeds: number;
  resources: Resources;

  avatar: string;
  name: string;

  /** Avatar ids the player may equip (starters + shop purchases). */
  unlockedAvatars: string[];

  selectedTitle: string;
  selectedTitleEmoji: string;
  selectedTitleName: string | Record<string, string> | '';

  unlockedTitles: UnlockedTitle[];
  /** Achievement ids whose one-time currency reward has already been granted. */
  claimedAchievementRewards: string[];
  careDiary: CareDiaryEntry[];
  drops: Partial<Record<DropId, number>>;
  crafted: Partial<Record<CraftedItemId, number>>;
  /** Workbench upcycle outputs (papier-mâché, etc.). */
  upcycleMaterials: UpcycleMaterialsSave;
  /** Consumable buff kind -> epoch ms when the effect expires. */
  activeBuffs: ActiveBuffsSave;
  /** spotId -> epoch ms when the spot becomes interactable again */
  resourceRespawnUntil: Record<string, number>;
  creatureMapSpawns: CreatureMapSpawnsSave;
  dailyQuests: DailyQuestsSave | null;
  weeklyQuests: WeeklyQuestsSave | null;

  /** FTUE interactive tutorial on Home map (after onboarding slides). */
  tutorialCompleted: boolean;
  tutorialStep: TutorialStepId | null;
  /** Versioned first-time-user experience. Legacy completed saves migrate unlocked. */
  tutorialVersion: number;
  tutorialChapter: TutorialChapterId;
  completedTutorialSteps: TutorialStepId[];
  claimedTutorialRewards: string[];
  /** Cleanup spot ids whose verified salvage bundle was granted locally. */
  claimedCleanupRewards: string[];
  /** Monotonic capability list used by navigation and contextual tutorials. */
  unlockedFeatures: FeatureUnlockId[];
  seenContextHints: string[];
  firstRealActionState: FirstRealActionState;

  /** Active-play stamina. Digital traces spend it; the home restores it offline. */
  energy: EnergySave;
  /** Post-FTUE bridge from digital cleanup to the first home and workbench. */
  homeJourney: HomeJourneySave;

  /** Narrative quest progress (e.g. white fox android arc). */
  storyQuests: StoryQuestsSave;

  /** Fading green circles after successful cleanup claims (WePlog-style trace). */
  cleanupFootprints: CleanupFootprint[];

  /** Mini-room on Dom tab: wall/floor styles and placed decor. */
  homeRoom: HomeRoomSave;
  /** Raised beds & potted crops on Dom → Сад. */
  homeGarden: HomeGardenSave;
  /** Purchased seed packs (carrot, radish). */
  gardenSeeds: GardenSeedsSave;
  /** Harvested vegetables from the garden. */
  gardenHarvest: GardenHarvestSave;
  /** Essential oils from the perfume table. */
  essentialOils: EssentialOilsSave;
  /** Timed extractions at the perfume table. */
  homePerfume: HomePerfumeSave;
  /** Timed crafts in progress at the workbench. */
  workbenchCraftJobs: WorkbenchCraftJobSave[];
};

export type DailyQuestKind =
  | 'walk_meters'
  | 'water_flowers'
  | 'feed_animals'
  | 'collect_trash'
  | 'collect_feed'
  | 'do_crafts';

export type ActiveDailyQuest = {
  kind: DailyQuestKind;
  target: number;
  progress: number;
  rewardDobri: number;
  rewardXp: number;
  claimed: boolean;
};

export type DailyQuestsSave = {
  /** Local-day key; rotates every calendar day. */
  date: string;
  quests: ActiveDailyQuest[];
};

export type WeeklyQuestsSave = {
  /** Monday date (local TZ) — rotates every calendar week. */
  weekKey: string;
  quests: ActiveDailyQuest[];
};

export type TutorialStepId =
  | 'eva_wakeup'
  | 'enable_location'
  | 'locate_self'
  | 'training_marker'
  | 'training_cleanup'
  | 'reward_dobri'
  | 'meet_creature'
  | 'find_feed'
  | 'care_action'
  | 'freedom';

export type TutorialChapterId =
  | 'awakening'
  | 'first_trace'
  | 'first_creature'
  | 'freedom';

export type FirstRealActionState = 'not_started' | 'offered' | 'completed';

export type EnergySave = {
  current: number;
  max: number;
  /** Last epoch used to calculate passive offline regeneration. */
  updatedAt: number;
  /** Becomes true after the player claims their first home. */
  regenEnabled: boolean;
};

export type HomeOrigin = 'unselected' | 'abandoned' | 'custom' | 'legacy';

export type HomeJourneySave = {
  /** Ordinary map trash pickups after the main FTUE, capped for progression purposes. */
  digitalTracesCollected: number;
  homeOrigin: HomeOrigin;
  homeUnlockedAt: number | null;
  firstRestAt: number | null;
};

export type FeatureUnlockId =
  | 'map'
  | 'dobri'
  | 'xp'
  | 'resources'
  | 'creatures'
  | 'create_quest'
  | 'daily'
  | 'weekly'
  | 'profile'
  | 'diary'
  | 'achievements'
  | 'inventory'
  | 'home'
  | 'workbench'
  | 'shop'
  | 'composter'
  | 'garden'
  | 'perfume'
  | 'energy';
