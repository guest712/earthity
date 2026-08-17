import type { StoryQuestsSave } from '../../lib/shared/storyQuest.types';
import { rollOiledCrowSpawn } from './oiledCrow/oiledCrow.logic';
import { rollRaccoonSitSpawn } from './raccoonSit/raccoonSit.logic';
import { rollWhiteFoxSpawn } from './whiteFox/whiteFox.logic';

/**
 * Rolls rare story spawns on a creature-map refresh tick.
 * Wire from home screen when mechanics are ready — not hooked up yet.
 */
export function rollStoryQuestSpawns(params: {
  storyQuests: StoryQuestsSave;
  baseLatitude: number;
  baseLongitude: number;
  tutorialCompleted: boolean;
  now?: number;
}): StoryQuestsSave {
  const { storyQuests, baseLatitude, baseLongitude, tutorialCompleted, now } = params;

  const whiteFox = rollWhiteFoxSpawn({
    save: storyQuests.whiteFox,
    baseLatitude,
    baseLongitude,
    tutorialCompleted,
    now,
  });

  const raccoonSit = rollRaccoonSitSpawn({
    save: storyQuests.raccoonSit,
    baseLatitude,
    baseLongitude,
    tutorialCompleted,
    whiteFoxSave: whiteFox,
    now,
  });

  const oiledCrow = rollOiledCrowSpawn({
    save: storyQuests.oiledCrow,
    baseLatitude,
    baseLongitude,
    tutorialCompleted,
    now,
  });

  return {
    firstAnomaly: storyQuests.firstAnomaly,
    whiteFox,
    raccoonSit,
    bumblebee: storyQuests.bumblebee,
    animon: storyQuests.animon,
    oiledCrow,
  };
}
