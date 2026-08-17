import { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { Alert } from '../../lib/ui/appAlert';

import { CRAFT_RECIPES } from '../../features/crafting/craft.constants';
import { isConsumableItem } from '../../features/crafting/consumables';
import type { CraftRecipe } from '../../features/crafting/craft.types';
import {
  activeCraftJobForRecipe,
  craftJobRemainingMs,
  formatCraftRemaining,
} from '../../features/crafting/timedCraft.logic';
import {
  canCraftItemAtWorkbench,
  countPlacedItem,
  hasWorkbenchInRoom,
  requiresWorkbenchForCraft,
  ROOM_ITEM_DEFS,
} from '../../features/homeRoom/homeRoomItems';
import { useHomeRoomState } from '../../features/homeRoom/homeRoom.context';
import { useDailyQuests } from '../../features/dailyQuests/dailyQuests.context';
import { useInventory } from '../../features/inventory/inventory.context';
import { formatTemplate } from '../../lib/i18n/formatTemplate';
import { pickTranslation } from '../../lib/i18n/pickTranslation';
import {
  checkCraftAtWorkbench,
  materialLabelKey,
} from '../../lib/shared/craft-engine';
import type {
  CraftedItemId,
  LanguageCode,
  TrashId,
  UpcycleMaterialId,
} from '../../lib/shared/types';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';

type CraftFilter = 'all' | 'material' | 'decor' | 'consumable';

const CRAFT_FILTERS: readonly CraftFilter[] = ['all', 'material', 'decor', 'consumable'];

type Props = {
  t: LocaleStrings;
  lang: LanguageCode;
  /** When set, only these recipe ids are listed (Dom domain filter). */
  recipeIds?: CraftedItemId[];
  compact?: boolean;
  onCrafted?: (id: CraftedItemId) => void;
};

export default function DomWorkbenchCraftPanel({
  t,
  lang,
  recipeIds,
  compact = false,
  onCrafted,
}: Props) {
  const { room } = useHomeRoomState();
  const {
    resources,
    crafted,
    upcycleMaterials,
    workbenchCraftJobs,
    commitCraft,
    activateConsumable,
    isBuffActive,
  } = useInventory();
  const { increment: incrementDaily } = useDailyQuests();
  const [craftFilter, setCraftFilter] = useState<CraftFilter>('all');
  const [now, setNow] = useState(() => Date.now());
  const [craftingRecipeId, setCraftingRecipeId] = useState<CraftedItemId | null>(null);

  useEffect(() => {
    if (workbenchCraftJobs.length === 0) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [workbenchCraftJobs.length]);

  const workbenchReady = hasWorkbenchInRoom(room);

  const trashLabel = useMemo<Record<TrashId, string>>(
    () => ({
      plastic: t.craftMissingPlastic,
      glass: t.craftMissingGlass,
      paper: t.craftMissingPaper,
      bio: t.craftMissingBio,
    }),
    [t]
  );

  const materialLabel = (id: UpcycleMaterialId) => {
    const key = materialLabelKey(id);
    return t[key];
  };

  const recipes = useMemo(() => {
    let list = CRAFT_RECIPES.filter((recipe) => canCraftItemAtWorkbench(recipe.id));
    if (recipeIds?.length) {
      const allowed = new Set(recipeIds);
      list = list.filter((r) => allowed.has(r.id));
    } else if (craftFilter === 'material') {
      list = list.filter((r) => r.category === 'material');
    } else if (craftFilter === 'decor') {
      list = list.filter((r) => r.category === 'decor' || r.category === 'bootstrap');
    } else if (craftFilter === 'consumable') {
      list = list.filter((r) => r.category === 'consumable');
    }
    return list;
  }, [craftFilter, recipeIds]);
  const panelNeedsWorkbench =
    recipeIds == null ||
    recipeIds.some((id) => {
      const recipe = CRAFT_RECIPES.find((candidate) => candidate.id === id);
      return recipe ? requiresWorkbenchForCraft(recipe.id) : false;
    });

  const handleUseConsumable = (recipe: CraftRecipe) => {
    const result = activateConsumable(recipe.id);
    if (result.ok) {
      Alert.alert(t.consumableActivated);
      return;
    }
    if (result.reason === 'already_active') {
      Alert.alert(t.consumableAlreadyActive);
    } else if (result.reason === 'not_owned') {
      Alert.alert(t.consumableNotOwned);
    }
  };

  const handleCraft = async (recipe: CraftRecipe) => {
    const placeableDef =
      recipe.id in ROOM_ITEM_DEFS
        ? ROOM_ITEM_DEFS[recipe.id as keyof typeof ROOM_ITEM_DEFS]
        : null;
    if (
      placeableDef?.maxPerRoom != null &&
      countPlacedItem(room, placeableDef.id) + (crafted[recipe.id] ?? 0) >=
        placeableDef.maxPerRoom
    ) {
      Alert.alert(t.domMiniRoomItemMax);
      return;
    }

    setCraftingRecipeId(recipe.id);
    const result = await commitCraft(recipe, room);
    setCraftingRecipeId(null);
    if (!result.ok) {
      if (result.reason === 'no_workbench') {
        Alert.alert(t.craftNeedWorkbench, t.craftNeedWorkbenchHint);
        return;
      }
      if (result.reason === 'not_enough_water' || result.reason === 'not_enough_glue') {
        Alert.alert(t.craftNotEnough);
        return;
      }
      if (result.reason === 'missing_material') {
        Alert.alert(
          t.craftNotEnoughMaterial,
          `${materialLabel(result.material)} ${result.have}/${result.need}`
        );
        return;
      }
      if (result.reason === 'already_in_progress') {
        Alert.alert(t.craftAlreadyInProgress);
        return;
      }
      if (result.reason === 'max_reached') {
        Alert.alert(t.domMiniRoomItemMax);
        return;
      }
      if (result.reason === 'save_failed') {
        Alert.alert(t.craftSaveFailed);
        return;
      }
      Alert.alert(t.craftNotEnough);
      return;
    }

    if (result.timed) {
      incrementDaily('do_crafts', 1);
      Alert.alert(
        formatTemplate(t.craftTimedStarted, {
          name: pickTranslation(lang, recipe.label),
          time: formatCraftRemaining(recipe.craftDurationMs ?? 0),
        })
      );
      return;
    }

    incrementDaily('do_crafts', 1);
    onCrafted?.(recipe.id);
    if (!(recipe.id in ROOM_ITEM_DEFS)) {
      Alert.alert(
        formatTemplate(t.craftSuccess, {
          name: pickTranslation(lang, recipe.label),
        })
      );
    }
  };

  const papierCount = upcycleMaterials.papier_mache ?? 0;

  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      {!workbenchReady && panelNeedsWorkbench ? (
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>{t.craftNeedWorkbench}</Text>
          <Text style={styles.bannerBody}>{t.craftNeedWorkbenchHint}</Text>
        </View>
      ) : workbenchReady ? (
        <Text style={styles.readyHint}>
          {formatTemplate(t.craftAtWorkbenchReady, {})} · {t.craftMaterialPapierMache} ×{papierCount}
        </Text>
      ) : null}

      {!recipeIds?.length ? (
        <View style={styles.filterRow}>
          {CRAFT_FILTERS.map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.filterChip, craftFilter === f && styles.filterChipActive]}
              onPress={() => setCraftFilter(f)}
            >
              <Text style={[styles.filterText, craftFilter === f && styles.filterTextActive]}>
                {f === 'all'
                  ? t.craftFilterAll
                  : f === 'material'
                    ? t.craftUpcycleTab
                    : f === 'decor'
                      ? t.craftFilterDecor
                      : t.craftFilterConsumable}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      <ScrollView
        style={compact ? styles.listCompact : styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
      >
        {recipes.map((recipe) => {
            const owned = recipe.producesMaterial
              ? upcycleMaterials[recipe.producesMaterial] ?? 0
              : crafted[recipe.id] ?? 0;
            const check = checkCraftAtWorkbench(recipe, resources.trash, room, upcycleMaterials, {
              water: resources.water,
              glue: resources.glue,
            });
            const activeJob = activeCraftJobForRecipe(workbenchCraftJobs, recipe.id, now);
            const placeableDef =
              recipe.id in ROOM_ITEM_DEFS
                ? ROOM_ITEM_DEFS[recipe.id as keyof typeof ROOM_ITEM_DEFS]
                : null;
            const atPlacementLimit =
              placeableDef?.maxPerRoom != null &&
              countPlacedItem(room, placeableDef.id) + owned >= placeableDef.maxPerRoom;
            const commitInProgress = craftingRecipeId === recipe.id;
            const affordable = check.ok && !activeJob && !atPlacementLimit && !commitInProgress;
            const blockedByBench = !check.ok && check.reason === 'no_workbench';
            const timedInProgress = Boolean(activeJob);
            const itemId = recipe.id;
            const consumable = isConsumableItem(itemId);
            let buffActive = false;
            if (consumable) {
              buffActive = isBuffActive(itemId);
            }

            return (
              <View
                key={recipe.id}
                style={[
                  styles.card,
                  affordable ? styles.cardOk : styles.cardLocked,
                  blockedByBench && styles.cardBlocked,
                ]}
              >
                <View style={styles.cardTop}>
                  <Text style={styles.emoji}>{recipe.emoji}</Text>
                  <View style={styles.cardInfo}>
                    <Text style={styles.cardTitle}>
                      {pickTranslation(lang, recipe.label)}{' '}
                      {owned > 0 ? <Text style={styles.owned}>×{owned}</Text> : null}
                    </Text>
                    <Text style={styles.cardDesc}>{pickTranslation(lang, recipe.description)}</Text>
                  </View>
                </View>

                {(recipe.materialCost?.length || recipe.cost.length || recipe.waterCost || recipe.glueCost) ? (
                  <>
                    <Text style={styles.costHeader}>{t.craftCostHeader}</Text>
                    <View style={styles.costRow}>
                      {recipe.materialCost?.map((c) => {
                        const have = upcycleMaterials[c.type] ?? 0;
                        const enough = have >= c.amount;
                        return (
                          <Text
                            key={c.type}
                            style={[styles.costChip, enough ? styles.costChipOk : styles.costChipBad]}
                          >
                            {materialLabel(c.type)} {have}/{c.amount}
                          </Text>
                        );
                      })}
                      {recipe.cost.map((c) => {
                        const have = resources.trash[c.type];
                        const enough = have >= c.amount;
                        return (
                          <Text
                            key={c.type}
                            style={[styles.costChip, enough ? styles.costChipOk : styles.costChipBad]}
                          >
                            {trashLabel[c.type]} {have}/{c.amount}
                          </Text>
                        );
                      })}
                      {recipe.waterCost ? (
                        <Text
                          style={[
                            styles.costChip,
                            resources.water >= recipe.waterCost ? styles.costChipOk : styles.costChipBad,
                          ]}
                        >
                          {t.craftMissingWater} {resources.water}/{recipe.waterCost}
                        </Text>
                      ) : null}
                      {recipe.glueCost ? (
                        <Text
                          style={[
                            styles.costChip,
                            resources.glue >= recipe.glueCost ? styles.costChipOk : styles.costChipBad,
                          ]}
                        >
                          {t.craftMissingGlue} {resources.glue}/{recipe.glueCost}
                        </Text>
                      ) : null}
                    </View>
                  </>
                ) : null}

                <TouchableOpacity
                  style={[styles.button, !affordable && styles.buttonDisabled]}
                  onPress={() => handleCraft(recipe)}
                  disabled={!affordable}
                >
                  <Text style={[styles.buttonText, !affordable && styles.buttonTextDisabled]}>
                    {timedInProgress && activeJob
                      ? formatTemplate(t.craftTimedRemaining, {
                          time: formatCraftRemaining(craftJobRemainingMs(activeJob, now)),
                        })
                      : blockedByBench
                        ? t.craftNeedWorkbenchShort
                        : t.craftButton}
                  </Text>
                </TouchableOpacity>

                {consumable && owned > 0 ? (
                  <TouchableOpacity
                    style={[styles.button, styles.buttonUse]}
                    onPress={() => handleUseConsumable(recipe)}
                    disabled={buffActive}
                  >
                    <Text style={styles.buttonText}>
                      {buffActive ? t.consumableAlreadyActive : t.craftUseConsumable}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            );
          })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  wrapCompact: { flex: 0, minHeight: 340 },
  banner: {
    marginBottom: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(232,201,122,0.35)',
    backgroundColor: 'rgba(232,201,122,0.1)',
  },
  bannerTitle: {
    color: '#e8c97a',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
  },
  bannerBody: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 12,
    lineHeight: 17,
  },
  readyHint: {
    color: 'rgba(90,173,106,0.9)',
    fontSize: 11,
    marginBottom: 8,
    textAlign: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  filterChipActive: {
    borderColor: 'rgba(120,220,150,0.6)',
    backgroundColor: 'rgba(90,173,106,0.15)',
  },
  filterText: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.45)',
  },
  filterTextActive: {
    color: '#dceee0',
  },
  list: { flex: 1 },
  listCompact: { height: 340 },
  listContent: { gap: 10, paddingBottom: 16 },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  cardOk: {
    backgroundColor: '#0f1a0f',
    borderColor: '#2d6a3f',
  },
  cardLocked: {
    backgroundColor: '#0f1a0f',
    borderColor: '#1e3020',
    opacity: 0.9,
  },
  cardBlocked: {
    borderColor: 'rgba(232,201,122,0.35)',
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  emoji: { fontSize: 32 },
  cardInfo: { flex: 1 },
  cardTitle: { fontSize: 15, color: '#e8e4d8', fontWeight: '600' },
  owned: { color: '#e8c97a', fontWeight: '600' },
  cardDesc: { fontSize: 11, color: 'rgba(232,228,216,0.6)', marginTop: 2 },
  costHeader: {
    fontSize: 10,
    color: 'rgba(232,228,216,0.5)',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  costRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  costChip: {
    fontSize: 11,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  costChipOk: {
    color: '#9be0a8',
    borderColor: '#2d6a3f',
    backgroundColor: 'rgba(45,106,63,0.18)',
  },
  costChipBad: {
    color: '#d49797',
    borderColor: '#5a2a2a',
    backgroundColor: 'rgba(90,42,42,0.2)',
  },
  button: {
    backgroundColor: '#2d6a3f',
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonDisabled: { backgroundColor: '#1e3020' },
  buttonUse: { backgroundColor: '#3a4a6a', marginTop: 4 },
  buttonText: { color: '#e8e4d8', fontWeight: '600', fontSize: 13 },
  buttonTextDisabled: { color: 'rgba(232,228,216,0.4)' },
});
