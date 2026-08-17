import React, { type MutableRefObject } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { RoomCameraState } from '../../features/homeRoom/homeRoom.logic';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import type { LanguageCode } from '../../lib/shared/types';

import HomeYardScene from './HomeYardScene';

type Props = {
  t: LocaleStrings;
  lang: LanguageCode;
  unlocked: boolean;
  cameraStore: MutableRefObject<RoomCameraState | null>;
  onSheetOpenChange?: (open: boolean) => void;
};

export default function HomeGardenScene({
  t,
  lang,
  unlocked,
  cameraStore,
  onSheetOpenChange,
}: Props) {
  const insets = useSafeAreaInsets();

  if (unlocked) {
    return (
      <HomeYardScene
        t={t}
        lang={lang}
        cameraStore={cameraStore}
        onSheetOpenChange={onSheetOpenChange}
      />
    );
  }

  return (
    <View
      style={[
        styles.root,
        { paddingTop: Math.max(insets.top, 10) + 52, paddingBottom: Math.max(insets.bottom, 10) },
      ]}
    >
      <View style={styles.locked}>
        <Text style={styles.lockedTitle}>{t.domTabGarden}</Text>
        <Text style={styles.lockedBody}>{t.homeSceneGardenLocked}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0c120c' },
  locked: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, gap: 8 },
  lockedTitle: { color: '#e8f5ea', fontSize: 18, fontWeight: '800' },
  lockedBody: {
    color: 'rgba(232,245,234,0.62)',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
});
