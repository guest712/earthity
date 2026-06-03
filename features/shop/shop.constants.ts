import type { ShopCategory, ShopListing } from './shop.types';

export const SHOP_AVATAR_PLACEHOLDER: ShopListing = {
  id: 'avatar_3d_placeholder',
  category: 'avatars',
  priceDobri: 300,
  placeholder: true,
};

export const SHOP_LISTINGS_BY_CATEGORY: Record<ShopCategory, ShopListing[]> = {
  avatars: [SHOP_AVATAR_PLACEHOLDER],
};
