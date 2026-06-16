import { SHOP_AVATAR_IDS } from '../profile/avatar.constants';
import type { ShopCategory, ShopListing } from './shop.types';

export const SHOP_AVATAR_PRICE_DOBRI = 500;

export const SHOP_AVATAR_LISTINGS: ShopListing[] = SHOP_AVATAR_IDS.map((avatarId) => ({
  id: `shop_avatar_${avatarId}`,
  category: 'avatars' as ShopCategory,
  avatarId,
  priceDobri: SHOP_AVATAR_PRICE_DOBRI,
}));

export const SHOP_LISTINGS_BY_CATEGORY: Record<ShopCategory, ShopListing[]> = {
  avatars: SHOP_AVATAR_LISTINGS,
};
