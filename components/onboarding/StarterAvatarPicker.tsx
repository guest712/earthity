import { useCallback, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  DEFAULT_AVATAR_ID,
  getStarterAvatars,
  type StarterAvatarId,
} from '../../features/profile/avatar.constants';
import { useTranslation } from '../../lib/i18n/useTranslation';

type Props = {
  onConfirm: (avatarId: StarterAvatarId) => void;
};

export default function StarterAvatarPicker({ onConfirm }: Props) {
  const { t } = useTranslation();
  const starters = getStarterAvatars();
  const [selectedId, setSelectedId] = useState<StarterAvatarId>(DEFAULT_AVATAR_ID);

  const handleConfirm = useCallback(() => {
    onConfirm(selectedId);
  }, [onConfirm, selectedId]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>{t.starterAvatarTitle}</Text>
        <Text style={styles.subtitle}>{t.starterAvatarSubtitle}</Text>

        <View style={styles.grid}>
          {starters.map((avatar) => {
            const active = selectedId === avatar.id;
            return (
              <Pressable
                key={avatar.id}
                style={[styles.option, active && styles.optionActive]}
                onPress={() => setSelectedId(avatar.id as StarterAvatarId)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Image source={avatar.image} style={styles.optionImage} />
              </Pressable>
            );
          })}
        </View>

        <Pressable style={styles.btnMain} onPress={handleConfirm} accessibilityRole="button">
          <Text style={styles.btnMainText}>{t.starterAvatarContinue}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0c120c' },
  content: {
    flex: 1,
    padding: 28,
    justifyContent: 'center',
    gap: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: '400',
    color: '#e8e4d8',
    textAlign: 'center',
    lineHeight: 34,
  },
  subtitle: {
    fontSize: 15,
    color: '#8aab8a',
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 320,
    alignSelf: 'center',
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginVertical: 12,
  },
  option: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#0f1a0f',
    borderWidth: 3,
    borderColor: '#1e3020',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionActive: {
    borderColor: '#5aad6a',
  },
  optionImage: {
    width: 96,
    height: 96,
    borderRadius: 48,
    resizeMode: 'cover',
  },
  btnMain: {
    backgroundColor: '#2d6a3f',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  btnMainText: { color: 'white', fontSize: 16, fontWeight: '600' },
});
