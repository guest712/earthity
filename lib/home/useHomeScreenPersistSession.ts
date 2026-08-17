import type { Dispatch, SetStateAction } from 'react';

import type { LanguageCode } from '../shared/types';
import { useHomeScreenAutosaveSnapshot } from './useHomeScreenAutosaveSnapshot';
import { useHomeScreenPersist } from './useHomeScreenPersist';
import type { useHomeScreenCoreState } from './useHomeScreenCoreState';
import type { useHomeScreenStorySave } from './useHomeScreenStorySave';
import type { useCreatureMapSpawns } from './useCreatureMapSpawns';
import type { useInventory } from '../../features/inventory/inventory.context';
import type { useResourceSpotRespawn } from './useResourceSpotRespawn';

export function useHomeScreenPersistSession(input: {
  lang: LanguageCode | null;
  onboarded: boolean;
  setOnboarded: Dispatch<SetStateAction<boolean>>;
  core: ReturnType<typeof useHomeScreenCoreState>;
  storySave: ReturnType<typeof useHomeScreenStorySave>;
  resources: ReturnType<typeof useInventory>['resources'];
  drops: ReturnType<typeof useInventory>['drops'];
  spawns: Pick<
    ReturnType<typeof useCreatureMapSpawns>,
    'activeSpawns' | 'lastSpawnCenter' | 'lastSpawnRefreshAt' | 'hydrateCreatureMapSpawns'
  >;
  resourceRespawn: Pick<
    ReturnType<typeof useResourceSpotRespawn>,
    'resourceRespawnUntil' | 'hydrateResourceRespawnUntil'
  >;
}) {
  const autosaveSnapshot = useHomeScreenAutosaveSnapshot({
    dobri: input.core.dobri,
    xp: input.core.xp,
    deeds: input.core.deeds,
    completed: input.core.completed,
    onboarded: input.onboarded,
    welcomeVideoSeen: input.core.welcomeVideoSeen,
    starterAvatarChosen: input.core.starterAvatarChosen,
    outdoorDeeds: input.core.outdoorDeeds,
    homeDeeds: input.core.homeDeeds,
    petDeeds: input.core.petDeeds,
    totalDobri: input.core.totalDobri,
    streak: input.core.streak,
    lastOpenDate: input.core.lastOpenDate,
    testDeeds: input.core.testDeeds,
    careDiary: input.core.careDiary,
    resources: input.resources,
    drops: input.drops,
    resourceRespawnUntil: input.resourceRespawn.resourceRespawnUntil,
    activeSpawns: input.spawns.activeSpawns,
    lastSpawnCenter: input.spawns.lastSpawnCenter,
    lastSpawnRefreshAt: input.spawns.lastSpawnRefreshAt,
    firstAnomalyStory: input.storySave.firstAnomalyStory,
    whiteFoxStory: input.storySave.whiteFoxStory,
    raccoonSitStory: input.storySave.raccoonSitStory,
    bumblebeeStory: input.storySave.bumblebeeStory,
    animonStory: input.storySave.animonStory,
    oiledCrowStory: input.storySave.oiledCrowStory,
    cleanupFootprints: input.core.cleanupFootprints,
  });

  useHomeScreenPersist({
    lang: input.lang,
    isHydrated: input.core.isHydrated,
    setIsHydrated: input.core.setIsHydrated,
    hydrateResourceRespawnUntil: input.resourceRespawn.hydrateResourceRespawnUntil,
    hydrateCreatureMapSpawns: input.spawns.hydrateCreatureMapSpawns,
    bootstrap: {
      ...input.core.persistBootstrap,
      ...input.storySave.persistBootstrap,
      setOnboarded: input.setOnboarded,
    },
    autosaveSnapshot,
  });
}
