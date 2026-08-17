import type { HomeScreenStoryViewModel } from './useHomeScreen.types';
import type { useAnimonStoryQuest } from './useAnimonStoryQuest';
import type { useBumblebeeStoryQuest } from './useBumblebeeStoryQuest';
import type { useOiledCrowStoryQuest } from './useOiledCrowStoryQuest';
import type { useWhiteFoxStoryQuest } from './useWhiteFoxStoryQuest';
import type { useFirstAnomalyQuest } from './useFirstAnomalyQuest';

type StoryQuestBundle = {
  firstAnomalyQuest: ReturnType<typeof useFirstAnomalyQuest>;
  whiteFoxQuest: ReturnType<typeof useWhiteFoxStoryQuest>;
  bumblebeeQuest: ReturnType<typeof useBumblebeeStoryQuest>;
  animonQuest: ReturnType<typeof useAnimonStoryQuest>;
  oiledCrowQuest: ReturnType<typeof useOiledCrowStoryQuest>;
};

export function buildHomeScreenStoryViewModel(
  quests: StoryQuestBundle
): HomeScreenStoryViewModel | null {
  const { firstAnomalyQuest, whiteFoxQuest, bumblebeeQuest, animonQuest, oiledCrowQuest } = quests;
  const anotherEncounterOpen =
    whiteFoxQuest.encounterOpen ||
    bumblebeeQuest.tapSheetOpen ||
    animonQuest.tapSheetOpen ||
    oiledCrowQuest.sheetOpen;

  const hasStoryUi =
    firstAnomalyQuest.showOmen ||
    firstAnomalyQuest.encounterOpen ||
    whiteFoxQuest.encounterOpen ||
    whiteFoxQuest.showHint ||
    whiteFoxQuest.nudgeText ||
    bumblebeeQuest.tapSheetOpen ||
    bumblebeeQuest.nudgeText ||
    animonQuest.tapSheetOpen ||
    animonQuest.nudgeText ||
    oiledCrowQuest.sheetOpen ||
    oiledCrowQuest.showHint ||
    oiledCrowQuest.nudgeText;

  if (!hasStoryUi) return null;

  return {
    showHint: whiteFoxQuest.showHint || oiledCrowQuest.showHint,
    hintText: [whiteFoxQuest.showHint && whiteFoxQuest.hintText, oiledCrowQuest.showHint && oiledCrowQuest.hintText]
      .filter(Boolean)
      .join(' · '),
    nudgeText:
      whiteFoxQuest.nudgeText ??
      bumblebeeQuest.nudgeText ??
      animonQuest.nudgeText ??
      oiledCrowQuest.nudgeText,
    encounterOpen: whiteFoxQuest.encounterOpen,
    closeEncounter: whiteFoxQuest.closeEncounter,
    onDeliverRepair: whiteFoxQuest.onDeliverRepair,
    partsCollected: whiteFoxQuest.partsCollected,
    partsRequired: whiteFoxQuest.partsRequired,
    canDeliver: whiteFoxQuest.canDeliver,
    deliverBlockedReason: whiteFoxQuest.deliverBlockedReason,
    bumblebeeTapOpen: bumblebeeQuest.tapSheetOpen,
    closeBumblebeeTap: bumblebeeQuest.closeTapSheet,
    animonTapOpen: animonQuest.tapSheetOpen,
    closeAnimonTap: animonQuest.closeTapSheet,
    oiledCrowSheetOpen: oiledCrowQuest.sheetOpen,
    oiledCrowSheetPhase: oiledCrowQuest.sheetPhase,
    closeOiledCrowSheet: oiledCrowQuest.closeSheet,
    onHelpOiledCrow: oiledCrowQuest.onHelp,
    oiledCrowWaterAvailable: oiledCrowQuest.waterAvailable,
    oiledCrowWaterRequired: oiledCrowQuest.waterRequired,
    canHelpOiledCrow: oiledCrowQuest.canHelp,
    oiledCrowHelpBlockedReason: oiledCrowQuest.helpBlockedReason,
    firstAnomalyOmenOpen: firstAnomalyQuest.showOmen && !anotherEncounterOpen,
    acknowledgeFirstAnomalyOmen: firstAnomalyQuest.acknowledgeOmen,
    firstAnomalyEncounterOpen: firstAnomalyQuest.encounterOpen,
    closeFirstAnomalyEncounter: firstAnomalyQuest.closeEncounter,
    completeFirstAnomalyCleanse: firstAnomalyQuest.completeCleanse,
  };
}
