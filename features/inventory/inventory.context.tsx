import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  activateConsumableBuff,
  getBuffRemainingMs,
  isBuffActive,
  isConsumableItem,
  purgeExpiredBuffs,
} from '../crafting/consumables';
import { loadSave, updateSave } from '../../lib/storage/storage';
import type { ActiveBuffsSave, ConsumableBuffKind, CraftedItemId, DropId, TrashId } from '../../lib/shared/types';
import type { Resources } from '../resources/resource.types';
import {
  MAX_WATER,
  MAX_FEED,
  MAX_TRASH_PER_TYPE,
  MAX_BIO,
} from '../resources/resource.constants';
import type {
  InventoryApi,
  InventoryCrafted,
  InventoryDrops,
} from './inventory.types';

const EMPTY_RESOURCES: Resources = {
  water: MAX_WATER,
  feed: 0,
  trash: { plastic: 0, glass: 0, paper: 0, bio: 0 },
};

const InventoryContext = createContext<InventoryApi | undefined>(undefined);

export function InventoryProvider({ children }: { children: React.ReactNode }) {
  const [resources, setResources] = useState<Resources>(EMPTY_RESOURCES);
  const [drops, setDrops] = useState<InventoryDrops>({});
  const [crafted, setCrafted] = useState<InventoryCrafted>({});
  const [activeBuffs, setActiveBuffs] = useState<ActiveBuffsSave>({});
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const save = await loadSave();
        if (cancelled) return;
        setResources(save.resources);
        setDrops(save.drops ?? {});
        setCrafted(save.crafted ?? {});
        setActiveBuffs(purgeExpiredBuffs(save.activeBuffs ?? {}));
      } catch (e) {
        console.warn('Inventory load error', e);
      } finally {
        if (!cancelled) setIsHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const persistResources = useCallback((next: Resources) => {
    void updateSave({ resources: next });
  }, []);

  const persistDrops = useCallback((next: InventoryDrops) => {
    void updateSave({ drops: next });
  }, []);

  const persistCrafted = useCallback((next: InventoryCrafted) => {
    void updateSave({ crafted: next });
  }, []);

  const persistActiveBuffs = useCallback((next: ActiveBuffsSave) => {
    void updateSave({ activeBuffs: next });
  }, []);

  const addDrop = useCallback(
    (id: DropId, amount = 1) => {
      setDrops((prev) => {
        const next: InventoryDrops = { ...prev, [id]: (prev[id] ?? 0) + amount };
        persistDrops(next);
        return next;
      });
    },
    [persistDrops]
  );

  const consumeFeed = useCallback(
    (amount = 1) => {
      setResources((prev) => {
        const next: Resources = { ...prev, feed: Math.max(0, prev.feed - amount) };
        persistResources(next);
        return next;
      });
    },
    [persistResources]
  );

  const consumeWater = useCallback(
    (amount = 1) => {
      setResources((prev) => {
        const next: Resources = { ...prev, water: Math.max(0, prev.water - amount) };
        persistResources(next);
        return next;
      });
    },
    [persistResources]
  );

  const addFeed = useCallback(
    (amount: number) => {
      setResources((prev) => {
        const next: Resources = {
          ...prev,
          feed: Math.min(MAX_FEED, prev.feed + amount),
        };
        persistResources(next);
        return next;
      });
    },
    [persistResources]
  );

  const addWater = useCallback(
    (amount: number) => {
      setResources((prev) => {
        const next: Resources = {
          ...prev,
          water: Math.min(MAX_WATER, prev.water + amount),
        };
        persistResources(next);
        return next;
      });
    },
    [persistResources]
  );

  const addTrash = useCallback(
    (type: TrashId, amount: number) => {
      setResources((prev) => {
        const cap = type === 'bio' ? MAX_BIO : MAX_TRASH_PER_TYPE;
        const next: Resources = {
          ...prev,
          trash: {
            ...prev.trash,
            [type]: Math.min(cap, prev.trash[type] + amount),
          },
        };
        persistResources(next);
        return next;
      });
    },
    [persistResources]
  );

  const refillWater = useCallback(() => {
    setResources((prev) => {
      const next: Resources = { ...prev, water: MAX_WATER };
      persistResources(next);
      return next;
    });
  }, [persistResources]);

  const setTrash = useCallback(
    (nextTrash: Resources['trash']) => {
      setResources((prev) => {
        const next: Resources = { ...prev, trash: { ...nextTrash } };
        persistResources(next);
        return next;
      });
    },
    [persistResources]
  );

  const consumeCrafted = useCallback(
    (id: CraftedItemId, amount = 1) => {
      let consumed = false;
      setCrafted((prev) => {
        const have = prev[id] ?? 0;
        if (have < amount) return prev;
        consumed = true;
        const nextCount = have - amount;
        const next: InventoryCrafted = { ...prev };
        if (nextCount <= 0) {
          delete next[id];
        } else {
          next[id] = nextCount;
        }
        persistCrafted(next);
        return next;
      });
      return consumed;
    },
    [persistCrafted]
  );

  const activateConsumable = useCallback(
    (id: CraftedItemId) => {
      if (!isConsumableItem(id)) {
        return { ok: false as const, reason: 'not_consumable' as const };
      }
      const have = crafted[id] ?? 0;
      if (have <= 0) {
        return { ok: false as const, reason: 'not_owned' as const };
      }
      if (isBuffActive(activeBuffs, id)) {
        return { ok: false as const, reason: 'already_active' as const };
      }
      const nextCrafted: InventoryCrafted = { ...crafted };
      const nextCount = have - 1;
      if (nextCount <= 0) {
        delete nextCrafted[id];
      } else {
        nextCrafted[id] = nextCount;
      }
      const nextBuffs = activateConsumableBuff(activeBuffs, id);
      setCrafted(nextCrafted);
      setActiveBuffs(nextBuffs);
      persistCrafted(nextCrafted);
      persistActiveBuffs(nextBuffs);
      return { ok: true as const };
    },
    [activeBuffs, crafted, persistActiveBuffs, persistCrafted]
  );

  const checkBuffActive = useCallback(
    (kind: ConsumableBuffKind) => isBuffActive(activeBuffs, kind),
    [activeBuffs]
  );

  const checkBuffRemainingMs = useCallback(
    (kind: ConsumableBuffKind) => getBuffRemainingMs(activeBuffs, kind),
    [activeBuffs]
  );

  useEffect(() => {
    if (!isHydrated) return;
    const id = setInterval(() => {
      setActiveBuffs((prev) => {
        const next = purgeExpiredBuffs(prev);
        if (next === prev || JSON.stringify(next) === JSON.stringify(prev)) {
          return prev;
        }
        persistActiveBuffs(next);
        return next;
      });
    }, 30_000);
    return () => clearInterval(id);
  }, [isHydrated, persistActiveBuffs]);

  const addCrafted = useCallback(
    (id: CraftedItemId, amount = 1) => {
      setCrafted((prev) => {
        const next: InventoryCrafted = {
          ...prev,
          [id]: (prev[id] ?? 0) + amount,
        };
        persistCrafted(next);
        return next;
      });
    },
    [persistCrafted]
  );

  const getDropCount = useCallback(
    (id: DropId) => drops[id] ?? 0,
    [drops]
  );

  const getCraftedCount = useCallback(
    (id: CraftedItemId) => crafted[id] ?? 0,
    [crafted]
  );

  const reload = useCallback(async () => {
    try {
      const save = await loadSave();
      setResources(save.resources);
      setDrops(save.drops ?? {});
      setCrafted(save.crafted ?? {});
      setActiveBuffs(purgeExpiredBuffs(save.activeBuffs ?? {}));
    } catch (e) {
      console.warn('Inventory reload error', e);
    }
  }, []);

  const value = useMemo<InventoryApi>(
    () => ({
      resources,
      drops,
      crafted,
      activeBuffs,
      isHydrated,
      addDrop,
      consumeFeed,
      consumeWater,
      addFeed,
      addWater,
      addTrash,
      setTrash,
      refillWater,
      addCrafted,
      consumeCrafted,
      activateConsumable,
      isBuffActive: checkBuffActive,
      getBuffRemainingMs: checkBuffRemainingMs,
      getDropCount,
      getCraftedCount,
      reload,
    }),
    [
      resources,
      drops,
      crafted,
      activeBuffs,
      isHydrated,
      addDrop,
      consumeFeed,
      consumeWater,
      addFeed,
      addWater,
      addTrash,
      setTrash,
      refillWater,
      addCrafted,
      consumeCrafted,
      activateConsumable,
      checkBuffActive,
      checkBuffRemainingMs,
      getDropCount,
      getCraftedCount,
      reload,
    ]
  );

  return <InventoryContext.Provider value={value}>{children}</InventoryContext.Provider>;
}

export function useInventory(): InventoryApi {
  const ctx = useContext(InventoryContext);
  if (!ctx) {
    throw new Error('useInventory must be used inside InventoryProvider');
  }
  return ctx;
}
