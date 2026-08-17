import type { TutorialStepId } from '../../lib/shared/types';

export type TutorialHighlightZone =
  | 'map'
  | 'player_marker'
  | 'tutorial_trash'
  | 'cleanup_confirm'
  | 'header_dobri'
  | 'resource_strip'
  | 'creature_marker'
  | 'care_button'
  | 'none';

export type TutorialAdvanceKind = 'button' | 'event';

export type TutorialStepConfig = {
  id: TutorialStepId;
  highlight: TutorialHighlightZone;
  advance: TutorialAdvanceKind;
  showSkip: boolean;
};
