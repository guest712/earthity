import type { EarthitySave, ShopResourceId } from '../../lib/shared/types';
import { MAX_GLUE } from '../resources/resource.constants';
import { MAX_GARDEN_SEEDS } from '../garden/garden.constants';
import { isAvatarUnlocked } from '../profile/avatar.logic';
import {
  isAvatarListing,
  isConsumableShopListing,
  isCosmeticListing,
  isResourceShopListing,
  isSeedShopListing,
  type ShopAvatarListing,
  type ShopConsumableListing,
  type ShopCosmeticListing,
  type ShopListing,
  type ShopResourceListing,
  type ShopSeedListing,
} from './shop.types';

export type AvatarPurchaseResult = 'ok' | 'already_owned' | 'not_enough_dobri';

export type CosmeticPurchaseResult =
  | 'coming_soon'
  | 'already_owned'
  | 'not_enough_dobri'
  | 'ok';

export type ConsumableShopPurchaseResult = 'coming_soon' | 'not_enough_dobri' | 'ok';

export type ResourceShopPurchaseResult = 'coming_soon' | 'not_enough_dobri' | 'ok';

/** Consumables had no storage ceiling, which let a stack grow past what the UI can render. */
export const MAX_SHOP_CONSUMABLE_STACK = 99;

const RESOURCE_CAPS: Record<ShopResourceId, number> = {
  glue: MAX_GLUE,
};

function normalizeQuantity(quantity: number): number {
  return Math.max(1, Math.floor(quantity));
}

export function checkAvatarPurchase(
  save: EarthitySave,
  listing: ShopAvatarListing
): AvatarPurchaseResult {
  if (isAvatarUnlocked(save.unlockedAvatars, listing.avatarId)) {
    return 'already_owned';
  }
  if (save.dobri < listing.priceDobri) {
    return 'not_enough_dobri';
  }
  return 'ok';
}

export function checkCosmeticPurchase(
  save: EarthitySave,
  listing: ShopCosmeticListing
): CosmeticPurchaseResult {
  if (!listing.available) {
    return 'coming_soon';
  }
  if (save.dobri < listing.priceDobri) {
    return 'not_enough_dobri';
  }
  return 'ok';
}

export function checkConsumableShopPurchase(
  save: EarthitySave,
  listing: ShopConsumableListing,
  quantity = 1
): ConsumableShopPurchaseResult {
  if (!listing.available) {
    return 'coming_soon';
  }
  if (save.dobri < listing.priceDobri * normalizeQuantity(quantity)) {
    return 'not_enough_dobri';
  }
  return 'ok';
}

export function checkResourceShopPurchase(
  save: EarthitySave,
  listing: ShopResourceListing,
  quantity = 1
): ResourceShopPurchaseResult {
  if (!listing.available) {
    return 'coming_soon';
  }
  if (save.dobri < listing.priceDobri * normalizeQuantity(quantity)) {
    return 'not_enough_dobri';
  }
  return 'ok';
}

export function checkSeedShopPurchase(
  save: EarthitySave,
  listing: ShopSeedListing,
  quantity = 1
): ResourceShopPurchaseResult {
  if (!listing.available) {
    return 'coming_soon';
  }
  if (save.dobri < listing.priceDobri * normalizeQuantity(quantity)) {
    return 'not_enough_dobri';
  }
  return 'ok';
}

export function applyAvatarPurchase(
  save: EarthitySave,
  listing: ShopAvatarListing
): Pick<EarthitySave, 'dobri' | 'unlockedAvatars'> {
  return {
    dobri: save.dobri - listing.priceDobri,
    unlockedAvatars: [...save.unlockedAvatars, listing.avatarId],
  };
}

export function applyConsumableShopPurchase(
  save: EarthitySave,
  listing: ShopConsumableListing,
  quantity = 1
): Pick<EarthitySave, 'dobri' | 'crafted'> {
  const units = normalizeQuantity(quantity);
  const prev = save.crafted?.[listing.craftedItemId] ?? 0;
  return {
    dobri: save.dobri - listing.priceDobri * units,
    crafted: {
      ...save.crafted,
      [listing.craftedItemId]: Math.min(MAX_SHOP_CONSUMABLE_STACK, prev + units),
    },
  };
}

export function applyResourceShopPurchase(
  save: EarthitySave,
  listing: ShopResourceListing,
  quantity = 1
): Pick<EarthitySave, 'dobri' | 'resources'> {
  const units = normalizeQuantity(quantity);
  const resourceId = listing.resourceId;
  const prev = save.resources[resourceId] ?? 0;
  return {
    dobri: save.dobri - listing.priceDobri * units,
    resources: {
      ...save.resources,
      [resourceId]: Math.min(RESOURCE_CAPS[resourceId], prev + units),
    },
  };
}

export function applySeedShopPurchase(
  save: EarthitySave,
  listing: ShopSeedListing,
  quantity = 1
): Pick<EarthitySave, 'dobri' | 'gardenSeeds'> {
  const units = normalizeQuantity(quantity);
  const prev = save.gardenSeeds?.[listing.seedId] ?? 0;
  return {
    dobri: save.dobri - listing.priceDobri * units,
    gardenSeeds: {
      ...save.gardenSeeds,
      [listing.seedId]: Math.min(MAX_GARDEN_SEEDS, prev + listing.packSize * units),
    },
  };
}

export type ShopQuantityLimits = {
  /** Avatars and cosmetics are one-off unlocks — the picker collapses to a plain confirm. */
  supportsQuantity: boolean;
  /** Items granted per purchased unit (a seed pack grants `packSize`). */
  amountPerUnit: number;
  /** Storage ceiling for the granted item, or `null` when unbounded. */
  cap: number | null;
  owned: number;
  maxAffordable: number;
  maxByStorage: number;
  /** Units the player can actually buy right now. `0` means blocked. */
  max: number;
};

function limitsFor(params: {
  supportsQuantity: boolean;
  priceDobri: number;
  dobri: number;
  amountPerUnit: number;
  owned: number;
  cap: number | null;
}): ShopQuantityLimits {
  const { supportsQuantity, priceDobri, dobri, amountPerUnit, owned, cap } = params;
  const maxAffordable = priceDobri > 0 ? Math.floor(dobri / priceDobri) : 0;
  const maxByStorage =
    cap === null ? Number.POSITIVE_INFINITY : Math.max(0, Math.ceil((cap - owned) / amountPerUnit));
  const hardMax = supportsQuantity ? 99 : 1;
  const max = Math.max(0, Math.min(maxAffordable, maxByStorage, hardMax));

  return { supportsQuantity, amountPerUnit, cap, owned, maxAffordable, maxByStorage, max };
}

/**
 * Everything the quantity picker needs: how many units are affordable, how many still
 * fit in storage, and what a single unit grants.
 */
export function getShopQuantityLimits(
  save: EarthitySave,
  listing: ShopListing
): ShopQuantityLimits {
  if (isResourceShopListing(listing)) {
    return limitsFor({
      supportsQuantity: true,
      priceDobri: listing.priceDobri,
      dobri: save.dobri,
      amountPerUnit: 1,
      owned: save.resources[listing.resourceId] ?? 0,
      cap: RESOURCE_CAPS[listing.resourceId],
    });
  }

  if (isSeedShopListing(listing)) {
    return limitsFor({
      supportsQuantity: true,
      priceDobri: listing.priceDobri,
      dobri: save.dobri,
      amountPerUnit: listing.packSize,
      owned: save.gardenSeeds?.[listing.seedId] ?? 0,
      cap: MAX_GARDEN_SEEDS,
    });
  }

  if (isConsumableShopListing(listing)) {
    return limitsFor({
      supportsQuantity: true,
      priceDobri: listing.priceDobri,
      dobri: save.dobri,
      amountPerUnit: 1,
      owned: save.crafted?.[listing.craftedItemId] ?? 0,
      cap: MAX_SHOP_CONSUMABLE_STACK,
    });
  }

  const owned =
    isAvatarListing(listing) && isAvatarUnlocked(save.unlockedAvatars, listing.avatarId) ? 1 : 0;

  return limitsFor({
    supportsQuantity: false,
    priceDobri: listing.priceDobri,
    dobri: save.dobri,
    amountPerUnit: 1,
    owned,
    cap: 1,
  });
}

export {
  isAvatarListing,
  isCosmeticListing,
  isConsumableShopListing,
  isResourceShopListing,
  isSeedShopListing,
};
export type {
  ShopAvatarListing,
  ShopConsumableListing,
  ShopCosmeticListing,
  ShopListing,
  ShopResourceListing,
  ShopSeedListing,
};
