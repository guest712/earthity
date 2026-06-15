import type { TrashId } from '../../lib/shared/types';

export const SORT_TRASH_ITEM_COUNT = 6;

export const TRASH_SORT_KINDS: TrashId[] = ['plastic', 'glass', 'paper', 'bio'];

export type SortTrashPiece = {
  id: string;
  kind: TrashId;
};

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Random litter pieces for one sort round (at least one item per kind when count allows). */
export function buildSortTrashRound(count: number = SORT_TRASH_ITEM_COUNT): SortTrashPiece[] {
  const pool: TrashId[] = [...TRASH_SORT_KINDS];
  while (pool.length < count) {
    pool.push(TRASH_SORT_KINDS[Math.floor(Math.random() * TRASH_SORT_KINDS.length)]);
  }
  return shuffle(pool.slice(0, count)).map((kind, index) => ({
    id: `piece-${index}-${kind}`,
    kind,
  }));
}
