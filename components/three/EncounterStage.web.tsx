import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import type { EncounterStageProps } from './EncounterStage.types';

export type {
  EncounterStageReaction,
  EncounterStageVisual,
} from './EncounterStage.types';

export default function EncounterStage({ visual }: EncounterStageProps) {
  return (
    <View style={styles.root}>
      {visual.kind === 'creature' ? (
        <Image source={visual.fallbackImage} style={styles.image} resizeMode="contain" />
      ) : (
        <View style={[styles.anomaly, visual.state === 'cleansed' && styles.cleansed]}>
          <Text style={styles.glyph}>{visual.state === 'cleansed' ? '✦' : '♻'}</Text>
        </View>
      )}
      <View style={styles.ground} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#07130c',
  },
  image: {
    width: 190,
    height: 190,
    zIndex: 2,
  },
  anomaly: {
    width: 138,
    height: 150,
    borderRadius: 52,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#33412f',
    borderWidth: 3,
    borderColor: '#98d96f',
    zIndex: 2,
  },
  cleansed: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#d9ff9e',
    borderColor: '#efffcf',
  },
  glyph: {
    color: '#f2ffcf',
    fontSize: 48,
    fontWeight: '800',
  },
  ground: {
    position: 'absolute',
    bottom: 18,
    width: 260,
    height: 62,
    borderRadius: 130,
    backgroundColor: '#193122',
  },
});
