import { ACHIEVEMENTS } from '../../features/achievements/achievements.data';
import {
  AWAKENING_ENERGY_MAX,
  HOME_ENERGY_MAX,
  HOME_UNLOCK_TRACE_TARGET,
} from '../../features/energy/energy.logic';
import {
  FIRST_ANOMALY_DIGITAL_PRESSURE,
  FIRST_ANOMALY_OMEN_PRESSURE,
} from '../../features/storyQuests/firstAnomaly/firstAnomaly.constants';
import {
  FREEDOM_FEATURE_UNLOCKS,
  TUTORIAL_V2_VERSION,
  getFeatureUnlocksForTutorialStep,
  mergeFeatureUnlocks,
} from '../../features/tutorial/tutorial.progression';
import { TUTORIAL_STEPS } from '../../features/tutorial/tutorial.steps';
import type { EarthitySave, FeatureUnlockId } from '../shared/types';

export type DevScenarioId =
  | 'tutorial_cleanup_reward'
  | 'energy_final_trace'
  | 'home_workbench_placement'
  | 'achievement_first_deed'
  | 'first_anomaly_omen';

export type DevScenarioGroup = 'Tutorial' | 'Energy & Home' | 'Achievements' | 'Story';

export type DevScenarioObservation = {
  tutorialCompleted: boolean;
  tutorialStep: EarthitySave['tutorialStep'];
  tutorialRewardClaimed: boolean;
  energyCurrent: number;
  energyMax: number;
  energyRegenEnabled: boolean;
  digitalTracesCollected: number;
  homeOrigin: EarthitySave['homeJourney']['homeOrigin'];
  homeUnlockedAt: number | null;
  homeFeatureUnlocked: boolean;
  workbenchPlaced: boolean;
  workbenchOwned: number;
  deeds: number;
  dobri: number;
  totalDobri: number;
  xp: number;
  firstDeedClaimed: boolean;
  trashPaper: number;
  trashPlastic: number;
  anomalyStage: EarthitySave['storyQuests']['firstAnomaly']['stage'];
  anomalyPressure: number;
  anomalyOmenSeen: boolean;
};

export type DevScenarioCheck = {
  id: string;
  label: string;
  pass: boolean;
  actual: string;
};

export type DevScenarioDefinition = {
  id: DevScenarioId;
  group: DevScenarioGroup;
  title: string;
  description: string;
  action: string;
  prepare: (current: EarthitySave, now: number) => Partial<EarthitySave>;
  readiness: (save: EarthitySave) => DevScenarioCheck[];
  outcome: (
    save: EarthitySave,
    baseline: DevScenarioObservation
  ) => DevScenarioCheck[];
};

const FIRST_TRACE_REWARD_ID = 'first_trace';
const FIRST_DEED_ACHIEVEMENT = ACHIEVEMENTS.find((item) => item.id === 'first_deed');
const FIRST_DEED_REWARD = FIRST_DEED_ACHIEVEMENT?.reward ?? 10;

function bool(value: boolean): string {
  return value ? 'yes' : 'no';
}

function check(id: string, label: string, pass: boolean, actual: unknown): DevScenarioCheck {
  return { id, label, pass, actual: String(actual) };
}

function withoutFeatures(
  current: readonly FeatureUnlockId[],
  removed: readonly FeatureUnlockId[]
): FeatureUnlockId[] {
  const removedSet = new Set<FeatureUnlockId>(removed);
  return current.filter((feature) => !removedSet.has(feature));
}

function completedTutorialPatch(current: EarthitySave): Partial<EarthitySave> {
  return {
    onboarded: true,
    welcomeVideoSeen: true,
    starterAvatarChosen: true,
    tutorialCompleted: true,
    tutorialStep: null,
    tutorialVersion: TUTORIAL_V2_VERSION,
    tutorialChapter: 'freedom',
    completedTutorialSteps: TUTORIAL_STEPS.map((step) => step.id),
    firstRealActionState: 'offered',
    unlockedFeatures: mergeFeatureUnlocks(current.unlockedFeatures, FREEDOM_FEATURE_UNLOCKS),
  };
}

export function observeDevScenarioSave(save: EarthitySave): DevScenarioObservation {
  return {
    tutorialCompleted: save.tutorialCompleted,
    tutorialStep: save.tutorialStep,
    tutorialRewardClaimed: save.claimedTutorialRewards.includes(FIRST_TRACE_REWARD_ID),
    energyCurrent: save.energy.current,
    energyMax: save.energy.max,
    energyRegenEnabled: save.energy.regenEnabled,
    digitalTracesCollected: save.homeJourney.digitalTracesCollected,
    homeOrigin: save.homeJourney.homeOrigin,
    homeUnlockedAt: save.homeJourney.homeUnlockedAt,
    homeFeatureUnlocked: save.unlockedFeatures.includes('home'),
    workbenchPlaced: save.homeRoom.placed.some((item) => item.itemId === 'workbench'),
    workbenchOwned: save.crafted.workbench ?? 0,
    deeds: save.deeds,
    dobri: save.dobri,
    totalDobri: save.totalDobri,
    xp: save.xp,
    firstDeedClaimed: save.claimedAchievementRewards.includes('first_deed'),
    trashPaper: save.resources.trash.paper,
    trashPlastic: save.resources.trash.plastic,
    anomalyStage: save.storyQuests.firstAnomaly.stage,
    anomalyPressure: save.storyQuests.firstAnomaly.pressure,
    anomalyOmenSeen: Boolean(save.storyQuests.firstAnomaly.omenSeenAt),
  };
}

export function describeDevScenarioObservationChanges(
  previous: DevScenarioObservation,
  next: DevScenarioObservation
): string[] {
  const labels: Partial<Record<keyof DevScenarioObservation, string>> = {
    tutorialCompleted: 'tutorial.completed',
    tutorialStep: 'tutorial.step',
    tutorialRewardClaimed: 'tutorial.rewardClaimed',
    energyCurrent: 'energy.current',
    energyMax: 'energy.max',
    energyRegenEnabled: 'energy.regen',
    digitalTracesCollected: 'homeJourney.digitalTraces',
    homeOrigin: 'homeJourney.origin',
    homeUnlockedAt: 'homeJourney.unlockedAt',
    homeFeatureUnlocked: 'feature.home',
    workbenchPlaced: 'home.workbenchPlaced',
    workbenchOwned: 'inventory.workbench',
    deeds: 'progress.deeds',
    dobri: 'wallet.dobri',
    totalDobri: 'wallet.totalDobri',
    xp: 'progress.xp',
    firstDeedClaimed: 'achievement.first_deed',
    trashPaper: 'trash.paper',
    trashPlastic: 'trash.plastic',
    anomalyStage: 'anomaly.stage',
    anomalyPressure: 'anomaly.pressure',
    anomalyOmenSeen: 'anomaly.omenSeen',
  };
  const changes: string[] = [];
  for (const key of Object.keys(previous) as (keyof DevScenarioObservation)[]) {
    if (previous[key] === next[key]) continue;
    changes.push(`${labels[key] ?? key}: ${String(previous[key])} → ${String(next[key])}`);
  }
  return changes;
}

const DEFINITIONS: DevScenarioDefinition[] = [
  {
    id: 'tutorial_cleanup_reward',
    group: 'Tutorial',
    title: 'Tutorial: reward exactly once',
    description: 'Stops immediately before confirming the simulated cleanup reward.',
    action: 'Confirm the tutorial cleanup in the normal tutorial sheet.',
    prepare: (current) => ({
      onboarded: true,
      welcomeVideoSeen: true,
      starterAvatarChosen: true,
      tutorialCompleted: false,
      tutorialStep: 'training_cleanup',
      tutorialVersion: TUTORIAL_V2_VERSION,
      tutorialChapter: 'first_trace',
      completedTutorialSteps: [
        'eva_wakeup',
        'enable_location',
        'locate_self',
        'training_marker',
      ],
      claimedTutorialRewards: current.claimedTutorialRewards.filter(
        (id) => id !== FIRST_TRACE_REWARD_ID
      ),
      unlockedFeatures: getFeatureUnlocksForTutorialStep('training_cleanup'),
      firstRealActionState: 'not_started',
    }),
    readiness: (save) => [
      check('step', 'Tutorial is at training cleanup', save.tutorialStep === 'training_cleanup', save.tutorialStep),
      check('unclaimed', 'Tutorial reward is not claimed', !save.claimedTutorialRewards.includes(FIRST_TRACE_REWARD_ID), bool(save.claimedTutorialRewards.includes(FIRST_TRACE_REWARD_ID))),
    ],
    outcome: (save, baseline) => [
      check('advanced', 'Tutorial advanced to reward screen', save.tutorialStep === 'reward_dobri', save.tutorialStep),
      check('claimed', 'Reward receipt was stored', save.claimedTutorialRewards.includes(FIRST_TRACE_REWARD_ID), bool(save.claimedTutorialRewards.includes(FIRST_TRACE_REWARD_ID))),
      check('dobri', 'Dobri increased exactly once', save.dobri === baseline.dobri + 10, `${save.dobri} / expected ${baseline.dobri + 10}`),
      check('xp', 'XP increased exactly once', save.xp === baseline.xp + 5, `${save.xp} / expected ${baseline.xp + 5}`),
      check('paper', 'Paper salvage was granted', save.resources.trash.paper === baseline.trashPaper + 4, `${save.resources.trash.paper} / expected ${baseline.trashPaper + 4}`),
      check('plastic', 'Plastic salvage was granted', save.resources.trash.plastic === baseline.trashPlastic + 3, `${save.resources.trash.plastic} / expected ${baseline.trashPlastic + 3}`),
    ],
  },
  {
    id: 'energy_final_trace',
    group: 'Energy & Home',
    title: 'Energy: final trace unlocks Home',
    description: 'Leaves one energy and two of three post-FTUE digital traces.',
    action: 'Collect one ordinary digital trash marker on the map.',
    prepare: (current, now) => ({
      ...completedTutorialPatch(current),
      energy: {
        current: 1,
        max: AWAKENING_ENERGY_MAX,
        updatedAt: now,
        regenEnabled: false,
      },
      homeJourney: {
        digitalTracesCollected: HOME_UNLOCK_TRACE_TARGET - 1,
        homeOrigin: 'unselected',
        homeUnlockedAt: null,
        firstRestAt: null,
      },
      homeRoom: {
        ...current.homeRoom,
        placed: current.homeRoom.placed.filter((item) => item.itemId !== 'workbench'),
      },
      crafted: {
        ...current.crafted,
        workbench: 0,
      },
      unlockedFeatures: withoutFeatures(
        mergeFeatureUnlocks(current.unlockedFeatures, FREEDOM_FEATURE_UNLOCKS),
        ['home', 'workbench', 'shop', 'composter', 'garden', 'perfume']
      ),
      storyQuests: {
        ...current.storyQuests,
        firstAnomaly: {
          stage: 'dormant',
          pressure: 0,
          digitalTraces: 0,
          verifiedCleanups: 0,
          spawn: null,
          cleansedCount: 0,
        },
      },
    }),
    readiness: (save) => [
      check('energy', 'Exactly one energy remains', save.energy.current === 1, save.energy.current),
      check('traces', 'Two traces are recorded', save.homeJourney.digitalTracesCollected === HOME_UNLOCK_TRACE_TARGET - 1, save.homeJourney.digitalTracesCollected),
      check('home_locked', 'Home is still locked', !save.unlockedFeatures.includes('home'), bool(save.unlockedFeatures.includes('home'))),
    ],
    outcome: (save) => [
      check('energy_empty', 'Energy reached zero', save.energy.current === 0, save.energy.current),
      check('trace_target', 'Trace target was reached', save.homeJourney.digitalTracesCollected === HOME_UNLOCK_TRACE_TARGET, save.homeJourney.digitalTracesCollected),
      check('timestamp', 'Home unlock timestamp exists', save.homeJourney.homeUnlockedAt != null, save.homeJourney.homeUnlockedAt ?? 'null'),
      check('home_unlocked', 'Home feature unlocked', save.unlockedFeatures.includes('home'), bool(save.unlockedFeatures.includes('home'))),
    ],
  },
  {
    id: 'home_workbench_placement',
    group: 'Energy & Home',
    title: 'Home: manual workbench placement',
    description: 'Creates a usable empty ruin with one workbench in inventory.',
    action: 'Open Home and place the workbench manually on a valid floor cell.',
    prepare: (current, now) => ({
      ...completedTutorialPatch(current),
      energy: {
        current: HOME_ENERGY_MAX,
        max: HOME_ENERGY_MAX,
        updatedAt: now,
        regenEnabled: true,
      },
      homeJourney: {
        digitalTracesCollected: HOME_UNLOCK_TRACE_TARGET,
        homeOrigin: 'abandoned',
        homeUnlockedAt: now,
        firstRestAt: now,
      },
      homeRoom: {
        ...current.homeRoom,
        shell: 'ruin',
        placed: [],
      },
      crafted: {
        ...current.crafted,
        workbench: 1,
      },
      unlockedFeatures: withoutFeatures(
        mergeFeatureUnlocks(current.unlockedFeatures, [
          ...FREEDOM_FEATURE_UNLOCKS,
          'home',
          'energy',
          'inventory',
        ]),
        ['workbench', 'shop']
      ),
    }),
    readiness: (save) => [
      check('home', 'Home is unlocked', save.unlockedFeatures.includes('home'), bool(save.unlockedFeatures.includes('home'))),
      check('empty', 'No workbench is placed', !save.homeRoom.placed.some((item) => item.itemId === 'workbench'), bool(save.homeRoom.placed.some((item) => item.itemId === 'workbench'))),
      check('owned', 'One workbench is in inventory', (save.crafted.workbench ?? 0) === 1, save.crafted.workbench ?? 0),
    ],
    outcome: (save) => {
      const workbenches = save.homeRoom.placed.filter((item) => item.itemId === 'workbench');
      return [
        check('placed', 'Exactly one workbench is placed', workbenches.length === 1, workbenches.length),
        check('stable_id', 'Placed workbench has a stable id', Boolean(workbenches[0]?.id), workbenches[0]?.id ?? 'missing'),
        check('inventory', 'Workbench was consumed from inventory', (save.crafted.workbench ?? 0) === 0, save.crafted.workbench ?? 0),
        check('feature', 'Workbench feature unlocked', save.unlockedFeatures.includes('workbench'), bool(save.unlockedFeatures.includes('workbench'))),
      ];
    },
  },
  {
    id: 'achievement_first_deed',
    group: 'Achievements',
    title: 'Achievement: first deed once',
    description: 'Resets only the progress needed for the first-deed achievement.',
    action: 'Complete one normal deed, then observe the achievement feedback.',
    prepare: (current) => ({
      ...completedTutorialPatch(current),
      deeds: 0,
      outdoorDeeds: 0,
      homeDeeds: 0,
      petDeeds: 0,
      testDeeds: 0,
      xp: 0,
      dobri: 0,
      totalDobri: 0,
      claimedAchievementRewards: current.claimedAchievementRewards.filter(
        (id) => id !== 'first_deed'
      ),
      unlockedTitles: current.unlockedTitles.filter((item) => item.id !== 'first_deed'),
    }),
    readiness: (save) => [
      check('deeds', 'Deed counter is zero', save.deeds === 0, save.deeds),
      check('unclaimed', 'First deed achievement is unclaimed', !save.claimedAchievementRewards.includes('first_deed'), bool(save.claimedAchievementRewards.includes('first_deed'))),
    ],
    outcome: (save, baseline) => [
      check('deed', 'At least one deed was completed', save.deeds >= 1, save.deeds),
      check('receipt', 'Achievement receipt was stored', save.claimedAchievementRewards.includes('first_deed'), bool(save.claimedAchievementRewards.includes('first_deed'))),
      check('reward', 'Achievement reward was granted once', save.dobri >= baseline.dobri + FIRST_DEED_REWARD, `${save.dobri} / minimum ${baseline.dobri + FIRST_DEED_REWARD}`),
    ],
  },
  {
    id: 'first_anomaly_omen',
    group: 'Story',
    title: 'Story: first anomaly omen',
    description: 'Sets anomaly pressure one digital trace below the omen threshold.',
    action: 'Collect one ordinary digital trash marker and watch for Eva’s omen.',
    prepare: (current, now) => ({
      ...completedTutorialPatch(current),
      energy: {
        current: HOME_ENERGY_MAX,
        max: HOME_ENERGY_MAX,
        updatedAt: now,
        regenEnabled: true,
      },
      homeJourney: {
        digitalTracesCollected: HOME_UNLOCK_TRACE_TARGET,
        homeOrigin: 'abandoned',
        homeUnlockedAt: now,
        firstRestAt: now,
      },
      homeRoom: {
        ...current.homeRoom,
        shell: 'ruin',
        placed: [
          {
            id: 'dev-scenario-workbench',
            itemId: 'workbench',
            mount: 'floor',
            gridX: 2,
            gridY: 2,
            rotation: 0,
          },
        ],
      },
      crafted: {
        ...current.crafted,
        workbench: 0,
      },
      unlockedFeatures: mergeFeatureUnlocks(current.unlockedFeatures, [
        ...FREEDOM_FEATURE_UNLOCKS,
        'home',
        'energy',
        'workbench',
        'shop',
      ]),
      storyQuests: {
        ...current.storyQuests,
        firstAnomaly: {
          stage: 'dormant',
          pressure: FIRST_ANOMALY_OMEN_PRESSURE - FIRST_ANOMALY_DIGITAL_PRESSURE,
          digitalTraces: Math.max(
            0,
            FIRST_ANOMALY_OMEN_PRESSURE - FIRST_ANOMALY_DIGITAL_PRESSURE
          ),
          verifiedCleanups: 0,
          spawn: null,
          cleansedCount: 0,
        },
      },
    }),
    readiness: (save) => [
      check('stage', 'Anomaly is dormant', save.storyQuests.firstAnomaly.stage === 'dormant', save.storyQuests.firstAnomaly.stage),
      check('pressure', 'Pressure is one trace below omen', save.storyQuests.firstAnomaly.pressure === FIRST_ANOMALY_OMEN_PRESSURE - FIRST_ANOMALY_DIGITAL_PRESSURE, save.storyQuests.firstAnomaly.pressure),
      check('workbench', 'Workbench prerequisite exists', save.homeRoom.placed.some((item) => item.itemId === 'workbench'), bool(save.homeRoom.placed.some((item) => item.itemId === 'workbench'))),
    ],
    outcome: (save) => [
      check('omen', 'Anomaly entered omen stage', save.storyQuests.firstAnomaly.stage === 'omen', save.storyQuests.firstAnomaly.stage),
      check('threshold', 'Omen pressure threshold was reached', save.storyQuests.firstAnomaly.pressure >= FIRST_ANOMALY_OMEN_PRESSURE, save.storyQuests.firstAnomaly.pressure),
      check('no_spawn', 'Elemental did not skip directly to a spawn', save.storyQuests.firstAnomaly.spawn == null, save.storyQuests.firstAnomaly.spawn ? 'spawned' : 'none'),
    ],
  },
];

export const DEV_SCENARIO_DEFINITIONS: readonly DevScenarioDefinition[] = DEFINITIONS;

export function getDevScenarioDefinition(id: DevScenarioId): DevScenarioDefinition {
  const found = DEFINITIONS.find((definition) => definition.id === id);
  if (!found) throw new Error(`Unknown DEV scenario: ${id}`);
  return found;
}
