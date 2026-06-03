import { ResizeMode, Video, type AVPlaybackStatus } from 'expo-av';
import { useCallback, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTranslation } from '../../lib/i18n/useTranslation';

const welcomeVideoSource = require('../../assets/video/welcome.mp4');

type Props = {
  onDone: () => void;
};

export default function WelcomeVideoScreen({ onDone }: Props) {
  const { t } = useTranslation();
  const finishedRef = useRef(false);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onDone();
  }, [onDone]);

  const onPlaybackStatusUpdate = useCallback(
    (status: AVPlaybackStatus) => {
      if (!status.isLoaded) return;
      if (status.didJustFinish) finish();
    },
    [finish]
  );

  return (
    <SafeAreaView style={styles.root}>
      <Video
        source={welcomeVideoSource}
        style={StyleSheet.absoluteFill}
        resizeMode={ResizeMode.COVER}
        shouldPlay
        isLooping={false}
        onPlaybackStatusUpdate={onPlaybackStatusUpdate}
        onError={(e) => {
          if (__DEV__) console.warn('[WelcomeVideo] playback error', e);
          finish();
        }}
      />
      <View style={styles.skipWrap} pointerEvents="box-none">
        <Pressable style={styles.skipBtn} onPress={finish} accessibilityRole="button">
          <Text style={styles.skipText}>{t.onboardingSkip}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0c120c',
  },
  skipWrap: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    paddingTop: 8,
    paddingHorizontal: 16,
  },
  skipBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(12, 18, 12, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(90, 173, 106, 0.35)',
  },
  skipText: {
    color: 'rgba(232, 228, 216, 0.85)',
    fontSize: 14,
    fontWeight: '600',
  },
});
