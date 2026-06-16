import React from 'react';
import { Image, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { CREATURES } from '../../features/creatures/creature.constants';
import { E_PARTS_ITEM } from '../../features/items/questItems.constants';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import { formatTemplate } from '../../lib/i18n/formatTemplate';

type Props = {
  t: LocaleStrings;
  partsCollected: number;
  partsRequired: number;
  canDeliver: boolean;
  deliverBlockedReason: string | null;
  onClose: () => void;
  onDeliver: () => void;
};

export default function WhiteFoxEncounterSheet({
  t,
  partsCollected,
  partsRequired,
  canDeliver,
  deliverBlockedReason,
  onClose,
  onDeliver,
}: Props) {
  const creature = CREATURES.find((c) => c.id === 'white_fox');

  return (
    <View style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      <View style={styles.sheet}>
        <TouchableOpacity style={styles.closeBtn} onPress={onClose} hitSlop={12}>
          <Text style={styles.closeText}>✕</Text>
        </TouchableOpacity>

        {creature ? (
          <Image source={creature.image} style={styles.portrait} resizeMode="contain" />
        ) : null}

        <Text style={styles.title}>{t.whiteFoxEncounterTitle}</Text>
        <Text style={styles.body}>{t.whiteFoxEncounterBody}</Text>

        <View style={styles.progressBlock}>
          <View style={styles.progressHeader}>
            <Image source={E_PARTS_ITEM.image} style={styles.partIcon} resizeMode="contain" />
            <Text style={styles.progressLabel}>{t.whiteFoxRepairQuestTitle}</Text>
          </View>
          <Text style={styles.progressValue}>
            {formatTemplate(t.whiteFoxPartsProgress, {
              current: String(partsCollected),
              required: String(partsRequired),
            })}
          </Text>
          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${Math.min(100, (partsCollected / partsRequired) * 100)}%` },
              ]}
            />
          </View>
        </View>

        {deliverBlockedReason ? (
          <Text style={styles.hint}>{deliverBlockedReason}</Text>
        ) : (
          <Text style={styles.hint}>{t.whiteFoxRepairHint}</Text>
        )}

        <TouchableOpacity
          style={[styles.primaryBtn, !canDeliver && styles.primaryBtnDisabled]}
          onPress={onDeliver}
          disabled={!canDeliver}
          activeOpacity={0.85}
        >
          <Text style={styles.primaryBtnText}>{t.whiteFoxDeliverCta}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 30,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(8, 14, 20, 0.45)',
  },
  sheet: {
    backgroundColor: '#f7faf8',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
    borderWidth: 1,
    borderColor: 'rgba(180, 220, 255, 0.55)',
  },
  closeBtn: {
    position: 'absolute',
    top: 12,
    right: 14,
    zIndex: 2,
  },
  closeText: {
    fontSize: 18,
    color: '#667',
  },
  portrait: {
    width: 88,
    height: 88,
    alignSelf: 'center',
    marginBottom: 8,
    opacity: 0.82,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a2a22',
    textAlign: 'center',
    marginBottom: 8,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
    color: '#3a4a42',
    textAlign: 'center',
    marginBottom: 16,
  },
  progressBlock: {
    backgroundColor: '#eef5f1',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  partIcon: {
    width: 28,
    height: 28,
  },
  progressLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2d4a38',
  },
  progressValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1f3d2c',
    marginBottom: 8,
  },
  progressBarBg: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#d5e5dc',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#6aa88a',
    borderRadius: 4,
  },
  hint: {
    fontSize: 13,
    lineHeight: 19,
    color: '#5a6a62',
    textAlign: 'center',
    marginBottom: 14,
  },
  primaryBtn: {
    backgroundColor: '#3d7a5c',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryBtnDisabled: {
    backgroundColor: '#a8bdb0',
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
