import ProfileDiaryPanel from '../profile/ProfileDiaryPanel';
import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { useTranslation } from '../../lib/i18n/useTranslation';
import MapShellPanelModal from './MapShellPanelModal';

type Props = {
  visible: boolean;
  onClose: () => void;
};

export default function MapShellDiaryOverlay({ visible, onClose }: Props) {
  const { t } = useTranslation();

  return (
    <MapShellPanelModal
      visible={visible}
      accessibilityLabel={t.mapShellCloseDiary}
      onClose={onClose}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {visible ? <ProfileDiaryPanel /> : null}
      </ScrollView>
    </MapShellPanelModal>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 32,
  },
});
