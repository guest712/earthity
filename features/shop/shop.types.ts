export type ShopCategory = 'avatars';

export type ShopListing = {
  id: string;
  category: ShopCategory;
  /** Profile avatar id — see `features/profile/avatar.constants`. */
  avatarId: string;
  priceDobri: number;
};
