import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  activateConsumableBuff,
  getBuffRemainingMs,
  isBuffActive,
  isConsumableItem,
  purgeExpiredBuffs,
} from '../crafting/consumables';
import { loadSave, updateSave } from '../../lib/storage/storage';
import { onCloudSaveReconciled } from '../../lib/supabase/cloudSave';
import type {
  ActiveBuffsSave,
  ConsumableBuffKind,
  CraftedItemId,
  DropId,
  GardenCropId,
  GardenHarvestSave,
  GardenSeedsSave,
  TrashId,
  UpcycleMaterialId,
  WorkbenchCraftJobSave,
} from '../../lib/shared/types';
import type {
  CommitCraftResult,
  InventoryApi,
  InventoryCrafted,
  InventoryDrops,
  InventoryUpcycleMaterials,
} from './inventory.types';
import type { InventoryGardenHarvest, InventoryGardenSeeds } from './inventory.types';
import {
  activeCraftJobForRecipe,
  collectReadyWorkbenchCraftJobs,
  startWorkbenchCraftJob,
} from '../crafting/timedCraft.logic';
import type { CraftRecipe } from '../crafting/craft.types';
import type { HomeRoomSave } from '../homeRoom/homeRoom.types';
import { countPlacedItem, ROOM_ITEM_DEFS } from '../homeRoom/homeRoomItems';
import {
  applyCraftCost,
  applyMaterialCost,
  checkCraftAtWorkbench,
} from '../../lib/shared/craft-engine';
import type { Resources } from '../resources/resource.types';
import {
  MAX_WATER,
  MAX_FEED,
  MAX_GLUE,
  MAX_FERTILIZER,
  MAX_TRASH_PER_TYPE,
  MAX_BIO,
} from '../resources/resource.constants';
import { collectReadyCompostJobs } from '../garden/compost.logic';
import { MAX_GARDEN_HARVEST, MAX_GARDEN_SEEDS } from '../garden/garden.constants';
import { normalizeHomeGardenSave } from '../garden/garden.logic';
import { collectReadyExtractionJobs, normalizeHomePerfumeSave } from '../perfume/perfume.logic';
import type { InventoryEssentialOils } from './inventory.types';

const EMPTY_RESOURCES: Resources = {
  water: MAX_WATER,
  feed: 0,
  glue: 0,
  fertilizer: 0,
  trash: { plastic: 0, glass: 0, paper: 0, bio: 0 },
};

const InventoryContext = createContext<InventoryApi | undefined>(undefined);

export function InventoryProvider({ children }: { children: React.ReactNode }) {
  const [resources, setResources] = useState<Resources>(EMPTY_RESOURCES);
  const [drops, setDrops] = useState<InventoryDrops>({});
  const [crafted, setCrafted] = useState<InventoryCrafted>({});
  const [upcycleMaterials, setUpcycleMaterialsState] = useState<InventoryUpcycleMaterials>({});
  const [gardenSeeds, setGardenSeedsState] = useState<InventoryGardenSeeds>({});
  const [gardenHarvest, setGardenHarvestState] = useState<InventoryGardenHarvest>({});
  const [essentialOils, setEssentialOilsState] = useState<InventoryEssentialOils>({});
  const [workbenchCraftJobs, setWorkbenchCraftJobsState] = useState<WorkbenchCraftJobSave[]>([]);
  const [activeBuffs, setActiveBuffs] = useState<ActiveBuffsSave>({});
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const save = await loadSave();
        if (cancelled) return;
        const garden = normalizeHomeGardenSave(save.homeGarden);
        const compost = collectReadyCompostJobs(garden, save.resources);
        let resources = save.resources;
        let homeGarden = garden;
        if (compost.collected > 0) {
          homeGarden = compost.garden;
          resources = compost.resources;
        }
        const homePerfume = normalizeHomePerfumeSave(save.homePerfume);
        const extraction = collectReadyExtractionJobs(homePerfume, save.essentialOils ?? {});
        let essentialOilsSave = save.essentialOils ?? {};
        if (extraction.collected > 0 || compost.collected > 0) {
          essentialOilsSave = extraction.essentialOils;
          await updateSave({
            homeGarden,
            resources,
            homePerfume: extraction.home,
            essentialOils: essentialOilsSave,
          });
        }
        const collected = collectReadyWorkbenchCraftJobs(
          save.workbenchCraftJobs ?? [],
          save.crafted ?? {}
        );
        if (collected.completedRecipeIds.length > 0) {
          await updateSave({
            crafted: collected.crafted,
            workbenchCraftJobs: collected.jobs,
          });
        }
        setResources(resources);
        setDrops(save.drops ?? {});
        setCrafted(collected.crafted);
        setUpcycleMaterialsState(save.upcycleMaterials ?? {});
        setGardenSeedsState(save.gardenSeeds ?? {});
        setGardenHarvestState(save.gardenHarvest ?? {});
        setEssentialOilsState(essentialOilsSave);
        setWorkbenchCraftJobsState(collected.jobs);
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

  const persistUpcycleMaterials = useCallback((next: InventoryUpcycleMaterials) => {
    void updateSave({ upcycleMaterials: next });
  }, []);

  const persistGardenSeeds = useCallback((next: InventoryGardenSeeds) => {
    void updateSave({ gardenSeeds: next });
  }, []);

  const persistGardenHarvest = useCallback((next: InventoryGardenHarvest) => {
    void updateSave({ gardenHarvest: next });
  }, []);

  const persistEssentialOils = useCallback((next: InventoryEssentialOils) => {
    void updateSave({ essentialOils: next });
  }, []);

  const persistWorkbenchCraftJobs = useCallback((next: WorkbenchCraftJobSave[]) => {
    void updateSave({ workbenchCraftJobs: next });
  }, []);

  const persistCraftedAndJobs = useCallback(
    (nextCrafted: InventoryCrafted, nextJobs: WorkbenchCraftJobSave[]) => {
      void updateSave({ crafted: nextCrafted, workbenchCraftJobs: nextJobs });
    },
    []
  );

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

  const addGlue = useCallback(
    (amount: number) => {
      setResources((prev) => {
        const next: Resources = {
          ...prev,
          glue: Math.min(MAX_GLUE, prev.glue + amount),
        };
        persistResources(next);
        return next;
      });
    },
    [persistResources]
  );

  const consumeGlue = useCallback(
    (amount = 1) => {
      setResources((prev) => {
        const next: Resources = { ...prev, glue: Math.max(0, prev.glue - amount) };
        persistResources(next);
        return next;
      });
    },
    [persistResources]
  );

  const addFertilizer = useCallback(
    (amount: number) => {
      setResources((prev) => {
        const next: Resources = {
          ...prev,
          fertilizer: Math.min(MAX_FERTILIZER, prev.fertilizer + amount),
        };
        persistResources(next);
        return next;
      });
    },
    [persistResources]
  );

  const consumeFertilizer = useCallback(
    (amount = 1): boolean => {
      let ok = false;
      setResources((prev) => {
        if (prev.fertilizer < amount) return prev;
        ok = true;
        const next: Resources = {
          ...prev,
          fertilizer: Math.max(0, prev.fertilizer - amount),
        };
        persistResources(next);
        return next;
      });
      return ok;
    },
    [persistResources]
  );

  const consumeTrash = useCallback(
    (type: TrashId, amount: number): boolean => {
      let ok = false;
      setResources((prev) => {
        const have = prev.trash[type];
        if (have < amount) return prev;
        ok = true;
        const next: Resources = {
          ...prev,
          trash: {
            ...prev.trash,
            [type]: have - amount,
          },
        };
        persistResources(next);
        return next;
      });
      return ok;
    },
    [persistResources]
  );

  const setResourcesSnapshot = useCallback(
    (next: Resources) => {
      setResources(next);
      persistResources(next);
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

  const setUpcycleMaterials = useCallback(
    (next: InventoryUpcycleMaterials) => {
      setUpcycleMaterialsState(next);
      persistUpcycleMaterials(next);
    },
    [persistUpcycleMaterials]
  );

  const addUpcycleMaterial = useCallback(
    (id: UpcycleMaterialId, amount = 1) => {
      setUpcycleMaterialsState((prev) => {
        const next: InventoryUpcycleMaterials = {
          ...prev,
          [id]: (prev[id] ?? 0) + amount,
        };
        persistUpcycleMaterials(next);
        return next;
      });
    },
    [persistUpcycleMaterials]
  );

  const consumeUpcycleMaterial = useCallback(
    (id: UpcycleMaterialId, amount = 1): boolean => {
      let ok = false;
      setUpcycleMaterialsState((prev) => {
        const have = prev[id] ?? 0;
        if (have < amount) return prev;
        ok = true;
        const next: InventoryUpcycleMaterials = {
          ...prev,
          [id]: have - amount,
        };
        persistUpcycleMaterials(next);
        return next;
      });
      return ok;
    },
    [persistUpcycleMaterials]
  );

  const getDropCount = useCallback(
    (id: DropId) => drops[id] ?? 0,
    [drops]
  );

  const getCraftedCount = useCallback(
    (id: CraftedItemId) => crafted[id] ?? 0,
    [crafted]
  );

  const getUpcycleMaterialCount = useCallback(
    (id: UpcycleMaterialId) => upcycleMaterials[id] ?? 0,
    [upcycleMaterials]
  );

  const consumeGardenSeed = useCallback(
    (id: GardenCropId, amount = 1): boolean => {
      let ok = false;
      setGardenSeedsState((prev) => {
        const have = prev[id] ?? 0;
        if (have < amount) return prev;
        ok = true;
        const next = { ...prev, [id]: have - amount };
        persistGardenSeeds(next);
        return next;
      });
      return ok;
    },
    [persistGardenSeeds]
  );

  const addGardenHarvest = useCallback(
    (id: GardenCropId, amount = 1) => {
      setGardenHarvestState((prev) => {
        const next = {
          ...prev,
          [id]: Math.min(MAX_GARDEN_HARVEST, (prev[id] ?? 0) + amount),
        };
        persistGardenHarvest(next);
        return next;
      });
    },
    [persistGardenHarvest]
  );

  const consumeGardenHarvest = useCallback(
    (id: GardenCropId, amount = 1): boolean => {
      let ok = false;
      setGardenHarvestState((prev) => {
        const have = prev[id] ?? 0;
        if (have < amount) return prev;
        ok = true;
        const next = { ...prev, [id]: have - amount };
        persistGardenHarvest(next);
        return next;
      });
      return ok;
    },
    [persistGardenHarvest]
  );

  const setEssentialOilsSnapshot = useCallback(
    (next: InventoryEssentialOils) => {
      setEssentialOilsState(next);
      persistEssentialOils(next);
    },
    [persistEssentialOils]
  );

  const getEssentialOilCount = useCallback(
    (id: 'rose') => essentialOils[id] ?? 0,
    [essentialOils]
  );

  const getGardenSeedCount = useCallback(
    (id: GardenCropId) => gardenSeeds[id] ?? 0,
    [gardenSeeds]
  );

  const getGardenHarvestCount = useCallback(
    (id: GardenCropId) => gardenHarvest[id] ?? 0,
    [gardenHarvest]
  );

  const syncWorkbenchCraftJobs = useCallback(() => {
    const result = collectReadyWorkbenchCraftJobs(workbenchCraftJobs, crafted);
    if (result.completedRecipeIds.length === 0) return;
    setCrafted(result.crafted);
    setWorkbenchCraftJobsState(result.jobs);
    persistCraftedAndJobs(result.crafted, result.jobs);
  }, [workbenchCraftJobs, crafted, persistCraftedAndJobs]);

  const enqueueWorkbenchCraft = useCallback(
    (recipe: CraftRecipe): boolean => {
      const next = startWorkbenchCraftJob(workbenchCraftJobs, recipe);
      if (!next) return false;
      setWorkbenchCraftJobsState(next);
      persistWorkbenchCraftJobs(next);
      return true;
    },
    [workbenchCraftJobs, persistWorkbenchCraftJobs]
  );

  const commitCraft = useCallback(
    async (recipe: CraftRecipe, room: HomeRoomSave): Promise<CommitCraftResult> => {
      let result: CommitCraftResult = { ok: false, reason: 'save_failed' };

      try {
        const saved = await updateSave((current) => {
          const check = checkCraftAtWorkbench(
            recipe,
            current.resources.trash,
            room,
            current.upcycleMaterials ?? {},
            { water: current.resources.water, glue: current.resources.glue }
          );
          if (!check.ok) {
            result = check;
            return {};
          }

          const placeable =
            recipe.id in ROOM_ITEM_DEFS
              ? ROOM_ITEM_DEFS[recipe.id as keyof typeof ROOM_ITEM_DEFS]
              : null;
          if (
            placeable?.maxPerRoom != null &&
            countPlacedItem(room, placeable.id) + (current.crafted?.[recipe.id] ?? 0) >=
              placeable.maxPerRoom
          ) {
            result = { ok: false, reason: 'max_reached' };
            return {};
          }

          const nextResources: Resources = {
            ...current.resources,
            trash: applyCraftCost(recipe, current.resources.trash),
            water: Math.max(0, current.resources.water - (recipe.waterCost ?? 0)),
            glue: Math.max(0, current.resources.glue - (recipe.glueCost ?? 0)),
          };
          let nextMaterials = applyMaterialCost(recipe, current.upcycleMaterials ?? {});
          if (recipe.producesMaterial) {
            const produced = recipe.yield ?? 1;
            nextMaterials = {
              ...nextMaterials,
              [recipe.producesMaterial]: (nextMaterials[recipe.producesMaterial] ?? 0) + produced,
            };
          }

          if ((recipe.craftDurationMs ?? 0) > 0) {
            if (activeCraftJobForRecipe(current.workbenchCraftJobs ?? [], recipe.id)) {
              result = { ok: false, reason: 'already_in_progress' };
              return {};
            }
            const jobs = startWorkbenchCraftJob(current.workbenchCraftJobs ?? [], recipe);
            if (!jobs) {
              result = { ok: false, reason: 'already_in_progress' };
              return {};
            }
            result = { ok: true, timed: true };
            return {
              resources: nextResources,
              upcycleMaterials: nextMaterials,
              workbenchCraftJobs: jobs,
            };
          }

          result = { ok: true, timed: false };
          return {
            resources: nextResources,
            upcycleMaterials: nextMaterials,
            crafted: recipe.producesMaterial
              ? current.crafted ?? {}
              : {
                  ...(current.crafted ?? {}),
                  [recipe.id]: (current.crafted?.[recipe.id] ?? 0) + (recipe.yield ?? 1),
                },
          };
        });

        if (result.ok) {
          setResources(saved.resources);
          setUpcycleMaterialsState(saved.upcycleMaterials ?? {});
          setCrafted(saved.crafted ?? {});
          setWorkbenchCraftJobsState(saved.workbenchCraftJobs ?? []);
        }
      } catch (error) {
        if (__DEV__) console.warn('Atomic craft save failed', error);
        return { ok: false, reason: 'save_failed' };
      }

      return result;
    },
    []
  );

  useEffect(() => {
    if (!isHydrated || workbenchCraftJobs.length === 0) return;
    syncWorkbenchCraftJobs();
    const id = setInterval(syncWorkbenchCraftJobs, 1000);
    return () => clearInterval(id);
  }, [isHydrated, syncWorkbenchCraftJobs, workbenchCraftJobs.length]);

  const reload = useCallback(async () => {
    try {
      const save = await loadSave();
      const garden = normalizeHomeGardenSave(save.homeGarden);
      const compost = collectReadyCompostJobs(garden, save.resources);
      let resources = save.resources;
      let homeGarden = garden;
      if (compost.collected > 0) {
        homeGarden = compost.garden;
        resources = compost.resources;
      }
      const homePerfume = normalizeHomePerfumeSave(save.homePerfume);
      const extraction = collectReadyExtractionJobs(homePerfume, save.essentialOils ?? {});
      let essentialOilsSave = save.essentialOils ?? {};
      if (extraction.collected > 0 || compost.collected > 0) {
        essentialOilsSave = extraction.essentialOils;
        await updateSave({
          homeGarden,
          resources,
          homePerfume: extraction.home,
          essentialOils: essentialOilsSave,
        });
      }
      const collected = collectReadyWorkbenchCraftJobs(
        save.workbenchCraftJobs ?? [],
        save.crafted ?? {}
      );
      if (collected.completedRecipeIds.length > 0) {
        await updateSave({
          crafted: collected.crafted,
          workbenchCraftJobs: collected.jobs,
        });
      }
      setResources(resources);
      setDrops(save.drops ?? {});
      setCrafted(collected.crafted);
      setUpcycleMaterialsState(save.upcycleMaterials ?? {});
      setGardenSeedsState(save.gardenSeeds ?? {});
      setGardenHarvestState(save.gardenHarvest ?? {});
      setEssentialOilsState(essentialOilsSave);
      setWorkbenchCraftJobsState(collected.jobs);
      setActiveBuffs(purgeExpiredBuffs(save.activeBuffs ?? {}));
    } catch (e) {
      console.warn('Inventory reload error', e);
    }
  }, []);

  useEffect(() => {
    return onCloudSaveReconciled(() => {
      void reload();
    });
  }, [reload]);

  const value = useMemo<InventoryApi>(
    () => ({
      resources,
      drops,
      crafted,
      upcycleMaterials,
      gardenSeeds,
      gardenHarvest,
      essentialOils,
      workbenchCraftJobs,
      activeBuffs,
      isHydrated,
      addDrop,
      consumeFeed,
      consumeWater,
      addFeed,
      addWater,
      addGlue,
      consumeGlue,
      addFertilizer,
      consumeFertilizer,
      consumeTrash,
      setResourcesSnapshot,
      addTrash,
      setTrash,
      refillWater,
      addCrafted,
      consumeCrafted,
      addUpcycleMaterial,
      consumeUpcycleMaterial,
      setUpcycleMaterials,
      enqueueWorkbenchCraft,
      commitCraft,
      syncWorkbenchCraftJobs,
      activateConsumable,
      isBuffActive: checkBuffActive,
      getBuffRemainingMs: checkBuffRemainingMs,
      getDropCount,
      getCraftedCount,
      getUpcycleMaterialCount,
      consumeGardenSeed,
      addGardenHarvest,
      consumeGardenHarvest,
      getGardenSeedCount,
      getGardenHarvestCount,
      setEssentialOilsSnapshot,
      getEssentialOilCount,
      reload,
    }),
    [
      resources,
      drops,
      crafted,
      upcycleMaterials,
      gardenSeeds,
      gardenHarvest,
      essentialOils,
      workbenchCraftJobs,
      activeBuffs,
      isHydrated,
      addDrop,
      consumeFeed,
      consumeWater,
      addFeed,
      addWater,
      addGlue,
      consumeGlue,
      addFertilizer,
      consumeFertilizer,
      consumeTrash,
      setResourcesSnapshot,
      addTrash,
      setTrash,
      refillWater,
      addCrafted,
      consumeCrafted,
      addUpcycleMaterial,
      consumeUpcycleMaterial,
      setUpcycleMaterials,
      enqueueWorkbenchCraft,
      commitCraft,
      syncWorkbenchCraftJobs,
      activateConsumable,
      checkBuffActive,
      checkBuffRemainingMs,
      getDropCount,
      getCraftedCount,
      getUpcycleMaterialCount,
      consumeGardenSeed,
      addGardenHarvest,
      consumeGardenHarvest,
      getGardenSeedCount,
      getGardenHarvestCount,
      setEssentialOilsSnapshot,
      getEssentialOilCount,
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
