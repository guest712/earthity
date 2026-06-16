import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';

import { loadSave } from '../storage/storage';

type OnboardingGateContextValue = {
  onboarded: boolean;
  setOnboarded: Dispatch<SetStateAction<boolean>>;
  tutorialCompleted: boolean;
  setTutorialCompleted: Dispatch<SetStateAction<boolean>>;
  refreshFromSave: () => Promise<void>;
};

const OnboardingGateContext = createContext<OnboardingGateContextValue | undefined>(undefined);

export function OnboardingGateProvider({ children }: { children: React.ReactNode }) {
  const [onboarded, setOnboarded] = useState(false);
  const [tutorialCompleted, setTutorialCompleted] = useState(true);

  const refreshFromSave = useCallback(async () => {
    const save = await loadSave();
    setOnboarded(save.onboarded);
    setTutorialCompleted(save.tutorialCompleted);
  }, []);

  useEffect(() => {
    void refreshFromSave();
  }, [refreshFromSave]);

  const value = useMemo(
    () => ({ onboarded, setOnboarded, tutorialCompleted, setTutorialCompleted, refreshFromSave }),
    [onboarded, tutorialCompleted, refreshFromSave]
  );

  return (
    <OnboardingGateContext.Provider value={value}>{children}</OnboardingGateContext.Provider>
  );
}

export function useOnboardingGate(): OnboardingGateContextValue {
  const ctx = useContext(OnboardingGateContext);
  if (!ctx) {
    throw new Error('useOnboardingGate must be used within OnboardingGateProvider');
  }
  return ctx;
}
