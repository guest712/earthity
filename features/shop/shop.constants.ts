import { SHOP_AVATAR_IDS } from '../profile/avatar.constants';
import { SHOP_CONSUMABLE_LISTINGS } from './shopConsumables.constants';
import { SHOP_RESOURCE_LISTINGS } from './shopResources.constants';
import { SHOP_SEED_LISTINGS } from './shopSeeds.constants';
import { SHOP_COSMETIC_SEED_LISTINGS } from './shopCatalog.constants';
import type { ShopCategory, ShopListing } from './shop.types';

export const SHOP_AVATAR_PRICE_DOBRI = 500;

export const SHOP_CATEGORIES: ShopCategory[] = ['avatars', 'resources', 'consumables', 'interior', 'wearables'];

export const SHOP_AVATAR_LISTINGS: ShopListing[] = SHOP_AVATAR_IDS.map((avatarId) => ({
  kind: 'avatar',
  id: `shop_avatar_${avatarId}`,
  category: 'avatars',
  avatarId,
  priceDobri: SHOP_AVATAR_PRICE_DOBRI,
}));

export const SHOP_LISTINGS_BY_CATEGORY: Record<ShopCategory, ShopListing[]> = {
  avatars: SHOP_AVATAR_LISTINGS,
  resources: [...SHOP_RESOURCE_LISTINGS, ...SHOP_SEED_LISTINGS],
  consumables: SHOP_CONSUMABLE_LISTINGS,
  interior: SHOP_COSMETIC_SEED_LISTINGS.filter((item) => item.category === 'interior'),
  wearables: SHOP_COSMETIC_SEED_LISTINGS.filter((item) => item.category === 'wearables'),
};

export const ALL_SHOP_LISTINGS: ShopListing[] = Array.from(
  new Map(
    Object.values(SHOP_LISTINGS_BY_CATEGORY)
      .flat()
      .map((listing) => [listing.id, listing])
  ).values()
);

export function getShopCategoryLabelKey(
  category: ShopCategory
):
  | 'shopCategoryAvatars'
  | 'shopCategoryResources'
  | 'shopCategoryConsumables'
  | 'shopCategoryInterior'
  | 'shopCategoryWearables' {
  switch (category) {
    case 'avatars':
      return 'shopCategoryAvatars';
    case 'resources':
      return 'shopCategoryResources';
    case 'consumables':
      return 'shopCategoryConsumables';
    case 'interior':
      return 'shopCategoryInterior';
    case 'wearables':
      return 'shopCategoryWearables';
  }
}

export function getShopCategoryTabLabelKey(
  category: ShopCategory
):
  | 'shopTabAvatars'
  | 'shopTabResources'
  | 'shopTabConsumables'
  | 'shopTabInterior'
  | 'shopTabWearables' {
  switch (category) {
    case 'avatars':
      return 'shopTabAvatars';
    case 'resources':
      return 'shopTabResources';
    case 'consumables':
      return 'shopTabConsumables';
    case 'interior':
      return 'shopTabInterior';
    case 'wearables':
      return 'shopTabWearables';
  }
}
