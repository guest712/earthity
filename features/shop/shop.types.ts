export type ShopCategory = 'avatars';

export type ShopListing = {
  id: string;
  category: ShopCategory;
  priceDobri: number;
  /** Placeholder slot — purchase not implemented yet. */
  placeholder: boolean;
};
