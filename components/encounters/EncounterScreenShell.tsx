import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import EncounterStage, {
  type EncounterStageReaction,
  type EncounterStageVisual,
} from '../three/EncounterStage';
import AppToastLayer from '../ui/AppToastLayer';

type Props = {
  visible: boolean;
  eyebrow: string;
  title: string;
  subtitle?: string | null;
  closeLabel: string;
  visual: EncounterStageVisual;
  tone?: 'creature' | 'anomaly';
  stageReaction?: EncounterStageReaction | null;
  onClose: () => void;
  children: React.ReactNode;
};

export default function EncounterScreenShell({
  visible,
  eyebrow,
  title,
  subtitle,
  closeLabel,
  visual,
  tone = 'creature',
  stageReaction,
  onClose,
  children,
}: Props) {
  const anomaly = tone === 'anomaly';

  return (
    <Modal
      visible={visible}
      animationType="fade"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={[styles.root, anomaly && styles.rootAnomaly]}
        edges={['top', 'right', 'bottom', 'left']}
      >
        <View style={styles.stageWrap}>
          <EncounterStage visual={visual} reaction={stageReaction} />
          <View style={styles.stageShade} pointerEvents="none" />

          <View style={styles.heading} pointerEvents="none">
            <Text style={[styles.eyebrow, anomaly && styles.eyebrowAnomaly]}>
              {eyebrow}
            </Text>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>

          <Pressable
            style={styles.closeButton}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={closeLabel}
            hitSlop={12}
          >
            <Text style={styles.closeGlyph}>×</Text>
          </Pressable>
        </View>

        <View style={[styles.panel, anomaly && styles.panelAnomaly]}>
          <View style={[styles.handle, anomaly && styles.handleAnomaly]} />
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        </View>
        <AppToastLayer inModal />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#07130c',
  },
  rootAnomaly: {
    backgroundColor: '#0b100a',
  },
  stageWrap: {
    flex: 0.43,
    minHeight: 250,
    overflow: 'hidden',
    backgroundColor: '#0d2115',
  },
  stageShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(2, 8, 4, 0.08)',
  },
  heading: {
    position: 'absolute',
    left: 22,
    right: 72,
    bottom: 22,
  },
  eyebrow: {
    color: '#9fe3aa',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
    marginBottom: 5,
  },
  eyebrowAnomaly: {
    color: '#d8ef8d',
  },
  title: {
    color: '#f3f8f1',
    fontSize: 28,
    lineHeight: 33,
    fontWeight: '800',
  },
  subtitle: {
    color: 'rgba(226, 239, 225, 0.72)',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  closeButton: {
    position: 'absolute',
    top: 14,
    right: 16,
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(5, 13, 8, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(214, 244, 216, 0.28)',
  },
  closeGlyph: {
    color: '#f2f7ef',
    fontSize: 30,
    lineHeight: 32,
    fontWeight: '300',
  },
  panel: {
    flex: 0.57,
    marginTop: -16,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#101d14',
    borderTopWidth: 1,
    borderColor: 'rgba(112, 181, 123, 0.38)',
  },
  panelAnomaly: {
    backgroundColor: '#151b12',
    borderColor: 'rgba(181, 219, 102, 0.38)',
  },
  handle: {
    alignSelf: 'center',
    width: 46,
    height: 4,
    borderRadius: 2,
    marginTop: 10,
    backgroundColor: 'rgba(159, 227, 170, 0.36)',
  },
  handleAnomaly: {
    backgroundColor: 'rgba(216, 239, 141, 0.36)',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 30,
  },
});
