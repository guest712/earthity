import type { ShopResourceListing } from './shop.types';

export const SHOP_RESOURCE_LISTINGS: ShopResourceListing[] = [
  {
    kind: 'resource',
    id: 'shop_resource_glue',
    category: 'resources',
    resourceId: 'glue',
    emoji: '🧴',
    title: {
      ru: 'Клей',
      en: 'Glue',
      de: 'Kleber',
      uk: 'Клей',
      ar: 'غراء',
    },
    description: {
      ru: 'Для папье-маше и будущих рецептов на верстаке.',
      en: 'For papier-mâché and future workbench recipes.',
      de: 'Für Pappmaché und künftige Werkbank-Rezepte.',
      uk: 'Для пап\'є-маше та майбутніх рецептів на верстаку.',
      ar: 'لورق المعجون ووصفات طاولة العمل لاحقًا.',
    },
    priceDobri: 30,
    available: true,
  },
];

export const SHOP_GLUE_PRICE_DOBRI = 30;
