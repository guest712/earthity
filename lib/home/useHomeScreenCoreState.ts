import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';

import type { CleanupFootprint } from '../../features/cleanupSpots/cleanupFootprint';
import { DEFAULT_AVATAR_ID } from '../../features/profile/avatar.constants';
import type {
  CareDiaryEntry,
  Creature,
  SpawnedCreature,
  TutorialStepId,
} from '../shared/types';
import type { HomeScreenBootstrapSetters } from './useHomeScreenPersist';

export type HomeScreenCoreState = {
  dobri: number;
  totalDobri: number;
  xp: number;
  deeds: number;
  outdoorDeeds: number;
  homeDeeds: number;
  petDeeds: number;
  testDeeds: number;
  completed: number[];
  welcomeVideoSeen: boolean;
  starterAvatarChosen: boolean;
  streak: number;
  lastOpenDate: string;
  careDiary: CareDiaryEntry[];
  cleanupFootprints: CleanupFootprint[];
  isHydrated: boolean;
  tutorialSaveCompleted: boolean;
  tutorialSaveStep: TutorialStepId | null;
  avatar: string;
  selectedCreature: Creature | null;
  selectedSpawn: SpawnedCreature | null;
};

export type HomeScreenCoreSetters = {
  setDobri: Dispatch<SetStateAction<number>>;
  setTotalDobri: Dispatch<SetStateAction<number>>;
  setXp: Dispatch<SetStateAction<number>>;
  setDeeds: Dispatch<SetStateAction<number>>;
  setOutdoorDeeds: Dispatch<SetStateAction<number>>;
  setHomeDeeds: Dispatch<SetStateAction<number>>;
  setPetDeeds: Dispatch<SetStateAction<number>>;
  setTestDeeds: Dispatch<SetStateAction<number>>;
  setCompleted: Dispatch<SetStateAction<number[]>>;
  setWelcomeVideoSeen: Dispatch<SetStateAction<boolean>>;
  setStarterAvatarChosen: Dispatch<SetStateAction<boolean>>;
  setStreak: Dispatch<SetStateAction<number>>;
  setLastOpenDate: Dispatch<SetStateAction<string>>;
  setCareDiary: Dispatch<SetStateAction<CareDiaryEntry[]>>;
  setCleanupFootprints: Dispatch<SetStateAction<CleanupFootprint[]>>;
  setIsHydrated: Dispatch<SetStateAction<boolean>>;
  setTutorialSaveCompleted: Dispatch<SetStateAction<boolean>>;
  setTutorialSaveStep: Dispatch<SetStateAction<TutorialStepId | null>>;
  setAvatar: Dispatch<SetStateAction<string>>;
  setSelectedCreature: Dispatch<SetStateAction<Creature | null>>;
  setSelectedSpawn: Dispatch<SetStateAction<SpawnedCreature | null>>;
};

type UseHomeScreenCoreStateResult = HomeScreenCoreState &
  HomeScreenCoreSetters & {
    persistBootstrap: Pick<
      HomeScreenBootstrapSetters,
      | 'setDobri'
      | 'setXp'
      | 'setDeeds'
      | 'setCompleted'
      | 'setWelcomeVideoSeen'
      | 'setStarterAvatarChosen'
      | 'setOutdoorDeeds'
      | 'setHomeDeeds'
      | 'setPetDeeds'
      | 'setTestDeeds'
      | 'setTotalDobri'
      | 'setCareDiary'
      | 'setAvatar'
      | 'setStreak'
      | 'setLastOpenDate'
      | 'setTutorialSaveCompleted'
      | 'setTutorialSaveStep'
      | 'setCleanupFootprints'
    >;
  };

export function useHomeScreenCoreState(): UseHomeScreenCoreStateResult {
  const [dobri, setDobri] = useState(0);
  const [totalDobri, setTotalDobri] = useState(0);
  const [xp, setXp] = useState(0);
  const [deeds, setDeeds] = useState(0);
  const [outdoorDeeds, setOutdoorDeeds] = useState(0);
  const [homeDeeds, setHomeDeeds] = useState(0);
  const [petDeeds, setPetDeeds] = useState(0);
  const [testDeeds, setTestDeeds] = useState(0);
  const [completed, setCompleted] = useState<number[]>([]);
  const [welcomeVideoSeen, setWelcomeVideoSeen] = useState(false);
  const [starterAvatarChosen, setStarterAvatarChosen] = useState(false);
  const [streak, setStreak] = useState(0);
  const [lastOpenDate, setLastOpenDate] = useState('');
  const [careDiary, setCareDiary] = useState<CareDiaryEntry[]>([]);
  const [cleanupFootprints, setCleanupFootprints] = useState<CleanupFootprint[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [tutorialSaveCompleted, setTutorialSaveCompleted] = useState(true);
  const [tutorialSaveStep, setTutorialSaveStep] = useState<TutorialStepId | null>(null);
  const [avatar, setAvatar] = useState(DEFAULT_AVATAR_ID);
  const [selectedCreature, setSelectedCreature] = useState<Creature | null>(null);
  const [selectedSpawn, setSelectedSpawn] = useState<SpawnedCreature | null>(null);

  const persistBootstrap = useMemo(
    () => ({
      setDobri,
      setXp,
      setDeeds,
      setCompleted,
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
      setCleanupFootprints,
    }),
    []
  );

  return {
    dobri,
    totalDobri,
    xp,
    deeds,
    outdoorDeeds,
    homeDeeds,
    petDeeds,
    testDeeds,
    completed,
    welcomeVideoSeen,
    starterAvatarChosen,
    streak,
    lastOpenDate,
    careDiary,
    cleanupFootprints,
    isHydrated,
    tutorialSaveCompleted,
    tutorialSaveStep,
    avatar,
    selectedCreature,
    selectedSpawn,
    setDobri,
    setTotalDobri,
    setXp,
    setDeeds,
    setOutdoorDeeds,
    setHomeDeeds,
    setPetDeeds,
    setTestDeeds,
    setCompleted,
    setWelcomeVideoSeen,
    setStarterAvatarChosen,
    setStreak,
    setLastOpenDate,
    setCareDiary,
    setCleanupFootprints,
    setIsHydrated,
    setTutorialSaveCompleted,
    setTutorialSaveStep,
    setAvatar,
    setSelectedCreature,
    setSelectedSpawn,
    persistBootstrap,
  };
}
