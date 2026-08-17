import type { DomCraftDomain, DomCraftDomainId, PetProjectLink } from './lifeDomain.types';

export const DOM_CRAFT_DOMAINS: DomCraftDomain[] = [
  {
    id: 'cooking',
    emoji: '🍲',
    title: {
      ru: 'Кухня',
      en: 'Cooking',
      de: 'Küche',
      uk: 'Кухня',
      ar: 'طبخ',
    },
    subtitle: {
      ru: 'Еда без waste — рецепты из остатков и сезонного',
      en: 'Low-waste food — leftovers and seasonal recipes',
      de: 'Reste und Saison — ohne Food Waste',
      uk: 'Їжа без waste — рецепти з залишків',
      ar: 'طعام دون هدر — وصفات من البقايا',
    },
    craftHint: {
      ru: 'Задел: скины кухни, апсайклинг упаковки → ресурсы в игре',
      en: 'Seed: kitchen skins, packaging upcycle → in-game resources',
      de: 'Samen: Küchen-Skins, Verpackungs-Upcycling',
      uk: 'Задел: скіни кухні, апсайклинг упаковки',
      ar: 'بذرة: مظهر المطبخ وإعادة تدوير التغليف',
    },
    status: 'seed',
    shopCategories: ['interior'],
  },
  {
    id: 'gardening',
    emoji: '🌿',
    title: {
      ru: 'Сад',
      en: 'Gardening',
      de: 'Garten',
      uk: 'Сад',
      ar: 'حديقة',
    },
    subtitle: {
      ru: 'Комнатные растения, компост, микрозелень',
      en: 'Houseplants, compost, microgreens',
      de: 'Zimmerpflanzen, Kompost, Mikrogrün',
      uk: 'Кімнатні рослини, компост',
      ar: 'نباتات منزلية وسماد',
    },
    craftHint: {
      ru: 'Задел: декор интерьера, полив → daily / creature care',
      en: 'Seed: interior decor, watering → daily & creature care',
      de: 'Samen: Interieur-Deko, Gießen → Daily',
      uk: 'Задел: декор інтер’єру, полив',
      ar: 'بذرة: ديكور داخلي وري',
    },
    status: 'active',
    shopCategories: ['interior'],
  },
  {
    id: 'perfume',
    emoji: '🌸',
    title: {
      ru: 'Парфюмерия',
      en: 'Perfume',
      de: 'Parfum',
      uk: 'Парфумерія',
      ar: 'عطور',
    },
    subtitle: {
      ru: 'Натуральные ароматы, саше, масла',
      en: 'Natural scents, sachets, oils',
      de: 'Natürliche Düfte, Säckchen, Öle',
      uk: 'Натуральні аромати, масла',
      ar: 'روائح طبيعية وزيوت',
    },
    craftHint: {
      ru: 'Задел: аксессуары, aura / buff cosmetics',
      en: 'Seed: wearables, aura & buff cosmetics',
      de: 'Samen: Accessoires, Aura-Buffs',
      uk: 'Задел: аксесуари, aura cosmetics',
      ar: 'بذرة: إكسسوارات وهالة',
    },
    status: 'active',
    shopCategories: ['wearables', 'consumables'],
  },
  {
    id: 'atelier',
    emoji: '🧵',
    title: {
      ru: 'Ателье',
      en: 'Atelier',
      de: 'Atelier',
      uk: 'Ательє',
      ar: 'ورشة',
    },
    subtitle: {
      ru: 'Шитьё, ремонт, апсайклинг ткани',
      en: 'Sewing, repair, fabric upcycling',
      de: 'Nähen, Reparatur, Stoff-Upcycling',
      uk: 'Шиття, ремонт, апсайклинг тканини',
      ar: 'خياطة وإصلاح وإعادة تدوير',
    },
    craftHint: {
      ru: 'Задел: одежда для аватара + предметы интерьера',
      en: 'Seed: avatar outfits + interior textiles',
      de: 'Samen: Avatar-Outfits + Textilien',
      uk: 'Задел: одяг аватара + текстиль',
      ar: 'بذرة: ملابس أفاتار ومنسوجات',
    },
    status: 'seed',
    shopCategories: ['interior', 'wearables'],
  },
];

export const PET_PROJECT_LINKS: PetProjectLink[] = [
  {
    id: 'link_cooking_loop',
    slug: 'earthity-kitchen',
    domainId: 'cooking',
    mergeTarget: 'dom_craft',
    title: {
      ru: 'Кухонный цикл',
      en: 'Kitchen Loop',
      de: 'Kitchen Loop',
      uk: 'Кухонний цикл',
      ar: 'Kitchen Loop',
    },
    mergeNote: {
      ru: 'Отдельный прототип рецептов → домашние квесты + крафт consumables',
      en: 'Recipe prototype → home quests + craft consumables',
      de: 'Rezept-Prototyp → Heimquests + Craft',
      uk: 'Прототип рецептів → домашні квести + крафт',
      ar: 'نموذج وصفات → مهام منزلية',
    },
    status: 'seed',
  },
  {
    id: 'link_garden_pet',
    slug: 'earthity-garden',
    domainId: 'gardening',
    mergeTarget: 'inventory_upcycle',
    title: {
      ru: 'Green Thumb',
      en: 'Green Thumb',
      de: 'Green Thumb',
      uk: 'Green Thumb',
      ar: 'Green Thumb',
    },
    mergeNote: {
      ru: 'Трекер полива → daily water_flowers + shop interior',
      en: 'Watering tracker → daily water_flowers + interior shop',
      de: 'Gieß-Tracker → Daily + Interieur-Shop',
      uk: 'Трекер поливу → daily + shop interior',
      ar: 'متتبع ري → daily + متجر داخلي',
    },
    status: 'seed',
  },
  {
    id: 'link_scent_lab',
    slug: 'earthity-scent',
    domainId: 'perfume',
    mergeTarget: 'shop_catalog',
    title: {
      ru: 'Scent Lab',
      en: 'Scent Lab',
      de: 'Scent Lab',
      uk: 'Scent Lab',
      ar: 'Scent Lab',
    },
    mergeNote: {
      ru: 'Смешивание нот → wearables + временные buffs',
      en: 'Note blending → wearables + timed buffs',
      de: 'Noten mischen → Wearables + Buffs',
      uk: 'Змішування нот → wearables + buffs',
      ar: 'مزج نوتات → إكسسوارات',
    },
    status: 'seed',
  },
  {
    id: 'link_stitch_room',
    slug: 'earthity-atelier',
    domainId: 'atelier',
    mergeTarget: 'dom_craft',
    title: {
      ru: 'Stitch Room',
      en: 'Stitch Room',
      de: 'Stitch Room',
      uk: 'Stitch Room',
      ar: 'Stitch Room',
    },
    mergeNote: {
      ru: 'Паттерны одежды → avatar skins + mosaic craft chain',
      en: 'Garment patterns → avatar skins + mosaic craft',
      de: 'Schnittmuster → Avatar-Skins + Mosaik-Craft',
      uk: 'Патерни одягу → skins + mosaic craft',
      ar: 'أنماط ملابس → skins + craft',
    },
    status: 'seed',
  },
];

export function getDomCraftDomain(id: DomCraftDomainId): DomCraftDomain | undefined {
  return DOM_CRAFT_DOMAINS.find((d) => d.id === id);
}

export function getPetProjectsForDomain(domainId: DomCraftDomainId): PetProjectLink[] {
  return PET_PROJECT_LINKS.filter((p) => p.domainId === domainId);
}
