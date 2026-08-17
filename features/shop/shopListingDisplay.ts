import type { ImageRequireSource } from 'react-native';

import { CRAFT_RECIPES } from '../crafting/craft.constants';
import { AVATAR_LABELS, getAvatarById } from '../profile/avatar.constants';
import { pickTranslation } from '../../lib/i18n/pickTranslation';
import type { LanguageCode } from '../../lib/shared/types';
import {
  isAvatarListing,
  isConsumableShopListing,
  isResourceShopListing,
  isSeedShopListing,
  type ShopListing,
} from './shop.types';

export type ShopListingDisplay = {
  label: string;
  description: string;
  emoji: string | null;
  image: ImageRequireSource | null;
};

/** Single place that knows how to name and illustrate any listing kind. */
export function getShopListingDisplay(
  listing: ShopListing,
  lang: LanguageCode
): ShopListingDisplay {
  if (isAvatarListing(listing)) {
    return {
      label: AVATAR_LABELS[listing.avatarId] ?? listing.avatarId,
      description: '',
      emoji: null,
      image: getAvatarById(listing.avatarId)?.image ?? null,
    };
  }

  if (isConsumableShopListing(listing)) {
    const recipe = CRAFT_RECIPES.find((r) => r.id === listing.craftedItemId);
    return {
      label: pickTranslation(lang, listing.title),
      description: recipe ? pickTranslation(lang, recipe.description) : '',
      emoji: listing.emoji,
      image: null,
    };
  }

  const hasDescription = isSeedShopListing(listing) || isResourceShopListing(listing);

  return {
    label: pickTranslation(lang, listing.title),
    description: hasDescription ? pickTranslation(lang, listing.description) : '',
    emoji: listing.emoji,
    image: null,
  };
}
