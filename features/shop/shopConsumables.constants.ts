import type { ShopConsumableListing } from './shop.types';

export const SHOP_CONSUMABLE_LISTINGS: ShopConsumableListing[] = [
  {
    kind: 'consumable',
    id: 'shop_consumable_vetiver_perfume',
    category: 'consumables',
    craftedItemId: 'vetiver_perfume',
    domainId: 'perfume',
    emoji: '🌾',
    title: {
      ru: 'Парфюм из ветивера',
      en: 'Vetiver perfume',
      de: 'Vetiver-Parfum',
      uk: 'Парфум з ветивера',
      ar: 'عطر فيتيвер',
    },
    priceDobri: 100,
    available: true,
  },
];
