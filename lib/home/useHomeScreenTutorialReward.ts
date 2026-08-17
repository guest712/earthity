import { useCallback, type Dispatch, type SetStateAction } from 'react';

import { updateSave } from '../storage/storage';

const FIRST_TRACE_REWARD_ID = 'first_trace';

/**
 * Atomically grants the simulated FTUE reward without recording a real deed,
 * streak, Daily progress, cleanup footprint, achievement, or energy event.
 */
export function useHomeScreenTutorialReward(input: {
  setDobri: Dispatch<SetStateAction<number>>;
  setTotalDobri: Dispatch<SetStateAction<number>>;
  setXp: Dispatch<SetStateAction<number>>;
  reloadInventory: () => Promise<void>;
  animateReward: () => void;
  playRewardSound: () => void;
}) {
  return useCallback(
    async (grant: { dobri: number; xp: number }) => {
      let newlyGranted = false;
      const next = await updateSave((current) => {
        if (current.claimedTutorialRewards.includes(FIRST_TRACE_REWARD_ID)) {
          return {};
        }
        newlyGranted = true;
        return {
          dobri: current.dobri + grant.dobri,
          totalDobri: current.totalDobri + grant.dobri,
          xp: current.xp + grant.xp,
          resources: {
            ...current.resources,
            trash: {
              ...current.resources.trash,
              paper: current.resources.trash.paper + 4,
              plastic: current.resources.trash.plastic + 3,
            },
          },
          claimedTutorialRewards: [
            ...current.claimedTutorialRewards,
            FIRST_TRACE_REWARD_ID,
          ],
        };
      });

      input.setDobri(next.dobri);
      input.setTotalDobri(next.totalDobri);
      input.setXp(next.xp);
      await input.reloadInventory();
      if (newlyGranted) {
        input.animateReward();
        input.playRewardSound();
      }
    },
    [
      input.animateReward,
      input.playRewardSound,
      input.reloadInventory,
      input.setDobri,
      input.setTotalDobri,
      input.setXp,
    ]
  );
}
