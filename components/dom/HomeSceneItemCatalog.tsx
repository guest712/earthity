import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CRAFT_RECIPES } from '../../features/crafting/craft.constants';
import { ROOM_ITEM_DEFS } from '../../features/homeRoom/homeRoomItems';
import type { RoomPlacedItemId } from '../../features/homeRoom/homeRoom.types';
import { pickTranslation } from '../../lib/i18n/pickTranslation';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import type { LanguageCode } from '../../lib/shared/types';

export type HomeCatalogCategory =
  | 'furniture'
  | 'stations'
  | 'decor'
  | 'plants'
  | 'surfaces';

/** Mount rules decide the category, so a new item lands in the right tab. */
export function homeCatalogCategory(id: RoomPlacedItemId): HomeCatalogCategory {
  const def = ROOM_ITEM_DEFS[id];
  if (!def.mounts.includes('floor')) return 'surfaces';
  if (def.role === 'workbench' || def.role === 'perfume' || def.role === 'compost') {
    return 'stations';
  }
  if (def.role === 'planter') return 'plants';
  if (def.role === 'gate' || def.role === 'bed' || def.role === 'countertop') return 'furniture';
  return 'decor';
}

type Props = {
  t: LocaleStrings;
  lang: LanguageCode;
  /** Items unlocked for this player, already filtered by feature gates. */
  availableItemIds: readonly RoomPlacedItemId[];
  ownedCount: (id: RoomPlacedItemId) => number;
  placedCount: (id: RoomPlacedItemId) => number;
  onPick: (id: RoomPlacedItemId) => void;
  onOpenAcquisition: () => void;
};

export default function HomeSceneItemCatalog({
  t,
  lang,
  availableItemIds,
  ownedCount,
  placedCount,
  onPick,
  onOpenAcquisition,
}: Props) {
  const owned = useMemo(
    () => availableItemIds.filter((id) => ownedCount(id) > 0),
    [availableItemIds, ownedCount]
  );

  const categories = useMemo(() => {
    const order: HomeCatalogCategory[] = [
      'furniture',
      'stations',
      'decor',
      'plants',
      'surfaces',
    ];
    const present = new Set(owned.map(homeCatalogCategory));
    return order.filter((category) => present.has(category));
  }, [owned]);

  const [category, setCategory] = useState<HomeCatalogCategory | null>(null);
  const activeCategory =
    category != null && categories.includes(category) ? category : categories[0] ?? null;

  const label = (value: HomeCatalogCategory): string => {
    if (value === 'furniture') return t.homeSceneCatFurniture;
    if (value === 'stations') return t.homeSceneCatStations;
    if (value === 'decor') return t.homeSceneCatDecor;
    if (value === 'plants') return t.homeSceneCatPlants;
    return t.homeSceneCatSurfaces;
  };

  if (owned.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>{t.homeSceneCatalogEmpty}</Text>
        <Pressable style={styles.emptyButton} onPress={onOpenAcquisition}>
          <Text style={styles.emptyButtonText}>{t.homeSceneWhereToGet}</Text>
        </Pressable>
      </View>
    );
  }

  const visible = owned.filter((id) => homeCatalogCategory(id) === activeCategory);

  return (
    <View style={styles.wrap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabRow}
      >
        {categories.map((value) => (
          <Pressable
            key={value}
            style={[styles.tab, value === activeCategory && styles.tabActive]}
            onPress={() => setCategory(value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: value === activeCategory }}
          >
            <Text style={[styles.tabText, value === activeCategory && styles.tabTextActive]}>
              {label(value)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.grid}
        nestedScrollEnabled
      >
        {visible.map((id) => {
          const def = ROOM_ITEM_DEFS[id];
          const recipe = CRAFT_RECIPES.find((candidate) => candidate.id === id);
          const placed = placedCount(id);
          const atLimit = def.maxPerRoom != null && placed >= def.maxPerRoom;
          return (
            <Pressable
              key={id}
              style={[styles.card, atLimit && styles.cardDisabled]}
              disabled={atLimit}
              onPress={() => onPick(id)}
              accessibilityRole="button"
            >
              <Text style={styles.cardEmoji}>{def.emoji}</Text>
              <Text style={styles.cardLabel} numberOfLines={2}>
                {recipe ? pickTranslation(lang, recipe.label) : id}
              </Text>
              <Text style={styles.cardCount}>×{ownedCount(id)}</Text>
              {atLimit ? (
                <Text style={styles.cardLimit}>{t.domMiniRoomWorkbenchMax}</Text>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>

      <Pressable style={styles.footerLink} onPress={onOpenAcquisition}>
        <Text style={styles.footerLinkText}>{t.homeSceneWhereToGet}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexShrink: 1, minHeight: 0 },
  tabRow: { gap: 8, paddingBottom: 10 },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  tabActive: { backgroundColor: 'rgba(90,173,106,0.32)' },
  tabText: { color: 'rgba(255,255,255,0.58)', fontSize: 12, fontWeight: '600' },
  tabTextActive: { color: '#e8f5ea' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    paddingBottom: 12,
  },
  card: {
    width: 92,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(90,173,106,0.32)',
    backgroundColor: '#0f1a0f',
    alignItems: 'center',
  },
  cardDisabled: { opacity: 0.4 },
  cardEmoji: { fontSize: 26 },
  cardLabel: {
    color: '#dceee0',
    fontSize: 10,
    lineHeight: 13,
    textAlign: 'center',
    marginTop: 4,
  },
  cardCount: { color: '#e8c97a', fontSize: 11, fontWeight: '800', marginTop: 3 },
  cardLimit: { color: 'rgba(201,105,94,0.9)', fontSize: 8, textAlign: 'center', marginTop: 2 },
  empty: { paddingVertical: 14, gap: 12, alignItems: 'flex-start' },
  emptyText: { color: 'rgba(232,245,234,0.68)', fontSize: 13, lineHeight: 19 },
  emptyButton: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#2d6a3f',
  },
  emptyButtonText: { color: '#f1fff3', fontSize: 12, fontWeight: '700' },
  footerLink: { alignSelf: 'flex-start', paddingVertical: 6 },
  footerLinkText: { color: '#9be0a8', fontSize: 12, fontWeight: '700' },
});
