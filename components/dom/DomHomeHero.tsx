import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { LocaleStrings } from '../../lib/i18n/locale-strings';

type Props = {
  t: LocaleStrings;
};

export default function DomHomeHero({ t }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.houseFrame}>
        <Text style={styles.houseEmoji}>🏠</Text>
      </View>
      <Text style={styles.title}>{t.domScreenTitle}</Text>
      <Text style={styles.subtitle}>{t.domScreenSubtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  houseFrame: {
    width: 120,
    height: 120,
    borderRadius: 28,
    backgroundColor: 'rgba(90,173,106,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(90,173,106,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  houseEmoji: {
    fontSize: 56,
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
    color: '#e8f5ea',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.45)',
    textAlign: 'center',
    lineHeight: 19,
    maxWidth: 320,
  },
});
