import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  FIRST_ANOMALY_REWARD_DOBRI,
  FIRST_ANOMALY_REWARD_XP,
} from '../../features/storyQuests/firstAnomaly/firstAnomaly.constants';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import EncounterScreenShell from '../encounters/EncounterScreenShell';

type TrashKind = 'plastic' | 'paper' | 'glass' | 'bio';
type Fragment = { id: string; emoji: string; kind: TrashKind };

const WAVES: Fragment[][] = [
  [
    { id: 'bottle-1', emoji: '🧴', kind: 'plastic' },
    { id: 'paper-1', emoji: '📄', kind: 'paper' },
    { id: 'jar-1', emoji: '🍶', kind: 'glass' },
  ],
  [
    { id: 'peel-1', emoji: '🍌', kind: 'bio' },
    { id: 'cup-1', emoji: '🥤', kind: 'plastic' },
    { id: 'paper-2', emoji: '📰', kind: 'paper' },
  ],
  [
    { id: 'jar-2', emoji: '🫙', kind: 'glass' },
    { id: 'leaf-1', emoji: '🍂', kind: 'bio' },
    { id: 'bottle-2', emoji: '🧃', kind: 'plastic' },
  ],
];

export function FirstAnomalyOmenSheet(props: {
  visible: boolean;
  t: LocaleStrings;
  onDismiss: () => void;
}) {
  return (
    <Modal transparent visible={props.visible} animationType="fade" onRequestClose={props.onDismiss}>
      <Pressable style={styles.backdrop} onPress={props.onDismiss}>
        <Pressable style={styles.omenCard} onPress={(event) => event.stopPropagation()}>
          <View style={styles.evaBadge}><Text style={styles.evaBadgeText}>EVA</Text></View>
          <Text style={styles.omenTitle}>{props.t.anomalyOmenTitle}</Text>
          <Text style={styles.omenBody}>{props.t.anomalyOmenBody}</Text>
          <TouchableOpacity style={styles.primaryButton} onPress={props.onDismiss}>
            <Text style={styles.primaryButtonText}>{props.t.anomalyOmenCta}</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function FirstAnomalyEncounterSheet(props: {
  visible: boolean;
  t: LocaleStrings;
  onClose: () => void;
  onComplete: () => Promise<boolean>;
}) {
  const [phase, setPhase] = useState<'intro' | 'cleanse' | 'victory'>('intro');
  const [waveIndex, setWaveIndex] = useState(0);
  const [clearedIds, setClearedIds] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [resolving, setResolving] = useState(false);
  const wave = WAVES[waveIndex];
  const remaining = wave.filter((item) => !clearedIds.includes(item.id));
  const selected = wave.find((item) => item.id === selectedId) ?? null;
  const clearedTotal = waveIndex * 3 + clearedIds.length;
  const contamination = Math.max(0, 100 - Math.round((clearedTotal / 9) * 100));

  const bins = useMemo(
    () => [
      { kind: 'plastic' as const, emoji: '♻️', label: props.t.itemPlastic },
      { kind: 'paper' as const, emoji: '📦', label: props.t.itemPaper },
      { kind: 'glass' as const, emoji: '🫙', label: props.t.itemGlass },
      { kind: 'bio' as const, emoji: '🌱', label: props.t.itemBio },
    ],
    [props.t]
  );

  const resetAndClose = () => {
    setPhase('intro');
    setWaveIndex(0);
    setClearedIds([]);
    setSelectedId(null);
    setFeedback(null);
    setResolving(false);
    props.onClose();
  };

  const placeSelected = async (kind: TrashKind) => {
    if (resolving) return;
    if (!selected) {
      setFeedback(props.t.anomalySelectFragment);
      return;
    }
    if (selected.kind !== kind) {
      setFeedback(props.t.anomalyWrong);
      return;
    }

    const nextCleared = [...clearedIds, selected.id];
    setClearedIds(nextCleared);
    setSelectedId(null);
    setFeedback(props.t.anomalyCorrect);

    if (nextCleared.length < wave.length) return;
    if (waveIndex < WAVES.length - 1) {
      setTimeout(() => {
        setWaveIndex((value) => value + 1);
        setClearedIds([]);
        setFeedback(null);
      }, 450);
      return;
    }

    setResolving(true);
    const completed = await props.onComplete();
    setResolving(false);
    if (completed) setPhase('victory');
  };

  const isVictory = phase === 'victory';

  return (
    <EncounterScreenShell
      visible={props.visible}
      tone="anomaly"
      eyebrow={props.t.anomalyContamination}
      title={isVictory ? props.t.anomalyVictoryTitle : props.t.anomalyEncounterTitle}
      subtitle={phase === 'intro' ? props.t.anomalyEncounterBody : null}
      closeLabel={props.t.creaturePopupClose}
      onClose={resetAndClose}
      visual={{ kind: 'anomaly', state: isVictory ? 'cleansed' : 'active' }}
    >
      {phase === 'intro' ? (
        <View style={styles.introContent}>
          <TouchableOpacity style={styles.primaryButton} onPress={() => setPhase('cleanse')}>
            <Text style={styles.primaryButtonText}>{props.t.anomalyEncounterStart}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton} onPress={resetAndClose}>
            <Text style={styles.secondaryButtonText}>{props.t.no}</Text>
          </TouchableOpacity>
        </View>
      ) : phase === 'cleanse' ? (
        <>
          <View style={styles.meterColumn}>
            <View style={styles.meterRow}>
              <Text style={styles.meterLabel}>{props.t.anomalyContamination}</Text>
              <Text style={styles.meterValue}>{contamination}%</Text>
            </View>
            <View style={styles.meterTrack}>
              <View style={[styles.meterFill, { width: `${contamination}%` }]} />
            </View>
            <Text style={styles.waveLabel}>
              {props.t.anomalyWave
                .replace('{current}', String(waveIndex + 1))
                .replace('{total}', String(WAVES.length))}
            </Text>
          </View>

          <Text style={styles.instruction}>{props.t.anomalyCleanseInstruction}</Text>
          <View style={styles.fragmentsRow}>
            {remaining.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.fragment, selectedId === item.id && styles.fragmentSelected]}
                onPress={() => {
                  setSelectedId(item.id);
                  setFeedback(null);
                }}
                accessibilityRole="button"
              >
                <Text style={styles.fragmentEmoji}>{item.emoji}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.binsGrid}>
            {bins.map((bin) => (
              <TouchableOpacity
                key={bin.kind}
                style={styles.bin}
                onPress={() => void placeSelected(bin.kind)}
                disabled={resolving}
              >
                <Text style={styles.binEmoji}>{bin.emoji}</Text>
                <Text style={styles.binLabel}>{bin.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[styles.feedback, feedback === props.t.anomalyWrong && styles.feedbackWrong]}>
            {resolving ? '…' : feedback ?? ' '}
          </Text>
        </>
      ) : (
        <View style={styles.victoryContent}>
          <Text style={styles.encounterBody}>{props.t.anomalyVictoryBody}</Text>
          <Text style={styles.rewardText}>
            {props.t.anomalyVictoryReward
              .replace('{dobri}', String(FIRST_ANOMALY_REWARD_DOBRI))
              .replace('{xp}', String(FIRST_ANOMALY_REWARD_XP))}
          </Text>
          <TouchableOpacity style={styles.primaryButton} onPress={resetAndClose}>
            <Text style={styles.primaryButtonText}>{props.t.anomalyVictoryClose}</Text>
          </TouchableOpacity>
        </View>
      )}
    </EncounterScreenShell>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(3, 8, 5, 0.72)',
    justifyContent: 'flex-end',
    padding: 18,
  },
  omenCard: {
    borderRadius: 24,
    padding: 22,
    backgroundColor: '#d9ff9e',
    borderWidth: 1,
    borderColor: '#ecffc9',
  },
  evaBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#18301e',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginBottom: 12,
  },
  evaBadgeText: { color: '#d9ff9e', fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  omenTitle: { color: '#162417', fontSize: 22, fontWeight: '800' },
  omenBody: { color: '#2f4831', fontSize: 15, lineHeight: 21, marginTop: 8 },
  introContent: { alignItems: 'center', paddingTop: 4 },
  encounterBody: { color: '#a8b6a4', fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 10 },
  primaryButton: {
    marginTop: 20,
    minWidth: 190,
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#9fe36f',
    alignItems: 'center',
  },
  primaryButtonText: { color: '#122016', fontSize: 16, fontWeight: '800' },
  secondaryButton: { marginTop: 8, paddingHorizontal: 18, paddingVertical: 10 },
  secondaryButtonText: { color: '#7f907c', fontSize: 14 },
  meterColumn: { flex: 1 },
  meterRow: { flexDirection: 'row', justifyContent: 'space-between' },
  meterLabel: { color: '#d6dfd0', fontSize: 13, fontWeight: '700' },
  meterValue: { color: '#b6ee86', fontSize: 13, fontWeight: '800' },
  meterTrack: { height: 10, borderRadius: 5, backgroundColor: '#263225', marginTop: 7, overflow: 'hidden' },
  meterFill: { height: '100%', backgroundColor: '#9bd968', borderRadius: 5 },
  waveLabel: { color: '#71806f', fontSize: 11, marginTop: 7 },
  instruction: { color: '#cbd7c6', fontSize: 15, lineHeight: 21, textAlign: 'center', marginTop: 24 },
  fragmentsRow: { flexDirection: 'row', gap: 12, marginTop: 18, minHeight: 68 },
  fragment: { width: 64, height: 64, borderRadius: 18, backgroundColor: '#1d2a20', borderWidth: 1, borderColor: '#354936', alignItems: 'center', justifyContent: 'center' },
  fragmentSelected: { borderColor: '#c6ff89', backgroundColor: '#31472e', transform: [{ scale: 1.06 }] },
  fragmentEmoji: { fontSize: 32 },
  binsGrid: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 20 },
  bin: { width: '48%', flexGrow: 1, minHeight: 68, borderRadius: 16, backgroundColor: '#18241a', borderWidth: 1, borderColor: '#3c533c', flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', padding: 10 },
  binEmoji: { fontSize: 22 },
  binLabel: { color: '#d6dfd0', fontSize: 13, fontWeight: '700', flexShrink: 1 },
  feedback: { minHeight: 20, color: '#aee97d', fontSize: 13, marginTop: 14, textAlign: 'center' },
  feedbackWrong: { color: '#efad85' },
  victoryContent: { alignItems: 'center' },
  rewardText: { color: '#f2d889', fontSize: 15, fontWeight: '700', marginTop: 18, textAlign: 'center' },
});
