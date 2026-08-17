import type { Translation } from '../../lib/shared/types';
import type { ConsumableBuffKind, ShopResourceId } from '../../lib/shared/types';
import type { GardenCropId } from '../../lib/shared/types';
import type { DomCraftDomainId, ShopCatalogCategory } from '../lifeDomains/lifeDomain.types';

export type ShopCategory = ShopCatalogCategory;

export type ShopAvatarListing = {
  kind: 'avatar';
  id: string;
  category: 'avatars';
  /** Profile avatar id — see `features/profile/avatar.constants`. */
  avatarId: string;
  priceDobri: number;
};

export type ShopCosmeticListing = {
  kind: 'cosmetic';
  id: string;
  category: Exclude<ShopCategory, 'avatars' | 'consumables' | 'resources'>;
  domainId: DomCraftDomainId;
  emoji: string;
  title: Translation;
  priceDobri: number;
  /** Seed listings stay false until pet-project merge. */
  available: boolean;
};

export type ShopConsumableListing = {
  kind: 'consumable';
  id: string;
  category: 'consumables';
  craftedItemId: ConsumableBuffKind;
  domainId: DomCraftDomainId;
  emoji: string;
  title: Translation;
  priceDobri: number;
  available: boolean;
};

export type ShopResourceListing = {
  kind: 'resource';
  id: string;
  category: 'resources';
  resourceId: ShopResourceId;
  emoji: string;
  title: Translation;
  description: Translation;
  priceDobri: number;
  available: boolean;
};

export type ShopSeedListing = {
  kind: 'seed';
  id: string;
  category: 'resources';
  seedId: GardenCropId;
  packSize: number;
  emoji: string;
  title: Translation;
  description: Translation;
  priceDobri: number;
  available: boolean;
};

export type ShopListing =
  | ShopAvatarListing
  | ShopCosmeticListing
  | ShopConsumableListing
  | ShopResourceListing
  | ShopSeedListing;

export function isAvatarListing(listing: ShopListing): listing is ShopAvatarListing {
  return listing.kind === 'avatar';
}

export function isCosmeticListing(listing: ShopListing): listing is ShopCosmeticListing {
  return listing.kind === 'cosmetic';
}

export function isConsumableShopListing(listing: ShopListing): listing is ShopConsumableListing {
  return listing.kind === 'consumable';
}

export function isResourceShopListing(listing: ShopListing): listing is ShopResourceListing {
  return listing.kind === 'resource';
}

export function isSeedShopListing(listing: ShopListing): listing is ShopSeedListing {
  return listing.kind === 'seed';
}
