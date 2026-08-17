import type { DomCraftDomainId } from '../lifeDomains/lifeDomain.types';
import type { CraftedItemId } from '../../lib/shared/types';

/** Craftable items surfaced in Dom → Мастерские per domain. */
export const DOM_CRAFT_ITEMS_BY_DOMAIN: Partial<Record<DomCraftDomainId, CraftedItemId[]>> = {
  gardening: ['flowerpot', 'earth_planter', 'yard_gate', 'compost_bin', 'papier_vase'],
  perfume: ['perfume_table', 'vetiver_perfume'],
  atelier: ['papier_mache', 'paper_lantern', 'papier_mask', 'crate'],
};

export function getDomCraftItemsForDomain(domainId: DomCraftDomainId): CraftedItemId[] {
  return DOM_CRAFT_ITEMS_BY_DOMAIN[domainId] ?? [];
}
