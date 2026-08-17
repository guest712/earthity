import { useAudioPlayer } from 'expo-audio';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ACHIEVEMENTS,
  type AchievementDefinition,
} from '../../features/achievements/achievements.data';
import { useTranslation } from '../../lib/i18n/useTranslation';
import { useMapShellOverlay } from '../../lib/map/MapShellOverlayContext';
import { useFeatureGate } from '../../lib/tutorial/FeatureGateContext';
import {
  reconcileAchievementAwards,
  subscribeAchievementAwards,
} from '../../lib/storage/storage';

const TOAST_VISIBLE_MS = 4_000;
const TOAST_EXIT_MS = 240;
const achievementSoundSource = require('../../assets/sounds/reward.mp3');

function achievementById(id: string): AchievementDefinition | undefined {
  return ACHIEVEMENTS.find((achievement) => achievement.id === id);
}

export default function AchievementFeedbackProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t, lang } = useTranslation();
  const { openOverlay } = useMapShellOverlay();
  const insets = useSafeAreaInsets();
  const { unlockFeatures } = useFeatureGate();
  const [queue, setQueue] = useState<string[]>([]);
  const achievementPlayer = useAudioPlayer(achievementSoundSource);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const removeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(-22);
  const scale = useSharedValue(0.96);

  const current = queue.length > 0 ? achievementById(queue[0]) : undefined;

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  const clearTimers = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (removeTimerRef.current) {
      clearTimeout(removeTimerRef.current);
      removeTimerRef.current = null;
    }
  }, []);

  const hideCurrent = useCallback(() => {
    clearTimers();
    opacity.value = withTiming(0, { duration: TOAST_EXIT_MS });
    translateY.value = withTiming(-16, { duration: TOAST_EXIT_MS });
    scale.value = withTiming(0.98, { duration: TOAST_EXIT_MS });
    removeTimerRef.current = setTimeout(() => {
      setQueue((items) => items.slice(1));
    }, TOAST_EXIT_MS);
  }, [clearTimers, opacity, scale, translateY]);

  useEffect(() => {
    achievementPlayer.volume = 0.28;
  }, [achievementPlayer]);

  useEffect(() => {
    const unsubscribe = subscribeAchievementAwards(({ achievementIds }) => {
      if (achievementIds.length === 0) return;
      unlockFeatures(['achievements', 'profile']);
      setQueue((items) => {
        const known = new Set(items);
        return [
          ...items,
          ...achievementIds.filter((id) => achievementById(id) && !known.has(id)),
        ];
      });
    });

    void reconcileAchievementAwards().catch((error) => {
      if (__DEV__) console.warn('Achievement reconciliation failed', error);
    });

    return unsubscribe;
  }, [unlockFeatures]);

  useEffect(() => {
    if (!current) return;

    clearTimers();
    opacity.value = 0;
    translateY.value = -22;
    scale.value = 0.96;
    opacity.value = withTiming(1, { duration: 180 });
    translateY.value = withSpring(0, { damping: 15, stiffness: 185 });
    scale.value = withSpring(1, { damping: 14, stiffness: 190 });
    void achievementPlayer
      .seekTo(0)
      .then(() => achievementPlayer.play())
      .catch(() => {});

    closeTimerRef.current = setTimeout(hideCurrent, TOAST_VISIBLE_MS);
    return clearTimers;
  }, [
    achievementPlayer,
    clearTimers,
    current,
    hideCurrent,
    opacity,
    scale,
    translateY,
  ]);

  const openAchievements = () => {
    clearTimers();
    setQueue([]);
    openOverlay('achievements');
  };

  return (
    <View style={styles.root}>
      {children}
      {current ? (
        <View
          pointerEvents="box-none"
          style={[styles.overlay, { top: Math.max(insets.top + 10, 18) }]}
        >
          <Animated.View style={[styles.toast, animatedStyle]}>
            <TouchableOpacity
              style={styles.pressable}
              activeOpacity={0.88}
              onPress={openAchievements}
              accessibilityRole="button"
              accessibilityLabel={`${t.achievementUnlockedToast}: ${
                current.title[lang] ?? current.title.en
              }`}
            >
              <View style={styles.emojiBadge}>
                <Text style={styles.emoji}>{current.emoji}</Text>
              </View>
              <View style={styles.copy}>
                <Text style={styles.eyebrow}>{t.achievementUnlockedToast}</Text>
                <Text style={styles.title}>{current.title[lang] ?? current.title.en}</Text>
                <Text style={styles.description}>{current.desc[lang] ?? current.desc.en}</Text>
                <Text style={styles.hint}>{t.achievementTapToView}</Text>
              </View>
              <View style={styles.reward}>
                <Text style={styles.rewardText}>+{current.reward}</Text>
                <Text style={styles.rewardIcon}>🪙</Text>
                {current.givesTitle ? <Text style={styles.titleReward}>👑</Text> : null}
              </View>
            </TouchableOpacity>
          </Animated.View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  overlay: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 10_000,
    elevation: 30,
  },
  toast: {
    overflow: 'hidden',
    borderRadius: 18,
    backgroundColor: '#c9f7b7',
    borderWidth: 1.5,
    borderColor: '#7ed98b',
    shadowColor: '#07140a',
    shadowOpacity: 0.32,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 30,
  },
  pressable: {
    minHeight: 96,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  emojiBadge: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.52)',
    borderWidth: 1,
    borderColor: 'rgba(35,91,48,0.16)',
  },
  emoji: {
    fontSize: 29,
  },
  copy: {
    flex: 1,
  },
  eyebrow: {
    color: '#276337',
    fontSize: 10,
    lineHeight: 13,
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  title: {
    color: '#143d23',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
    marginTop: 1,
  },
  description: {
    color: '#356545',
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  hint: {
    color: 'rgba(39,99,55,0.68)',
    fontSize: 10,
    marginTop: 4,
  },
  reward: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 40,
  },
  rewardText: {
    color: '#245b34',
    fontSize: 14,
    fontWeight: '900',
  },
  rewardIcon: {
    fontSize: 14,
    marginTop: 1,
  },
  titleReward: {
    fontSize: 13,
    marginTop: 3,
  },
});
