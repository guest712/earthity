import React, { useEffect, useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  advanceGardenJourney,
  gardenJourneyStep,
} from '../../features/garden/garden.journey';
import type { GardenJourneyStep } from '../../features/garden/garden.types';
import { useHomeGardenState } from '../../features/garden/homeGarden.context';
import { useTranslation } from '../../lib/i18n/useTranslation';
import { useMapShellOverlay } from '../../lib/map/MapShellOverlayContext';
import { DevToolsLayer } from '../../lib/dev/DevToolsHostContext';

export default function GardenJourneyOverlay() {
  const { t } = useTranslation();
  const { garden, persistGarden } = useHomeGardenState();
  const { openOverlay, closeOverlay } = useMapShellOverlay();
  const journey = gardenJourneyStep(garden);
  const [acked, setAcked] = useState<GardenJourneyStep | null>(null);

  useEffect(() => {
    setAcked((current) => (current === journey ? current : null));
  }, [journey]);

  const copy = speechFor(journey, t);
  const visible = copy != null && acked !== journey;

  if (!visible || !copy) return null;

  const onCta = () => {
    if (journey === 'seeds_found') {
      persistGarden(advanceGardenJourney(garden, 'place_gate'));
      closeOverlay();
      openOverlay('home');
      return;
    }
    setAcked(journey);
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCta}>
      <View style={styles.backdrop} pointerEvents="box-none">
        <View style={styles.card}>
          <View style={styles.speakerRow}>
            <View style={styles.halo}>
              <Image
                source={require('../../assets/images/avatars/earthity.png')}
                style={styles.avatar}
                resizeMode="cover"
              />
            </View>
            <Text style={styles.speaker}>EVA</Text>
          </View>
          <Text style={styles.title}>{copy.title}</Text>
          <Text style={styles.body}>{copy.body}</Text>
          <Pressable style={styles.button} onPress={onCta} accessibilityRole="button">
            <Text style={styles.buttonText}>{copy.cta}</Text>
          </Pressable>
        </View>
        <DevToolsLayer />
      </View>
    </Modal>
  );
}

function speechFor(
  step: GardenJourneyStep,
  t: ReturnType<typeof useTranslation>['t']
): { title: string; body: string; cta: string } | null {
  if (step === 'seeds_found') {
    return { title: t.gardenEvaSeedsTitle, body: t.gardenEvaSeedsBody, cta: t.gardenEvaSeedsCta };
  }
  if (step === 'place_gate') {
    return { title: t.gardenEvaYardTitle, body: t.gardenEvaYardBody, cta: t.gardenEvaYardCta };
  }
  if (step === 'enter_yard') {
    return { title: t.gardenEvaDoorTitle, body: t.gardenEvaDoorBody, cta: t.tutorialGotIt };
  }
  if (step === 'place_bed') {
    return { title: t.gardenEvaBedTitle, body: t.gardenEvaBedBody, cta: t.gardenEvaBedCta };
  }
  if (step === 'plant' || step === 'water') {
    return { title: t.gardenEvaPlantTitle, body: t.gardenEvaPlantBody, cta: t.tutorialGotIt };
  }
  return null;
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 18,
    paddingBottom: 30,
    backgroundColor: 'rgba(3, 10, 6, 0.55)',
  },
  card: {
    borderRadius: 24,
    padding: 20,
    backgroundColor: '#122016',
    borderWidth: 1,
    borderColor: 'rgba(159, 212, 168, 0.48)',
  },
  speakerRow: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 13 },
  halo: {
    width: 58,
    height: 58,
    padding: 3,
    borderRadius: 29,
    backgroundColor: '#c9f7b7',
  },
  avatar: { width: 52, height: 52, borderRadius: 26 },
  speaker: { color: '#c9f7b7', fontSize: 12, fontWeight: '800', letterSpacing: 2.2 },
  title: { color: '#edf9ee', fontSize: 21, fontWeight: '700', marginBottom: 8 },
  body: { color: '#bfd3c1', fontSize: 15, lineHeight: 22, marginBottom: 17 },
  button: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: '#c9f7b7',
  },
  buttonText: { color: '#0c120c', fontSize: 15, fontWeight: '800' },
});
