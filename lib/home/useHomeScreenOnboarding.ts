import { useCallback } from 'react';

import type { StarterAvatarId } from '../../features/profile/avatar.constants';
import { patchSave } from '../storage/save.repository';

export function useHomeScreenOnboarding(input: {
  setAvatar: (avatarId: string) => void;
  setStarterAvatarChosen: (value: boolean) => void;
  setWelcomeVideoSeen: (value: boolean) => void;
  setOnboarded: (value: boolean) => void;
}) {
  const { setAvatar, setStarterAvatarChosen, setWelcomeVideoSeen, setOnboarded } = input;

  const handleStarterAvatarConfirm = useCallback(
    (avatarId: StarterAvatarId) => {
      setAvatar(avatarId);
      setStarterAvatarChosen(true);
      void patchSave({ avatar: avatarId, starterAvatarChosen: true }).catch((e) => {
        console.warn('Starter avatar save error', e);
      });
    },
    [setAvatar, setStarterAvatarChosen]
  );

  const handleWelcomeVideoDone = useCallback(() => {
    setWelcomeVideoSeen(true);
    void patchSave({ welcomeVideoSeen: true }).catch((e) => {
      console.warn('Welcome video save error', e);
    });
  }, [setWelcomeVideoSeen]);

  const handleOnboardingDone = useCallback(() => {
    setOnboarded(true);
    void patchSave({ onboarded: true }).catch((e) => {
      console.warn('Onboarding save error', e);
    });
  }, [setOnboarded]);

  return {
    onWelcomeDone: handleWelcomeVideoDone,
    onStarterAvatarConfirm: handleStarterAvatarConfirm,
    onOnboardingDone: handleOnboardingDone,
  };
}
