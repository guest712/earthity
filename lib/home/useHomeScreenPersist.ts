import { useCallback, useMemo, type Dispatch, type SetStateAction } from 'react';

import { useAuth } from '../auth/AuthContext';
import { DEFAULT_AVATAR_ID } from '../../features/profile/avatar.constants';

import type { CareDiaryEntry, CreatureMapSpawnsSave, EarthitySave, LanguageCode, TutorialStepId } from '../shared/types';
import type { CleanupFootprint } from '../../features/cleanupSpots/cleanupFootprint';
import type { FirstAnomalyStorySave, WhiteFoxStorySave, RaccoonSitStorySave, BumblebeeStorySave, AnimonStorySave, OiledCrowStorySave } from '../shared/storyQuest.types';
import { useHomeSaveSync } from './useHomeSaveSync';
import type { HomeAutosavePatch } from './useHomeSaveSync';

export type HomeScreenBootstrapSetters = {
  setFirstAnomalyStory: Dispatch<SetStateAction<FirstAnomalyStorySave>>;
  setDobri: Dispatch<SetStateAction<number>>;
  setXp: Dispatch<SetStateAction<number>>;
  setDeeds: Dispatch<SetStateAction<number>>;
  setCompleted: Dispatch<SetStateAction<number[]>>;
  setOnboarded: Dispatch<SetStateAction<boolean>>;
  setWelcomeVideoSeen: Dispatch<SetStateAction<boolean>>;
  setStarterAvatarChosen: Dispatch<SetStateAction<boolean>>;
  setOutdoorDeeds: Dispatch<SetStateAction<number>>;
  setHomeDeeds: Dispatch<SetStateAction<number>>;
  setPetDeeds: Dispatch<SetStateAction<number>>;
  setTestDeeds: Dispatch<SetStateAction<number>>;
  setTotalDobri: Dispatch<SetStateAction<number>>;
  setCareDiary: Dispatch<SetStateAction<CareDiaryEntry[]>>;
  setAvatar: Dispatch<SetStateAction<string>>;
  setStreak: Dispatch<SetStateAction<number>>;
  setLastOpenDate: Dispatch<SetStateAction<string>>;
  setTutorialSaveCompleted: Dispatch<SetStateAction<boolean>>;
  setTutorialSaveStep: Dispatch<SetStateAction<TutorialStepId | null>>;
  setWhiteFoxStory: Dispatch<SetStateAction<WhiteFoxStorySave>>;
  setRaccoonSitStory: Dispatch<SetStateAction<RaccoonSitStorySave>>;
  setBumblebeeStory: Dispatch<SetStateAction<BumblebeeStorySave>>;
  setAnimonStory: Dispatch<SetStateAction<AnimonStorySave>>;
  setOiledCrowStory: Dispatch<SetStateAction<OiledCrowStorySave>>;
  setCleanupFootprints: Dispatch<SetStateAction<CleanupFootprint[]>>;
};

export type HomeAutosaveSnapshot = Omit<HomeAutosavePatch, 'lang'>;

type UseHomeScreenPersistArgs = {
  lang: LanguageCode | null;
  isHydrated: boolean;
  setIsHydrated: Dispatch<SetStateAction<boolean>>;
  hydrateResourceRespawnUntil: (map: Record<string, number> | undefined | null) => void;
  hydrateCreatureMapSpawns: (snapshot: CreatureMapSpawnsSave) => void;
  bootstrap: HomeScreenBootstrapSetters;
  autosaveSnapshot: HomeAutosaveSnapshot;
};

export function useHomeScreenPersist({
  lang,
  isHydrated,
  setIsHydrated,
  hydrateResourceRespawnUntil,
  hydrateCreatureMapSpawns,
  bootstrap,
  autosaveSnapshot,
}: UseHomeScreenPersistArgs): void {
  const { accessToken } = useAuth();
  const {
    setDobri,
    setXp,
    setDeeds,
    setCompleted,
    setOnboarded,
    setWelcomeVideoSeen,
    setStarterAvatarChosen,
    setOutdoorDeeds,
    setHomeDeeds,
    setPetDeeds,
    setTestDeeds,
    setTotalDobri,
    setCareDiary,
    setAvatar,
    setStreak,
    setLastOpenDate,
    setTutorialSaveCompleted,
    setTutorialSaveStep,
    setFirstAnomalyStory,
    setWhiteFoxStory,
    setRaccoonSitStory,
    setBumblebeeStory,
    setAnimonStory,
    setOiledCrowStory,
    setCleanupFootprints,
  } = bootstrap;

  const onBootstrapSave = useCallback(
    (save: EarthitySave) => {
      setDobri(save.dobri);
      setXp(save.xp);
      setDeeds(save.deeds);
      setCompleted(save.completed);
      setOnboarded(save.onboarded);
      setWelcomeVideoSeen(save.welcomeVideoSeen);
      setStarterAvatarChosen(save.starterAvatarChosen);
      setOutdoorDeeds(save.outdoorDeeds);
      setHomeDeeds(save.homeDeeds);
      setPetDeeds(save.petDeeds);
      setTestDeeds(save.testDeeds);
      setTotalDobri(save.totalDobri || save.dobri || 0);
      setCareDiary(save.careDiary || []);
      setAvatar(save.avatar || DEFAULT_AVATAR_ID);
      setTutorialSaveCompleted(save.tutorialCompleted);
      setTutorialSaveStep(save.tutorialStep);
      setFirstAnomalyStory(save.storyQuests.firstAnomaly);
      setWhiteFoxStory(save.storyQuests.whiteFox);
      setRaccoonSitStory(save.storyQuests.raccoonSit);
      setBumblebeeStory(save.storyQuests.bumblebee);
      setAnimonStory(save.storyQuests.animon);
      setOiledCrowStory(save.storyQuests.oiledCrow);
      setCleanupFootprints(save.cleanupFootprints ?? []);

      hydrateResourceRespawnUntil(save.resourceRespawnUntil);
      hydrateCreatureMapSpawns(save.creatureMapSpawns);

      const today = new Date().toDateString();
      const last = save.lastOpenDate || '';
      const yesterday = new Date(Date.now() - 86400000).toDateString();

      let nextStreak = save.streak || 0;
      if (last === today) {
        nextStreak = save.streak || 0;
      } else if (last === yesterday) {
        nextStreak = (save.streak || 0) + 1;
      } else {
        nextStreak = 1;
      }
      setStreak(nextStreak);
      setLastOpenDate(today);
    },
    [
      hydrateCreatureMapSpawns,
      hydrateResourceRespawnUntil,
      setAvatar,
      setCareDiary,
      setCompleted,
      setDeeds,
      setHomeDeeds,
      setLastOpenDate,
      setOnboarded,
      setWelcomeVideoSeen,
      setStarterAvatarChosen,
      setOutdoorDeeds,
      setPetDeeds,
      setStreak,
      setTestDeeds,
      setTotalDobri,
      setTutorialSaveCompleted,
      setTutorialSaveStep,
      setFirstAnomalyStory,
      setWhiteFoxStory,
      setRaccoonSitStory,
      setBumblebeeStory,
      setAnimonStory,
      setCleanupFootprints,
      setOiledCrowStory,
      setXp,
      setDobri,
    ]
  );

  const onFocusRevalidate = useCallback(
    (save: EarthitySave) => {
      setAvatar(save.avatar || DEFAULT_AVATAR_ID);
      setDobri(save.dobri);
      setTotalDobri(save.totalDobri || save.dobri || 0);
      setXp(save.xp);
      setDeeds(save.deeds);
      setCompleted(save.completed);
      setOutdoorDeeds(save.outdoorDeeds);
      setHomeDeeds(save.homeDeeds);
      setPetDeeds(save.petDeeds);
      setTestDeeds(save.testDeeds);
    },
    [
      setAvatar,
      setCompleted,
      setDeeds,
      setDobri,
      setHomeDeeds,
      setOutdoorDeeds,
      setPetDeeds,
      setTestDeeds,
      setTotalDobri,
      setXp,
    ]
  );

  const autosavePayload = useMemo(
    (): HomeAutosavePatch | null => (lang ? { ...autosaveSnapshot, lang } : null),
    [lang, autosaveSnapshot]
  );

  useHomeSaveSync({
    lang,
    isHydrated,
    setIsHydrated,
    accessToken,
    onBootstrapSave,
    onFocusRevalidate,
    autosavePayload,
  });
}
