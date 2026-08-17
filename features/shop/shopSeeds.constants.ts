import type { ShopSeedListing } from './shop.types';
import {
  GARDEN_SEED_PACK_PRICE_DOBRI,
  GARDEN_SEED_PACK_SIZE,
} from '../garden/garden.constants';
import { ROSE_HARVEST_YIELD } from '../perfume/perfume.constants';

export const SHOP_SEED_LISTINGS: ShopSeedListing[] = [
  {
    kind: 'seed',
    id: 'shop_seed_carrot',
    category: 'resources',
    seedId: 'carrot',
    packSize: GARDEN_SEED_PACK_SIZE,
    emoji: '🥕',
    title: {
      ru: 'Семена моркови',
      en: 'Carrot seeds',
      de: 'Karottensamen',
      uk: 'Насіння моркви',
      ar: 'بذور جزر',
    },
    description: {
      ru: `${GARDEN_SEED_PACK_SIZE} шт. — грядка или горшок, ~24 ч с поливом.`,
      en: `${GARDEN_SEED_PACK_SIZE} seeds — bed or pot, ~24 h with watering.`,
      de: `${GARDEN_SEED_PACK_SIZE} Samen — Beet oder Topf, ~24 h mit Gießen.`,
      uk: `${GARDEN_SEED_PACK_SIZE} шт. — грядка або горщик, ~24 год з поливом.`,
      ar: `${GARDEN_SEED_PACK_SIZE} بذور — سرير أو إناء، ~24 ساعة مع الري.`,
    },
    priceDobri: GARDEN_SEED_PACK_PRICE_DOBRI,
    available: true,
  },
  {
    kind: 'seed',
    id: 'shop_seed_radish',
    category: 'resources',
    seedId: 'radish',
    packSize: GARDEN_SEED_PACK_SIZE,
    emoji: '🥬',
    title: {
      ru: 'Семена редиски',
      en: 'Radish seeds',
      de: 'Rettichsamen',
      uk: 'Насіння редиски',
      ar: 'بذور فجل',
    },
    description: {
      ru: `${GARDEN_SEED_PACK_SIZE} шт. — быстрый урожай ~12 ч.`,
      en: `${GARDEN_SEED_PACK_SIZE} seeds — fast crop ~12 h.`,
      de: `${GARDEN_SEED_PACK_SIZE} Samen — schnelle Ernte ~12 h.`,
      uk: `${GARDEN_SEED_PACK_SIZE} шт. — швидкий урожай ~12 год.`,
      ar: `${GARDEN_SEED_PACK_SIZE} بذور — محصول سريع ~12 ساعة.`,
    },
    priceDobri: GARDEN_SEED_PACK_PRICE_DOBRI,
    available: true,
  },
  {
    kind: 'seed',
    id: 'shop_seed_rose',
    category: 'resources',
    seedId: 'rose',
    packSize: GARDEN_SEED_PACK_SIZE,
    emoji: '🌹',
    title: {
      ru: 'Луковицы розы',
      en: 'Rose bulbs',
      de: 'Rosenzwiebeln',
      uk: 'Цибулини троянд',
      ar: 'بصيلات ورد',
    },
    description: {
      ru: `${GARDEN_SEED_PACK_SIZE} шт. — ~10 мин, урожай ${ROSE_HARVEST_YIELD} роз.`,
      en: `${GARDEN_SEED_PACK_SIZE} bulbs — ~10 min, yields ${ROSE_HARVEST_YIELD} roses.`,
      de: `${GARDEN_SEED_PACK_SIZE} Zwiebeln — ~10 Min, ${ROSE_HARVEST_YIELD} Rosen.`,
      uk: `${GARDEN_SEED_PACK_SIZE} шт. — ~10 хв, врожай ${ROSE_HARVEST_YIELD} троянд.`,
      ar: `${GARDEN_SEED_PACK_SIZE} بصيلات — ~10 د، ${ROSE_HARVEST_YIELD} ورد.`,
    },
    priceDobri: GARDEN_SEED_PACK_PRICE_DOBRI,
    available: true,
  },
];
