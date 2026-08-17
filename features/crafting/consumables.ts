import {
  RARE_CREATURE_SPAWN_CHANCE_BASE,
  RARE_CREATURE_SPAWN_CHANCE_VETIVER_BUFF,
} from '../creatures/rareSpawn.constants';
import type { ActiveBuffsSave, ConsumableBuffKind, CraftedItemId } from '../../lib/shared/types';

export const CONSUMABLE_BUFF_DURATION_MS = 15 * 60 * 1000;

export const CONSUMABLE_ITEM_IDS: ConsumableBuffKind[] = [
  'galleys_tail',
  'flora_drone',
  'vetiver_perfume',
];

export function isConsumableItem(id: CraftedItemId): id is ConsumableBuffKind {
  return (CONSUMABLE_ITEM_IDS as readonly string[]).includes(id);
}

export function purgeExpiredBuffs(
  buffs: ActiveBuffsSave,
  now = Date.now()
): ActiveBuffsSave {
  const out: ActiveBuffsSave = {};
  for (const kind of CONSUMABLE_ITEM_IDS) {
    const expiresAt = buffs[kind];
    if (expiresAt != null && expiresAt > now) {
      out[kind] = expiresAt;
    }
  }
  return out;
}

export function isBuffActive(
  buffs: ActiveBuffsSave,
  kind: ConsumableBuffKind,
  now = Date.now()
): boolean {
  const expiresAt = buffs[kind];
  return expiresAt != null && expiresAt > now;
}

export function getBuffRemainingMs(
  buffs: ActiveBuffsSave,
  kind: ConsumableBuffKind,
  now = Date.now()
): number {
  const expiresAt = buffs[kind];
  if (expiresAt == null) return 0;
  return Math.max(0, expiresAt - now);
}

export function formatBuffRemainingLabel(remainingMs: number): string {
  if (remainingMs <= 0) return '0:00';
  const totalSec = Math.ceil(remainingMs / 1000);
  const minutes = Math.floor(totalSec / 60);
  const seconds = totalSec % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function getActiveBuffKinds(
  buffs: ActiveBuffsSave,
  now = Date.now()
): ConsumableBuffKind[] {
  return CONSUMABLE_ITEM_IDS.filter((kind) => isBuffActive(buffs, kind, now));
}

export function activateConsumableBuff(
  buffs: ActiveBuffsSave,
  kind: ConsumableBuffKind,
  now = Date.now()
): ActiveBuffsSave {
  return {
    ...purgeExpiredBuffs(buffs, now),
    [kind]: now + CONSUMABLE_BUFF_DURATION_MS,
  };
}

export function isResourceDistanceBypassed(
  buffs: ActiveBuffsSave,
  devBypass: boolean,
  now = Date.now()
): boolean {
  return devBypass || isBuffActive(buffs, 'galleys_tail', now);
}

export function isCreatureCareDistanceBypassed(
  buffs: ActiveBuffsSave,
  devBypass: boolean,
  now = Date.now()
): boolean {
  return devBypass || isBuffActive(buffs, 'flora_drone', now);
}

export function isVetiverRareSpawnBuffActive(
  buffs: ActiveBuffsSave,
  now = Date.now()
): boolean {
  return isBuffActive(buffs, 'vetiver_perfume', now);
}

/** Effective chance for map rare-creature pick & story rolls. */
export function getRareCreatureSpawnChance(buffs: ActiveBuffsSave, now = Date.now()): number {
  if (isVetiverRareSpawnBuffActive(buffs, now)) {
    return RARE_CREATURE_SPAWN_CHANCE_VETIVER_BUFF;
  }
  return RARE_CREATURE_SPAWN_CHANCE_BASE;
}

/** Story quest base chance → buffed target when vetiver is active. */
export function resolveStorySpawnChance(
  baseChance: number,
  buffs: ActiveBuffsSave,
  now = Date.now()
): number {
  if (isVetiverRareSpawnBuffActive(buffs, now)) {
    return RARE_CREATURE_SPAWN_CHANCE_VETIVER_BUFF;
  }
  return baseChance;
}
