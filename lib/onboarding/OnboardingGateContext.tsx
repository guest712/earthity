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
  refreshFromSave: () => Promise<void>;
};

const OnboardingGateContext = createContext<OnboardingGateContextValue | undefined>(undefined);

export function OnboardingGateProvider({ children }: { children: React.ReactNode }) {
  const [onboarded, setOnboarded] = useState(false);

  const refreshFromSave = useCallback(async () => {
    const save = await loadSave();
    setOnboarded(save.onboarded);
  }, []);

  useEffect(() => {
    void refreshFromSave();
  }, [refreshFromSave]);

  const value = useMemo(
    () => ({ onboarded, setOnboarded, refreshFromSave }),
    [onboarded, refreshFromSave]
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
