import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';

import {
  activateHomeRest,
  defaultEnergySave,
  defaultHomeJourneySave,
  HOME_UNLOCK_TRACE_TARGET,
  nextEnergyAt,
  settleEnergy,
  spendEnergy,
  startBedRest,
} from './energy.logic';
import type { EnergySave, HomeJourneySave, HomeOrigin } from '../../lib/shared/types';
import { mergeFeatureUnlocks } from '../tutorial/tutorial.progression';
import {
  loadSave,
  subscribeSaveSnapshots,
  updateSave,
} from '../../lib/storage/storage';

export type EnergyJourneyNotice =
  | 'first_trace'
  | 'materials_question'
  | 'energy_exhausted'
  | 'home_ready';

type EnergyContextValue = {
  energy: EnergySave;
  homeJourney: HomeJourneySave;
  isHydrated: boolean;
  nextRegenAt: number | null;
  notice: EnergyJourneyNotice | null;
  consumeForDigitalTrace: () => boolean;
  showEmptyEnergyNotice: () => void;
  dismissNotice: () => void;
  activateHome: (origin: Exclude<HomeOrigin, 'unselected' | 'legacy'>) => Promise<void>;
  restAtBed: () => Promise<void>;
};

const EnergyContext = createContext<EnergyContextValue | null>(null);

function sameEnergy(a: EnergySave, b: EnergySave): boolean {
  return (
    a.current === b.current &&
    a.max === b.max &&
    a.updatedAt === b.updatedAt &&
    a.regenEnabled === b.regenEnabled
  );
}

export function EnergyProvider({ children }: { children: React.ReactNode }) {
  const [energy, setEnergy] = useState<EnergySave>(() => defaultEnergySave());
  const [homeJourney, setHomeJourney] = useState<HomeJourneySave>(() =>
    defaultHomeJourneySave()
  );
  const [notice, setNotice] = useState<EnergyJourneyNotice | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const energyRef = useRef(energy);
  const journeyRef = useRef(homeJourney);

  const applySnapshot = useCallback((nextEnergy: EnergySave, nextJourney: HomeJourneySave) => {
    energyRef.current = nextEnergy;
    journeyRef.current = nextJourney;
    setEnergy((current) => (sameEnergy(current, nextEnergy) ? current : nextEnergy));
    setHomeJourney(nextJourney);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadSave()
      .then((save) => {
        if (cancelled) return;
        applySnapshot(save.energy, save.homeJourney);
        if (
          save.homeJourney.digitalTracesCollected >= HOME_UNLOCK_TRACE_TARGET &&
          save.homeJourney.homeOrigin === 'unselected'
        ) {
          setNotice(save.energy.current <= 0 ? 'energy_exhausted' : 'home_ready');
        }
      })
      .finally(() => {
        if (!cancelled) setIsHydrated(true);
      });

    const unsubscribe = subscribeSaveSnapshots((save) => {
      if (cancelled) return;
      applySnapshot(save.energy, save.homeJourney);
      setIsHydrated(true);
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [applySnapshot]);

  const refreshPassiveEnergy = useCallback(() => {
    const settled = settleEnergy(energyRef.current);
    if (sameEnergy(settled, energyRef.current)) return;
    energyRef.current = settled;
    setEnergy(settled);
    void updateSave({ energy: settled }).catch((error) => {
      console.warn('Energy regeneration save error', error);
    });
  }, []);

  useEffect(() => {
    const interval = setInterval(refreshPassiveEnergy, 30_000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshPassiveEnergy();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [refreshPassiveEnergy]);

  const consumeForDigitalTrace = useCallback((): boolean => {
    const now = Date.now();
    const nextEnergy = spendEnergy(energyRef.current, 1, now);
    if (!nextEnergy) {
      setNotice('energy_exhausted');
      return false;
    }

    const previousCount = journeyRef.current.digitalTracesCollected;
    const nextCount = Math.min(HOME_UNLOCK_TRACE_TARGET, previousCount + 1);
    const newlyUnlocksHome =
      previousCount < HOME_UNLOCK_TRACE_TARGET && nextCount >= HOME_UNLOCK_TRACE_TARGET;
    const nextJourney: HomeJourneySave = {
      ...journeyRef.current,
      digitalTracesCollected: nextCount,
      homeUnlockedAt: newlyUnlocksHome ? now : journeyRef.current.homeUnlockedAt,
    };

    energyRef.current = nextEnergy;
    journeyRef.current = nextJourney;
    setEnergy(nextEnergy);
    setHomeJourney(nextJourney);

    if (newlyUnlocksHome) {
      setNotice(nextEnergy.current <= 0 ? 'energy_exhausted' : 'home_ready');
    } else if (nextCount === 1) {
      setNotice('first_trace');
    } else if (nextCount === 2) {
      setNotice('materials_question');
    }

    void updateSave((current) => {
      const persistedEnergy = spendEnergy(current.energy, 1, now);
      if (!persistedEnergy) return {};
      const persistedCount = Math.min(
        HOME_UNLOCK_TRACE_TARGET,
        current.homeJourney.digitalTracesCollected + 1
      );
      const unlocksHome = persistedCount >= HOME_UNLOCK_TRACE_TARGET;
      return {
        energy: persistedEnergy,
        homeJourney: {
          ...current.homeJourney,
          digitalTracesCollected: persistedCount,
          homeUnlockedAt:
            unlocksHome && !current.homeJourney.homeUnlockedAt
              ? now
              : current.homeJourney.homeUnlockedAt,
        },
        unlockedFeatures: unlocksHome
          ? mergeFeatureUnlocks(current.unlockedFeatures, ['home'])
          : current.unlockedFeatures,
      };
    }).catch((error) => {
      console.warn('Digital trace energy save error', error);
    });
    return true;
  }, []);

  const activateHome = useCallback(
    async (origin: Exclude<HomeOrigin, 'unselected' | 'legacy'>) => {
      const now = Date.now();
      const nextEnergy = activateHomeRest(energyRef.current, now);
      const nextJourney: HomeJourneySave = {
        ...journeyRef.current,
        homeOrigin: origin,
        homeUnlockedAt: journeyRef.current.homeUnlockedAt ?? now,
        firstRestAt: journeyRef.current.firstRestAt ?? now,
      };
      applySnapshot(nextEnergy, nextJourney);
      setNotice(null);
      await updateSave((current) => ({
        energy: activateHomeRest(current.energy, now),
        homeJourney: {
          ...current.homeJourney,
          homeOrigin: origin,
          homeUnlockedAt: current.homeJourney.homeUnlockedAt ?? now,
          firstRestAt: current.homeJourney.firstRestAt ?? now,
        },
        unlockedFeatures: mergeFeatureUnlocks(current.unlockedFeatures, ['home', 'energy']),
      }));
    },
    [applySnapshot]
  );

  const restAtBed = useCallback(async () => {
    const now = Date.now();
    const nextEnergy = startBedRest(energyRef.current, now);
    const nextJourney: HomeJourneySave = {
      ...journeyRef.current,
      firstRestAt: journeyRef.current.firstRestAt ?? now,
    };
    applySnapshot(nextEnergy, nextJourney);
    await updateSave((current) => ({
      energy: startBedRest(current.energy, now),
      homeJourney: {
        ...current.homeJourney,
        firstRestAt: current.homeJourney.firstRestAt ?? now,
      },
      unlockedFeatures: mergeFeatureUnlocks(current.unlockedFeatures, ['energy']),
    }));
  }, [applySnapshot]);

  const value = useMemo<EnergyContextValue>(
    () => ({
      energy,
      homeJourney,
      isHydrated,
      nextRegenAt: nextEnergyAt(energy),
      notice,
      consumeForDigitalTrace,
      showEmptyEnergyNotice: () => setNotice('energy_exhausted'),
      dismissNotice: () => setNotice(null),
      activateHome,
      restAtBed,
    }),
    [activateHome, consumeForDigitalTrace, energy, homeJourney, isHydrated, notice, restAtBed]
  );

  return <EnergyContext.Provider value={value}>{children}</EnergyContext.Provider>;
}

export function useEnergy(): EnergyContextValue {
  const context = useContext(EnergyContext);
  if (!context) throw new Error('useEnergy must be used inside EnergyProvider');
  return context;
}
