import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import { formatTemplate } from '../../lib/i18n/formatTemplate';
import { MAX_FEED, MAX_WATER } from '../../features/resources/resource.constants';
import { Image, Text, TouchableOpacity, View, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import type { LanguageCode, Creature } from '../../lib/shared/types';
import CreatureCareStage from './CreatureCareStage';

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

  return (
    <View style={styles.creaturePopup}>
      {selectedCreature.id === 'animal1' ? (
        <Animated.Image
          source={selectedCreature.image}
          style={[{ width: 80, height: 80, marginBottom: 8 }, breathStyle]}
        />
      ) : (
        <Image
          source={selectedCreature.image}
          style={{ width: 80, height: 80, marginBottom: 8 }}
        />
      )}

      <Text style={styles.creatureName}>{selectedCreature.label[lang]}</Text>
      <Text style={styles.creatureReward}>+{selectedCreature.reward} 🪙</Text>

      <CreatureCareStage t={t} interactions={careInteractions} />

      {waterLine ? <Text style={styles.waterText}>{waterLine}</Text> : null}

      {feedLine ? <Text style={styles.feedText}>{feedLine}</Text> : null}

      {isFeeding && (
        <View style={styles.feedingBarBg}>
          <View style={[styles.feedingBarFill, { width: `${feedingProgress}%` }]} />
        </View>
      )}

      <TouchableOpacity style={styles.creatureBtn} onPress={onPressAction}>
        <Text style={styles.creatureBtnText}>
          {isCoolingDown
            ? t.creaturePopupWait
            : req === 'water'
              ? t.creaturePopupWaterFlower
              : t.creaturePopupFeedAnimal}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={onClose} style={{ padding: 10 }}>
        <Text style={{ color: 'rgba(255,255,255,0.3)', fontSize: 13 }}>{t.creaturePopupClose}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  creaturePopup: {
    position: 'absolute',
    bottom: 100,
    left: 20,
    right: 20,
    backgroundColor: '#0f1a0f',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2d6a3f',
    zIndex: 2100,
    elevation: 2100,
  },
  creatureName: {
    fontSize: 18,
    color: '#e8e4d8',
    fontWeight: '500',
    marginBottom: 4,
  },
  creatureReward: {
    fontSize: 14,
    color: '#e8c97a',
    marginBottom: 16,
  },
  waterText: {
    fontSize: 13,
    color: '#7ab8f5',
    marginBottom: 8,
  },
  feedText: {
    fontSize: 13,
    color: '#d4b896',
    marginBottom: 8,
  },
  creatureBtn: {
    backgroundColor: '#2d6a3f',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 32,
    marginBottom: 8,
  },
  creatureBtnText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '600',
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
