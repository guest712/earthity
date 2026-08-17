import { useCallback, type Dispatch, type SetStateAction } from 'react';
import { useRouter } from 'expo-router';

import { IS_EXPO_GO } from '../dev/map3dRuntime';
import { CREATURES } from '../../features/creatures/creature.constants';
import type { CleanupFootprint } from '../../features/cleanupSpots/cleanupFootprint';
import type { CareDiaryEntry, Creature, EarthitySave, SpawnedCreature, TutorialStepId } from '../shared/types';
import { resetSaveToDefaults, resetHomeLayoutToDefaults } from '../storage/save.repository';
import { updateSave } from '../storage/storage';
import { appToast } from '../ui/appAlert';
import type { HomeScreenDevToolsViewModel } from './useHomeScreen.types';
import {
  syncHomeBootstrapFromEarthitySave,
  type SyncHomeBootstrapFromSaveOps,
} from './syncHomeBootstrapFromEarthitySave';
import type { useAnimonStoryQuest } from './useAnimonStoryQuest';
import type { useBumblebeeStoryQuest } from './useBumblebeeStoryQuest';
import type { useOiledCrowStoryQuest } from './useOiledCrowStoryQuest';
import type { HomeScreenDevToolsState } from './useHomeScreenDevToolsState';
import type { useWhiteFoxStoryQuest } from './useWhiteFoxStoryQuest';
import type { useFirstAnomalyQuest } from './useFirstAnomalyQuest';

export function useHomeScreenDevActions(input: {
  location: { latitude: number; longitude: number } | null;
  isLocationFallback: boolean;
  devToolsState: HomeScreenDevToolsState;
  setActiveSpawns: Dispatch<SetStateAction<SpawnedCreature[]>>;
  setSelectedCreature: Dispatch<SetStateAction<Creature | null>>;
  setSelectedSpawn: Dispatch<SetStateAction<SpawnedCreature | null>>;
  setCareDiary: Dispatch<SetStateAction<CareDiaryEntry[]>>;
  addWaterInv: (amount: number) => void;
  addFeedInv: (amount: number) => void;
  addTrashInv: (kind: 'plastic' | 'glass' | 'paper' | 'bio', amount: number) => void;
  setDobri: Dispatch<SetStateAction<number>>;
  setTotalDobri: Dispatch<SetStateAction<number>>;
  setXp: Dispatch<SetStateAction<number>>;
  reloadInventory: () => Promise<void>;
  bootstrapSetters: SyncHomeBootstrapFromSaveOps;
  setStreak: Dispatch<SetStateAction<number>>;
  setLastOpenDate: Dispatch<SetStateAction<string>>;
  setCleanupFootprints: Dispatch<SetStateAction<CleanupFootprint[]>>;
  setTutorialSaveCompleted: Dispatch<SetStateAction<boolean>>;
  setTutorialSaveStep: Dispatch<SetStateAction<TutorialStepId | null>>;
  adoptHomeLayout: (save: EarthitySave) => void;
}) {
  const router = useRouter();
  const { devToolsState } = input;

  const handleDevSpawnFox = useCallback(() => {
    if (!input.location) {
      appToast('DEV: no location yet');
      return;
    }

    const fox = CREATURES.find((creature) => creature.id === 'animal1');
    if (!fox) {
      appToast('DEV: fox creature not found');
      return;
    }

    const now = Date.now();
    const spawn: SpawnedCreature = {
      spawnId: `animal1_dev_fox_${now}`,
      creatureId: 'animal1',
      latitude: input.location.latitude + 0.00025,
      longitude: input.location.longitude + 0.00025,
      spawnedAt: now,
      expiresAt: now + 30 * 60 * 1000,
    };

    input.setActiveSpawns((prev) => [
      spawn,
      ...prev.filter((item) => item.spawnId !== spawn.spawnId && item.creatureId !== 'animal1'),
    ]);
    input.setSelectedCreature(fox);
    input.setSelectedSpawn(spawn);
    input.setCareDiary((prev) =>
      prev.some((entry) => entry.creatureId === 'animal1')
        ? prev
        : [
            ...prev,
            {
              creatureId: 'animal1',
              firstSeenAt: now,
              lastSeenAt: now,
              interactions: 0,
            },
          ]
    );
  }, [input]);

  const handleDevResetSave = useCallback(async () => {
    const reset = await resetSaveToDefaults();
    syncHomeBootstrapFromEarthitySave(reset, input.bootstrapSetters);
    input.adoptHomeLayout(reset);
    await input.reloadInventory();
    input.setStreak(reset.streak);
    input.setLastOpenDate(reset.lastOpenDate);
    input.setCleanupFootprints(reset.cleanupFootprints ?? []);
    input.setTutorialSaveCompleted(reset.tutorialCompleted);
    input.setTutorialSaveStep(reset.tutorialStep);
    appToast('DEV: save reset');
  }, [
    input.adoptHomeLayout,
    input.bootstrapSetters,
    input.reloadInventory,
    input.setCleanupFootprints,
    input.setLastOpenDate,
    input.setStreak,
    input.setTutorialSaveCompleted,
    input.setTutorialSaveStep,
  ]);

  const handleDevResetHome = useCallback(async () => {
    const reset = await resetHomeLayoutToDefaults();
    input.adoptHomeLayout(reset);
    await input.reloadInventory();
    appToast('DEV: home reset');
  }, [input.adoptHomeLayout, input.reloadInventory]);

  const buildDevToolsViewModel = useCallback(
    (quests: {
      firstAnomalyQuest: ReturnType<typeof useFirstAnomalyQuest>;
      whiteFoxQuest: ReturnType<typeof useWhiteFoxStoryQuest>;
      bumblebeeQuest: ReturnType<typeof useBumblebeeStoryQuest>;
      animonQuest: ReturnType<typeof useAnimonStoryQuest>;
      oiledCrowQuest: ReturnType<typeof useOiledCrowStoryQuest>;
    }): HomeScreenDevToolsViewModel => ({
      isLocationFallback: input.isLocationFallback,
      showDevPanel: devToolsState.showDevPanel,
      onToggleDevPanel: () => devToolsState.setShowDevPanel((prev) => !prev),
      devIgnoreInteractionDistance: devToolsState.devIgnoreInteractionDistance,
      onToggleIgnoreDistance: () =>
        devToolsState.setDevIgnoreInteractionDistance((v) => !v),
      autoCompass2DEnabled: devToolsState.autoCompass2DEnabled,
      onToggleAutoCompass2D: () => devToolsState.setAutoCompass2DEnabled((v) => !v),
      autoCompass3DEnabled: devToolsState.autoCompass3DEnabled,
      onToggleAutoCompass3D: () => devToolsState.setAutoCompass3DEnabled((v) => !v),
      onOpenThreeTest: () => router.push('/three-test'),
      mapEngine: devToolsState.mapEngine,
      onToggleMapEngine: () => {
        if (IS_EXPO_GO) {
          appToast('MapLibre доступен только в native development build.');
          return;
        }
        devToolsState.setMapEngine((engine) =>
          engine === 'google' ? 'maplibre' : 'google'
        );
        devToolsState.setShowDevPanel(false);
      },
      onDevSpawnFox: handleDevSpawnFox,
      onDevSpawnWhiteFox: quests.whiteFoxQuest.devSpawnWhiteFox,
      onDevSpawnBumblebee: quests.bumblebeeQuest.devSpawnBumblebee,
      onDevSpawnAnimon: quests.animonQuest.devSpawnAnimon,
      onDevSpawnOiledCrow: quests.oiledCrowQuest.devSpawnOiledCrow,
      onDevSpawnFirstAnomaly: quests.firstAnomalyQuest.devSpawnFirstAnomaly,
      onDevAddAllConsumables10: () => {
        input.addWaterInv(10);
        input.addFeedInv(10);
        input.addTrashInv('plastic', 10);
        input.addTrashInv('glass', 10);
        input.addTrashInv('paper', 10);
        input.addTrashInv('bio', 10);
      },
      onDevAddDobri1000: () => {
        void updateSave((current) => {
          const nextDobri = current.dobri + 1000;
          return {
            dobri: nextDobri,
            totalDobri: Math.max(current.totalDobri, nextDobri),
          };
        })
          .then((next) => {
            input.setDobri(next.dobri);
            input.setTotalDobri(next.totalDobri);
          })
          .catch((e) => console.warn('DEV dobri patch error', e));
      },
      onDevAddXp1000: () => {
        void updateSave((current) => ({ xp: current.xp + 1000 }))
          .then((next) => input.setXp(next.xp))
          .catch((e) => console.warn('DEV xp patch error', e));
      },
      onResetSave: handleDevResetSave,
      onResetHome: handleDevResetHome,
      playerArEnabled: devToolsState.playerArEnabled,
      onTogglePlayerAr: () => devToolsState.setPlayerArEnabled((v) => !v),
    }),
    [devToolsState, handleDevResetHome, handleDevResetSave, handleDevSpawnFox, input, router]
  );

  return { buildDevToolsViewModel };
}
