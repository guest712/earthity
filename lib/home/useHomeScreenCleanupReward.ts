import { useCallback, type Dispatch, type SetStateAction } from 'react';

import type { CleanupFootprint } from '../../features/cleanupSpots/cleanupFootprint';
import {
  applyClientCleanupReward,
  type ClientCleanupGrant,
} from '../../features/cleanupSpots/cleanupClaim.logic';
import { updateSave } from '../storage/storage';

/**
 * Grants a verified real-world cleanup once per spot. The salvage bundle is
 * persisted atomically with currency/deeds before React state is refreshed.
 */
export function useHomeScreenCleanupReward(input: {
  setDobri: Dispatch<SetStateAction<number>>;
  setTotalDobri: Dispatch<SetStateAction<number>>;
  setXp: Dispatch<SetStateAction<number>>;
  setDeeds: Dispatch<SetStateAction<number>>;
  setOutdoorDeeds: Dispatch<SetStateAction<number>>;
  setCleanupFootprints: Dispatch<SetStateAction<CleanupFootprint[]>>;
  reloadInventory: () => Promise<void>;
  animateReward: () => void;
  playRewardSound: () => void;
  onMeaningfulRealAction?: () => void;
  onVerifiedCleanup?: () => void;
}) {
  return useCallback(
    async (grant: ClientCleanupGrant): Promise<boolean> => {
      let newlyGranted = false;
      const next = await updateSave((current) => {
        const result = applyClientCleanupReward(current, grant);
        newlyGranted = result.granted;
        if (!result.granted) return {};
        return {
          dobri: result.next.dobri,
          totalDobri: result.next.totalDobri,
          xp: result.next.xp,
          deeds: result.next.deeds,
          outdoorDeeds: result.next.outdoorDeeds,
          resources: result.next.resources,
          claimedCleanupRewards: result.next.claimedCleanupRewards,
          cleanupFootprints: result.next.cleanupFootprints,
          energy: result.next.energy,
        };
      });

      if (!newlyGranted) return false;

      input.setDobri(next.dobri);
      input.setTotalDobri(next.totalDobri);
      input.setXp(next.xp);
      input.setDeeds(next.deeds);
      input.setOutdoorDeeds(next.outdoorDeeds);
      input.setCleanupFootprints(next.cleanupFootprints);
      await input.reloadInventory();
      input.onMeaningfulRealAction?.();
      input.onVerifiedCleanup?.();
      input.animateReward();
      input.playRewardSound();
      return true;
    },
    [
      input.animateReward,
      input.onMeaningfulRealAction,
      input.onVerifiedCleanup,
      input.playRewardSound,
      input.reloadInventory,
      input.setCleanupFootprints,
      input.setDeeds,
      input.setDobri,
      input.setOutdoorDeeds,
      input.setTotalDobri,
      input.setXp,
    ]
  );
}
