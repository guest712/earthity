import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { formatTemplate } from '../../lib/i18n/formatTemplate';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import { getCreatureCareStage } from '../../lib/shared/game-engine';

type Props = {
  t: LocaleStrings;
  interactions: number;
  /** Tighter layout for list rows (diary). */
  compact?: boolean;
};

const STAGE_NAME_KEYS = [
  'careStageName0',
  'careStageName1',
  'careStageName2',
  'careStageName3',
  'careStageName4',
] as const;

function stageName(t: LocaleStrings, index: number): string {
  const key = STAGE_NAME_KEYS[Math.min(index, STAGE_NAME_KEYS.length - 1)];
  return t[key] ?? '';
}

export default function CreatureCareStage({ t, interactions, compact = false }: Props) {
  const stage = useMemo(() => getCreatureCareStage(interactions), [interactions]);

  const label = formatTemplate(t.careStageLabel, {
    current: stage.index + 1,
    total: stage.total,
  });
  const name = stageName(t, stage.index);

  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      <View style={styles.headerRow}>
        <View style={styles.dotsRow}>
          {Array.from({ length: stage.total }).map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i <= stage.index ? styles.dotOn : styles.dotOff]}
            />
          ))}
        </View>
        <Text style={styles.label} numberOfLines={1}>
          {label} · {name}
        </Text>
      </View>

      {!compact ? (
        <View style={styles.barBg}>
          <View style={[styles.barFill, { width: `${Math.round(stage.progress * 100)}%` }]} />
        </View>
      ) : null}

      <Text style={styles.hint}>
        {stage.isMax
          ? t.careStageMax
          : formatTemplate(t.careStageToNext, { count: stage.toNext })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    marginBottom: 12,
  },
  wrapCompact: {
    marginBottom: 0,
    marginTop: 6,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 6,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotOn: {
    backgroundColor: '#8fd89a',
  },
  dotOff: {
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#cfe8d2',
  },
  barBg: {
    width: '100%',
    height: 6,
    backgroundColor: '#1e3020',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 6,
  },
  barFill: {
    height: '100%',
    backgroundColor: '#5aad6a',
    borderRadius: 3,
  },
  hint: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
    textAlign: 'center',
  },
});
