import type { EnergySave } from '../../lib/shared/types';
import type { Resources } from '../resources/resource.types';
import { MAX_TRASH_PER_TYPE } from '../resources/resource.constants';
import {
  grantEnergy,
  VERIFIED_CLEANUP_ENERGY_REWARD,
} from '../energy/energy.logic';
import {
  addCleanupFootprint,
  type CleanupFootprint,
} from './cleanupFootprint';
import type { CleanupSalvageMaterials } from './cleanupReward';
import type { CleanupSpotRewardTier } from './cleanupSpot.types';

export type ClientCleanupGrant = {
  rewardId: string;
  dobri: number;
  xp: number;
  materials: CleanupSalvageMaterials;
  footprint?: {
    latitude: number;
    longitude: number;
    rewardTier: CleanupSpotRewardTier;
  };
};

/** The slice of EarthitySave the client claim path reads and writes. */
export type ClientCleanupClaimState = {
  dobri: number;
  totalDobri: number;
  xp: number;
  deeds: number;
  outdoorDeeds: number;
  resources: Resources;
  claimedCleanupRewards: string[];
  cleanupFootprints: CleanupFootprint[];
  energy: EnergySave;
};

/**
 * One verified cleanup reward, once per `rewardId`. Pure: the hook persists
 * the returned state, and a second call with the same id is a no-op.
 */
export function applyClientCleanupReward(
  current: ClientCleanupClaimState,
  grant: ClientCleanupGrant
): { granted: boolean; next: ClientCleanupClaimState } {
  if (current.claimedCleanupRewards.includes(grant.rewardId)) {
    return { granted: false, next: current };
  }

  return {
    granted: true,
    next: {
      dobri: current.dobri + grant.dobri,
      totalDobri: current.totalDobri + grant.dobri,
      xp: current.xp + grant.xp,
      deeds: current.deeds + 1,
      outdoorDeeds: current.outdoorDeeds + 1,
      resources: {
        ...current.resources,
        trash: {
          ...current.resources.trash,
          paper: Math.min(
            MAX_TRASH_PER_TYPE,
            current.resources.trash.paper + grant.materials.paper
          ),
          plastic: Math.min(
            MAX_TRASH_PER_TYPE,
            current.resources.trash.plastic + grant.materials.plastic
          ),
          glass: Math.min(
            MAX_TRASH_PER_TYPE,
            current.resources.trash.glass + grant.materials.glass
          ),
        },
      },
      claimedCleanupRewards: [...current.claimedCleanupRewards, grant.rewardId],
      cleanupFootprints: grant.footprint
        ? addCleanupFootprint(current.cleanupFootprints, grant.footprint)
        : current.cleanupFootprints,
      energy: grantEnergy(current.energy, VERIFIED_CLEANUP_ENERGY_REWARD),
    },
  };
}
