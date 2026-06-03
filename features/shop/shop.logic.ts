import type { EarthitySave } from '../../lib/shared/types';
import { isAvatarUnlocked } from '../profile/avatar.logic';
import type { ShopListing } from './shop.types';

export type AvatarPurchaseResult = 'ok' | 'already_owned' | 'not_enough_dobri';

export function checkAvatarPurchase(
  save: EarthitySave,
  listing: ShopListing
): AvatarPurchaseResult {
  if (isAvatarUnlocked(save.unlockedAvatars, listing.avatarId)) {
    return 'already_owned';
  }
  if (save.dobri < listing.priceDobri) {
    return 'not_enough_dobri';
  }
  return 'ok';
}

export function applyAvatarPurchase(
  save: EarthitySave,
  listing: ShopListing
): Pick<EarthitySave, 'dobri' | 'unlockedAvatars'> {
  return {
    dobri: save.dobri - listing.priceDobri,
    unlockedAvatars: [...save.unlockedAvatars, listing.avatarId],
  };
}
