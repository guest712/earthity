import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  BASE_FEATURE_UNLOCKS,
  mergeFeatureUnlocks,
} from '../../features/tutorial/tutorial.progression';
import type { FeatureUnlockId } from '../shared/types';
import { loadSave, subscribeSaveSnapshots, updateSave } from '../storage/storage';

type FeatureGateContextValue = {
  isHydrated: boolean;
  unlockedFeatures: FeatureUnlockId[];
  isFeatureUnlocked: (feature: FeatureUnlockId) => boolean;
  unlockFeatures: (features: readonly FeatureUnlockId[]) => void;
  markFirstRealActionCompleted: () => void;
  refreshFeatures: () => Promise<void>;
};

const FeatureGateContext = createContext<FeatureGateContextValue | null>(null);

function sameFeatures(a: readonly FeatureUnlockId[], b: readonly FeatureUnlockId[]): boolean {
  if (a.length !== b.length) return false;
  const bSet = new Set(b);
  return a.every((feature) => bSet.has(feature));
}

export function FeatureGateProvider({ children }: { children: React.ReactNode }) {
  const [unlockedFeatures, setUnlockedFeatures] = useState<FeatureUnlockId[]>([
    ...BASE_FEATURE_UNLOCKS,
  ]);
  const [isHydrated, setIsHydrated] = useState(false);

  const applySnapshot = useCallback((features: FeatureUnlockId[]) => {
    setUnlockedFeatures((current) =>
      sameFeatures(current, features) ? current : features
    );
  }, []);

  const refreshFeatures = useCallback(async () => {
    const save = await loadSave();
    applySnapshot(save.unlockedFeatures);
    setIsHydrated(true);
  }, [applySnapshot]);

  useEffect(() => {
    let cancelled = false;
    void loadSave()
      .then((save) => {
        if (cancelled) return;
        applySnapshot(save.unlockedFeatures);
      })
      .finally(() => {
        if (!cancelled) setIsHydrated(true);
      });

    const unsubscribe = subscribeSaveSnapshots((save) => {
      if (cancelled) return;
      applySnapshot(save.unlockedFeatures);
      setIsHydrated(true);
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [applySnapshot]);

  const unlockFeatures = useCallback((features: readonly FeatureUnlockId[]) => {
    if (features.length === 0) return;
    setUnlockedFeatures((current) => mergeFeatureUnlocks(current, features));
    void updateSave((current) => ({
      unlockedFeatures: mergeFeatureUnlocks(current.unlockedFeatures, features),
    })).catch((error) => {
      console.warn('Feature unlock save error', error);
    });
  }, []);

  const markFirstRealActionCompleted = useCallback(() => {
    const additions: FeatureUnlockId[] = ['energy', 'achievements', 'profile'];
    setUnlockedFeatures((current) => mergeFeatureUnlocks(current, additions));
    void updateSave((current) => ({
      firstRealActionState: 'completed',
      unlockedFeatures: mergeFeatureUnlocks(current.unlockedFeatures, additions),
    })).catch((error) => {
      console.warn('First real action save error', error);
    });
  }, []);

  const isFeatureUnlocked = useCallback(
    (feature: FeatureUnlockId) => unlockedFeatures.includes(feature),
    [unlockedFeatures]
  );

  const value = useMemo<FeatureGateContextValue>(
    () => ({
      isHydrated,
      unlockedFeatures,
      isFeatureUnlocked,
      unlockFeatures,
      markFirstRealActionCompleted,
      refreshFeatures,
    }),
    [
      isFeatureUnlocked,
      isHydrated,
      markFirstRealActionCompleted,
      refreshFeatures,
      unlockFeatures,
      unlockedFeatures,
    ]
  );

  return <FeatureGateContext.Provider value={value}>{children}</FeatureGateContext.Provider>;
}

export function useFeatureGate(): FeatureGateContextValue {
  const context = useContext(FeatureGateContext);
  if (!context) {
    throw new Error('useFeatureGate must be used inside FeatureGateProvider');
  }
  return context;
}
