import type { HomeScreenGate } from './useHomeScreen.types';

export function computeHomeScreenGate(input: {
  lang: string | null;
  onboarded: boolean;
  welcomeVideoSeen: boolean;
  starterAvatarChosen: boolean;
}): HomeScreenGate {
  if (!input.lang) return 'language';
  if (!input.onboarded && !input.welcomeVideoSeen) return 'welcome';
  if (!input.onboarded && !input.starterAvatarChosen) return 'starter_avatar';
  if (!input.onboarded) return 'onboarding';
  return 'main';
}
