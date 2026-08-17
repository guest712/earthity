import type { Translation } from '../../lib/shared/types';

/** Craft / upcycling hub on the Dom tab — future skin layers. */
export type DomCraftDomainId = 'cooking' | 'gardening' | 'perfume' | 'atelier';

/** Shop catalog tabs. */
export type ShopCatalogCategory = 'avatars' | 'interior' | 'wearables' | 'consumables' | 'resources';

export type LifeDomainStatus = 'seed' | 'active' | 'merged';

/** Where a future pet-project module plugs into Earthity. */
export type PetProjectMergeTarget = 'dom_craft' | 'shop_catalog' | 'inventory_upcycle';

export type DomCraftDomain = {
  id: DomCraftDomainId;
  emoji: string;
  title: Translation;
  subtitle: Translation;
  /** Player-facing hint — future mechanics (skins, recipes, scents). */
  craftHint: Translation;
  status: LifeDomainStatus;
  /** Related shop tabs for cross-navigation later. */
  shopCategories: Exclude<ShopCatalogCategory, 'avatars'>[];
};

/** Satellite experiences / pet-projects that will merge into the core loop. */
export type PetProjectLink = {
  id: string;
  slug: string;
  domainId: DomCraftDomainId;
  mergeTarget: PetProjectMergeTarget;
  title: Translation;
  /** Internal design note — shown lightly in Dom craft hub. */
  mergeNote: Translation;
  status: LifeDomainStatus;
};
