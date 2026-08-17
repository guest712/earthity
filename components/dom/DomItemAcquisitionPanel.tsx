import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { CRAFT_RECIPES } from '../../features/crafting/craft.constants';
import {
  ROOM_ITEM_DEFS,
  ROOM_PLACEABLE_ITEM_IDS,
} from '../../features/homeRoom/homeRoomItems';
import type { RoomPlacedItemId } from '../../features/homeRoom/homeRoom.types';
import { getStrings } from '../../lib/i18n/useTranslation';
import { pickTranslation } from '../../lib/i18n/pickTranslation';
import type { LanguageCode } from '../../lib/shared/types';

type Props = {
  lang: LanguageCode;
  hasWorkbench: boolean;
  ownedCount: (id: RoomPlacedItemId) => number;
  placedCount: (id: RoomPlacedItemId) => number;
  onPlace: (id: RoomPlacedItemId) => void;
  onCraft: (id: RoomPlacedItemId) => void;
  availableItemIds?: readonly RoomPlacedItemId[];
};

export default function DomItemAcquisitionPanel({
  lang,
  hasWorkbench,
  ownedCount,
  placedCount,
  onPlace,
  onCraft,
  availableItemIds = ROOM_PLACEABLE_ITEM_IDS,
}: Props) {
  const t = getStrings(lang);

  return (
    <View style={styles.wrap}>
      <Text style={styles.subtitle}>{t.homeSceneItemsSubtitle}</Text>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        nestedScrollEnabled
      >
        {ROOM_PLACEABLE_ITEM_IDS.filter((id) => availableItemIds.includes(id)).map((id) => {
          const recipe = CRAFT_RECIPES.find((candidate) => candidate.id === id);
          const def = ROOM_ITEM_DEFS[id];
          const owned = ownedCount(id);
          const placed = placedCount(id);
          const atLimit =
            def.maxPerRoom != null && placed + owned >= def.maxPerRoom;
          const needsWorkbench = id !== 'workbench';
          const actionItemId =
            needsWorkbench && !hasWorkbench ? 'workbench' : id;
          const actionLabel =
            owned > 0
              ? t.homeSceneItemPlace
              : needsWorkbench && !hasWorkbench
                ? t.homeSceneFirstWorkbench
                : t.homeSceneItemCraft;

          return (
            <View key={id} style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.emoji}>{def.emoji}</Text>
                <View style={styles.cardBody}>
                  <Text style={styles.itemTitle}>
                    {recipe ? pickTranslation(lang, recipe.label) : id}
                  </Text>
                  <Text style={styles.source}>
                    {id === 'workbench'
                      ? t.homeSceneSourceBootstrap
                      : t.homeSceneSourceWorkbench}
                  </Text>
                </View>
                <Text style={styles.mount}>
                  {def.mounts.includes('wall')
                    ? t.homeSceneCellWall
                    : def.mounts.includes('ceiling')
                      ? t.homeSceneCellCeiling
                      : t.homeSceneCellFloor}
                </Text>
              </View>

              <View style={styles.footer}>
                <View style={styles.statusRow}>
                  {placed > 0 ? (
                    <Text style={styles.statusPlaced}>
                      ✓ {t.homeSceneItemPlaced} ×{placed}
                    </Text>
                  ) : null}
                  {owned > 0 ? (
                    <Text style={styles.statusOwned}>
                      {t.homeSceneItemInventory} ×{owned}
                    </Text>
                  ) : null}
                </View>
                {!atLimit || owned > 0 ? (
                  <TouchableOpacity
                    style={styles.action}
                    onPress={() =>
                      owned > 0 ? onPlace(id) : onCraft(actionItemId)
                    }
                    accessibilityRole="button"
                  >
                    <Text style={styles.actionText}>{actionLabel}</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minHeight: 0 },
  subtitle: {
    color: 'rgba(232,245,234,0.6)',
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 10,
  },
  list: { gap: 9, paddingBottom: 18 },
  card: {
    padding: 11,
    gap: 9,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(90,173,106,0.25)',
    backgroundColor: '#0f1a0f',
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  emoji: { fontSize: 28 },
  cardBody: { flex: 1 },
  itemTitle: { color: '#e8f5ea', fontSize: 14, fontWeight: '700' },
  source: {
    color: 'rgba(232,245,234,0.52)',
    fontSize: 10,
    lineHeight: 14,
    marginTop: 2,
  },
  mount: {
    maxWidth: 72,
    color: 'rgba(232,201,122,0.75)',
    fontSize: 9,
    textAlign: 'right',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  statusRow: { flex: 1, gap: 2 },
  statusPlaced: { color: '#7fd193', fontSize: 10, fontWeight: '600' },
  statusOwned: { color: '#e8c97a', fontSize: 10, fontWeight: '600' },
  action: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 9,
    backgroundColor: '#2d6a3f',
  },
  actionText: { color: '#f1fff3', fontSize: 10, fontWeight: '700' },
});
