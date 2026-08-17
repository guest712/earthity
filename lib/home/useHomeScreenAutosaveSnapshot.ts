import { useMemo } from 'react';

import type { CleanupFootprint } from '../../features/cleanupSpots/cleanupFootprint';
import type {
  AnimonStorySave,
  BumblebeeStorySave,
  FirstAnomalyStorySave,
  OiledCrowStorySave,
  RaccoonSitStorySave,
  WhiteFoxStorySave,
} from '../shared/storyQuest.types';
import type { CareDiaryEntry, SpawnedCreature } from '../shared/types';
import type { HomeAutosaveSnapshot } from './useHomeScreenPersist';

export function useHomeScreenAutosaveSnapshot(input: {
  dobri: number;
  xp: number;
  deeds: number;
  completed: number[];
  onboarded: boolean;
  welcomeVideoSeen: boolean;
  starterAvatarChosen: boolean;
  outdoorDeeds: number;
  homeDeeds: number;
  petDeeds: number;
  totalDobri: number;
  streak: number;
  lastOpenDate: string;
  testDeeds: number;
  careDiary: CareDiaryEntry[];
  resources: HomeAutosaveSnapshot['resources'];
  drops: HomeAutosaveSnapshot['drops'];
  resourceRespawnUntil: Record<string, number>;
  activeSpawns: SpawnedCreature[];
  lastSpawnCenter: { latitude: number; longitude: number } | null;
  lastSpawnRefreshAt: number;
  firstAnomalyStory: FirstAnomalyStorySave;
  whiteFoxStory: WhiteFoxStorySave;
  raccoonSitStory: RaccoonSitStorySave;
  bumblebeeStory: BumblebeeStorySave;
  animonStory: AnimonStorySave;
  oiledCrowStory: OiledCrowStorySave;
  cleanupFootprints: CleanupFootprint[];
}): HomeAutosaveSnapshot {
  return useMemo(
    () => ({
      dobri: input.dobri,
      xp: input.xp,
      deeds: input.deeds,
      completed: input.completed,
      onboarded: input.onboarded,
      welcomeVideoSeen: input.welcomeVideoSeen,
      starterAvatarChosen: input.starterAvatarChosen,
      outdoorDeeds: input.outdoorDeeds,
      homeDeeds: input.homeDeeds,
      petDeeds: input.petDeeds,
      totalDobri: input.totalDobri,
      streak: input.streak,
      lastOpenDate: input.lastOpenDate,
      testDeeds: input.testDeeds,
      careDiary: input.careDiary,
      resources: input.resources,
      drops: input.drops,
      resourceRespawnUntil: input.resourceRespawnUntil,
      creatureMapSpawns: {
        activeSpawns: input.activeSpawns,
        lastSpawnCenter: input.lastSpawnCenter,
        lastSpawnRefreshAt: input.lastSpawnRefreshAt,
      },
      storyQuests: {
        firstAnomaly: input.firstAnomalyStory,
        whiteFox: input.whiteFoxStory,
        raccoonSit: input.raccoonSitStory,
        bumblebee: input.bumblebeeStory,
        animon: input.animonStory,
        oiledCrow: input.oiledCrowStory,
      },
      cleanupFootprints: input.cleanupFootprints,
    }),
    [
      input.dobri,
      input.xp,
      input.deeds,
      input.completed,
      input.onboarded,
      input.welcomeVideoSeen,
      input.starterAvatarChosen,
      input.outdoorDeeds,
      input.homeDeeds,
      input.petDeeds,
      input.totalDobri,
      input.streak,
      input.lastOpenDate,
      input.testDeeds,
      input.careDiary,
      input.resources,
      input.drops,
      input.resourceRespawnUntil,
      input.activeSpawns,
      input.lastSpawnCenter,
      input.lastSpawnRefreshAt,
      input.firstAnomalyStory,
      input.whiteFoxStory,
      input.raccoonSitStory,
      input.bumblebeeStory,
      input.animonStory,
      input.oiledCrowStory,
      input.cleanupFootprints,
    ]
  );
}
