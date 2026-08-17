import React, { useEffect, useRef } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { CREATURES } from '../../features/creatures/creature.constants';
import type { OiledCrowSheetPhase } from '../../lib/home/useOiledCrowStoryQuest';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import { formatTemplate } from '../../lib/i18n/formatTemplate';

type Props = {
  t: LocaleStrings;
  phase: OiledCrowSheetPhase;
  waterAvailable: number;
  waterRequired: number;
  canHelp: boolean;
  helpBlockedReason: string | null;
  onClose: () => void;
  onHelp: () => void;
};

export default function OiledCrowQuestSheet({
  t,
  phase,
  waterAvailable,
  waterRequired,
  canHelp,
  helpBlockedReason,
  onClose,
  onHelp,
}: Props) {
  const oiledCreature = CREATURES.find((c) => c.id === 'crow_oiled');
  const cleanedCreature = CREATURES.find((c) => c.id === 'crow_cleaned');
  const cleanedOpacity = useRef(new Animated.Value(phase === 'cleaned' ? 1 : 0)).current;
  const oiledOpacity = useRef(new Animated.Value(phase === 'cleaned' ? 0 : 1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(oiledOpacity, {
        toValue: phase === 'cleaned' ? 0 : 1,
        duration: phase === 'cleaned' ? 520 : 0,
        useNativeDriver: true,
      }),
      Animated.timing(cleanedOpacity, {
        toValue: phase === 'cleaned' ? 1 : 0,
        duration: phase === 'cleaned' ? 520 : 0,
        useNativeDriver: true,
      }),
    ]).start();
  }, [cleanedOpacity, oiledOpacity, phase]);

  const isCleaned = phase === 'cleaned';

  return (
    <View style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      <View style={styles.sheet}>
        <TouchableOpacity style={styles.closeBtn} onPress={onClose} hitSlop={12}>
          <Text style={styles.closeText}>✕</Text>
        </TouchableOpacity>

        <View style={styles.portraitWrap}>
          {oiledCreature ? (
            <Animated.Image
              source={oiledCreature.image}
              style={[styles.portrait, { opacity: oiledOpacity }]}
              resizeMode="contain"
            />
          ) : null}
          {cleanedCreature ? (
            <Animated.Image
              source={cleanedCreature.image}
              style={[styles.portrait, styles.portraitOverlay, { opacity: cleanedOpacity }]}
              resizeMode="contain"
            />
          ) : null}
        </View>

        {isCleaned ? (
          <>
            <Text style={styles.title}>{t.oiledCrowCleanedTitle}</Text>
            <Text style={styles.body}>{t.oiledCrowCleanedBody}</Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={onClose} activeOpacity={0.85}>
              <Text style={styles.primaryBtnText}>{t.oiledCrowCloseCta}</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.title}>{t.oiledCrowEncounterTitle}</Text>
            <Text style={styles.body}>{t.oiledCrowEncounterBody}</Text>

            <View style={styles.progressBlock}>
              <View style={styles.progressHeader}>
                <Image
                  source={require('../../assets/images/items/watercan.png')}
                  style={styles.waterIcon}
                  resizeMode="contain"
                />
                <Text style={styles.progressLabel}>{t.oiledCrowHelpQuestTitle}</Text>
              </View>
              <Text style={styles.progressValue}>
                {formatTemplate(t.oiledCrowWaterProgress, {
                  current: String(waterAvailable),
                  required: String(waterRequired),
                })}
              </Text>
              <View style={styles.progressBarBg}>
                <View
                  style={[
                    styles.progressBarFill,
                    {
                      width: `${Math.min(100, (Math.min(waterAvailable, waterRequired) / waterRequired) * 100)}%`,
                    },
                  ]}
                />
              </View>
            </View>

            {helpBlockedReason ? (
              <Text style={styles.hint}>{helpBlockedReason}</Text>
            ) : (
              <Text style={styles.hint}>{t.oiledCrowHelpHint}</Text>
            )}

            <TouchableOpacity
              style={[styles.primaryBtn, !canHelp && styles.primaryBtnDisabled]}
              onPress={onHelp}
              disabled={!canHelp}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryBtnText}>{t.oiledCrowHelpCta}</Text>
            </TouchableOpacity>
          </>
        )}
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
  portraitWrap: {
    width: 88,
    height: 88,
    alignSelf: 'center',
    marginBottom: 8,
  },
  portrait: {
    width: 88,
    height: 88,
  },
  portraitOverlay: {
    ...StyleSheet.absoluteFillObject,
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
  waterIcon: {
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
    backgroundColor: '#5a9fd4',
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
