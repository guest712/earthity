import type { TutorialStepId } from '../../lib/shared/types';

import type { TutorialStepConfig } from './tutorial.types';

export const TUTORIAL_STEPS: TutorialStepConfig[] = [
  { id: 'eva_wakeup', highlight: 'none', advance: 'button', showSkip: false },
  { id: 'enable_location', highlight: 'map', advance: 'event', showSkip: false },
  { id: 'locate_self', highlight: 'player_marker', advance: 'button', showSkip: false },
  { id: 'training_marker', highlight: 'tutorial_trash', advance: 'event', showSkip: true },
  { id: 'training_cleanup', highlight: 'cleanup_confirm', advance: 'event', showSkip: true },
  { id: 'reward_dobri', highlight: 'header_dobri', advance: 'button', showSkip: true },
  { id: 'meet_creature', highlight: 'creature_marker', advance: 'event', showSkip: true },
  { id: 'find_feed', highlight: 'map', advance: 'event', showSkip: true },
  { id: 'care_action', highlight: 'care_button', advance: 'event', showSkip: true },
  { id: 'freedom', highlight: 'none', advance: 'button', showSkip: false },
];

const STEP_ORDER = TUTORIAL_STEPS.map((s) => s.id);

export function getTutorialStepConfig(step: TutorialStepId): TutorialStepConfig {
  return TUTORIAL_STEPS.find((s) => s.id === step) ?? TUTORIAL_STEPS[1];
}

export function getNextTutorialStep(step: TutorialStepId): TutorialStepId | null {
  const idx = STEP_ORDER.indexOf(step);
  if (idx < 0 || idx >= STEP_ORDER.length - 1) return null;
  return STEP_ORDER[idx + 1];
}

export function getInitialTutorialStep(hasLocation: boolean): TutorialStepId {
  void hasLocation;
  return 'eva_wakeup';
}
