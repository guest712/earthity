import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useRef } from 'react';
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
  const player = useVideoPlayer(welcomeVideoSource, (videoPlayer) => {
    videoPlayer.loop = false;
    videoPlayer.keepScreenOnWhilePlaying = false;
    videoPlayer.play();
  });

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onDone();
  }, [onDone]);

  useEffect(() => {
    const endSubscription = player.addListener('playToEnd', finish);
    const statusSubscription = player.addListener(
      'statusChange',
      ({ status, error }) => {
        if (status !== 'error') return;
        if (__DEV__) console.warn('[WelcomeVideo] playback error', error);
        finish();
      }
    );
    return () => {
      endSubscription.remove();
      statusSubscription.remove();
    };
  }, [finish, player]);

  return (
    <SafeAreaView style={styles.root}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
        surfaceType="textureView"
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
