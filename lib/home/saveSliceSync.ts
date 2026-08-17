/**
 * Decide whether a save snapshot should replace a debounced in-memory slice
 * (home room, garden, perfume). Inventory and other writers emit snapshots
 * that still carry the last disk value of this slice — those must not clobber
 * unsaved local edits. A DEV reset or cloud reconcile changes the slice
 * itself and must win, including over a flush already queued.
 */
export function shouldApplyExternalSaveSlice<T>(args: {
  incoming: T;
  pending: T | null;
  confirmed: T | null;
  same: (a: T, b: T) => boolean;
}): 'ignore' | 'ack-pending' | 'apply' {
  const { incoming, pending, confirmed, same } = args;
  if (pending) {
    if (same(incoming, pending)) return 'ack-pending';
    if (confirmed && same(incoming, confirmed)) return 'ignore';
    return 'apply';
  }
  if (confirmed && same(incoming, confirmed)) return 'ignore';
  return 'apply';
}

export function sameJsonSlice<T>(a: T, b: T): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
