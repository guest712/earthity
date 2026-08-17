import React, { useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CRAFT_RECIPES } from '../../features/crafting/craft.constants';
import {
  CONSUMABLE_ITEM_IDS,
  formatBuffRemainingLabel,
  getActiveBuffKinds,
  getBuffRemainingMs,
} from '../../features/crafting/consumables';
import { useInventory } from '../../features/inventory/inventory.context';
import type { ConsumableBuffKind } from '../../lib/shared/types';

const BUFF_EMOJI: Record<ConsumableBuffKind, string> = Object.fromEntries(
  CONSUMABLE_ITEM_IDS.map((id) => {
    const recipe = CRAFT_RECIPES.find((r) => r.id === id);
    return [id, recipe?.emoji ?? '?'];
  })
) as Record<ConsumableBuffKind, string>;

const TICK_MS = 1000;

export default function MapActiveBuffsOverlay() {
  const { activeBuffs } = useInventory();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(id);
  }, []);

  const active = useMemo(
    () =>
      getActiveBuffKinds(activeBuffs, now).map((kind) => ({
        kind,
        emoji: BUFF_EMOJI[kind],
        remainingMs: getBuffRemainingMs(activeBuffs, kind, now),
      })),
    [activeBuffs, now]
  );

  if (active.length === 0) return null;

  return (
    <View
      style={[styles.container, Platform.OS === 'android' && styles.containerAndroid]}
      pointerEvents="none"
    >
      {active.map(({ kind, emoji, remainingMs }) => (
        <View key={kind} style={styles.chip}>
          <Text style={styles.emoji}>{emoji}</Text>
          <Text style={styles.timer}>{formatBuffRemainingLabel(remainingMs)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 132,
    right: 62,
    zIndex: 7,
    alignItems: 'flex-end',
    gap: 6,
  },
  containerAndroid: {
    elevation: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(12, 18, 12, 0.88)',
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: 'rgba(232, 201, 122, 0.55)',
  },
  emoji: {
    fontSize: 18,
  },
  timer: {
    fontSize: 11,
    fontWeight: '600',
    color: '#e8c97a',
    fontVariant: ['tabular-nums'],
    minWidth: 32,
    textAlign: 'center',
  },
});
