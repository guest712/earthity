import { useEffect, useState } from 'react';
import * as Haptics from 'expo-haptics';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import { formatTemplate } from '../../lib/i18n/formatTemplate';
import { MAX_FEED, MAX_WATER } from '../../features/resources/resource.constants';
import { Text, TouchableOpacity, View, StyleSheet } from 'react-native';
import type { LanguageCode, Creature } from '../../lib/shared/types';
import EncounterScreenShell from '../encounters/EncounterScreenShell';
import CreatureCareStage from './CreatureCareStage';
import type { EncounterStageReaction } from '../three/EncounterStage.types';

type Props = {
  selectedCreature: Creature;
  lang: LanguageCode;
  t: LocaleStrings;
  careInteractions: number;
  waterLevel: number;
  feedCount: number;
  isFeeding: boolean;
  feedingProgress: number;
  breathStyle: any;
  creatureCooldowns: Record<string, number>;
  onPressAction: () => void;
  onClose: () => void;
};

export default function CreaturePopup({
  selectedCreature,
  lang,
  t,
  careInteractions,
  waterLevel,
  feedCount,
  isFeeding,
  feedingProgress,
  breathStyle,
  creatureCooldowns,
  onPressAction,
  onClose,
}: Props) {
  const [observed, setObserved] = useState(false);
  const [stageReaction, setStageReaction] = useState<EncounterStageReaction | null>(null);

  useEffect(() => {
    setObserved(false);
    setStageReaction(null);
  }, [selectedCreature.id]);

  const triggerReaction = (kind: EncounterStageReaction['kind']) => {
    setStageReaction((current) => ({ key: (current?.key ?? 0) + 1, kind }));
    void Haptics.selectionAsync();
  };

  const handleObserve = () => {
    if (observed) return;
    setObserved(true);
    triggerReaction('observe');
  };

  const handleCare = () => {
    triggerReaction('care');
    onPressAction();
  };

  const isCoolingDown =
    creatureCooldowns[selectedCreature.id] &&
    Date.now() - creatureCooldowns[selectedCreature.id] < selectedCreature.cooldown;

  const req = selectedCreature.requiredItem;

  const waterLine =
    req === 'water'
      ? formatTemplate(t.creatureWaterLabel, { current: waterLevel, max: MAX_WATER })
      : '';

  const feedLine =
    req === 'feed'
      ? formatTemplate(t.creatureFeedLabel, { current: feedCount, max: MAX_FEED })
      : '';

  void breathStyle;

  return (
    <EncounterScreenShell
      visible
      eyebrow={t.creatureEncounterEyebrow}
      title={selectedCreature.label[lang]}
      subtitle={`+${selectedCreature.reward} 🪙`}
      closeLabel={t.creaturePopupClose}
      onClose={onClose}
      stageReaction={stageReaction}
      visual={{
        kind: 'creature',
        modelSource: selectedCreature.model,
        fallbackImage: selectedCreature.image,
        useDreiClone: selectedCreature.arUseDreiClone,
        basicMaterialColor: selectedCreature.arBasicMaterialColor,
      }}
    >
      <CreatureCareStage t={t} interactions={careInteractions} />

      <View style={styles.resourceRow}>
        {waterLine ? <Text style={styles.waterText}>{waterLine}</Text> : null}
        {feedLine ? <Text style={styles.feedText}>{feedLine}</Text> : null}
      </View>

      {observed ? (
        <View style={styles.observationCard}>
          <Text style={styles.observation}>✓ {t.creatureEncounterObserved}</Text>
        </View>
      ) : null}

      {isFeeding ? (
        <View style={styles.feedingBarBg}>
          <View style={[styles.feedingBarFill, { width: `${feedingProgress}%` }]} />
        </View>
      ) : null}

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.observeButton]}
          onPress={handleObserve}
          disabled={observed}
          accessibilityRole="button"
          accessibilityState={{ disabled: observed }}
        >
          <Text style={[styles.observeButtonText, observed && styles.observeButtonTextDone]}>
            {observed ? '✓' : '◉'} {t.creatureEncounterObserve}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.careButton]}
          onPress={handleCare}
          disabled={isFeeding}
          accessibilityRole="button"
          accessibilityState={{ disabled: isFeeding }}
        >
          <Text style={styles.careButtonText}>
            {isCoolingDown
              ? t.creaturePopupWait
              : req === 'water'
                ? t.creaturePopupWaterFlower
                : t.creaturePopupFeedAnimal}
          </Text>
        </TouchableOpacity>
      </View>
    </EncounterScreenShell>
  );
}

const styles = StyleSheet.create({
  resourceRow: {
    minHeight: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  waterText: {
    fontSize: 14,
    color: '#7ab8f5',
    fontWeight: '600',
  },
  feedText: {
    fontSize: 14,
    color: '#d4b896',
    fontWeight: '600',
  },
  observationCard: {
    alignSelf: 'stretch',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(121, 190, 132, 0.38)',
    backgroundColor: 'rgba(72, 125, 82, 0.16)',
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 14,
  },
  observation: {
    color: '#bfd3c1',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  actionButton: {
    flex: 1,
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  observeButton: {
    backgroundColor: '#17271c',
    borderWidth: 1,
    borderColor: '#42614a',
  },
  observeButtonText: {
    color: '#bfdbc4',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  observeButtonTextDone: {
    color: '#80b889',
  },
  careButton: {
    backgroundColor: '#91dc86',
  },
  careButtonText: {
    color: '#102114',
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  feedingBarBg: {
    width: '100%',
    height: 8,
    backgroundColor: '#1e3020',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 12,
  },
  feedingBarFill: {
    height: '100%',
    backgroundColor: '#5aad6a',
    borderRadius: 4,
  },
});
