import React from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import { DevToolsLayer } from '../../lib/dev/DevToolsHostContext';

type Props = {
  visible: boolean;
  t: LocaleStrings;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

export default function TutorialCleanupSheet({ visible, t, isSubmitting, onClose, onConfirm }: Props) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1 }}>
        <Pressable style={styles.backdrop} onPress={onClose}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.emoji}>🗑️</Text>
            <Text style={styles.title}>{t.tutorialCleanupSheetTitle}</Text>
            <Text style={styles.body}>{t.tutorialCleanupSheetBody}</Text>
            <Text style={styles.reward}>{t.tutorialCleanupSheetReward}</Text>

            <TouchableOpacity
              style={[styles.confirmBtn, isSubmitting && styles.confirmBtnDisabled]}
              onPress={onConfirm}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#0c120c" />
              ) : (
                <Text style={styles.confirmBtnText}>{t.tutorialCleanupSheetConfirm}</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>{t.back}</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
        <DevToolsLayer />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#152018',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 36,
    borderWidth: 1,
    borderColor: '#2a4030',
  },
  emoji: {
    fontSize: 40,
    textAlign: 'center',
    marginBottom: 8,
  },
  title: {
    color: '#e8f5ea',
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  body: {
    color: '#b8cdb9',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 12,
  },
  reward: {
    color: '#9fd4a8',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  confirmBtn: {
    backgroundColor: '#9fd4a8',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  confirmBtnDisabled: {
    opacity: 0.6,
  },
  confirmBtnText: {
    color: '#0c120c',
    fontSize: 16,
    fontWeight: '700',
  },
  cancelBtn: {
    marginTop: 12,
    alignItems: 'center',
    paddingVertical: 8,
  },
  cancelText: {
    color: '#7a9480',
    fontSize: 14,
  },
});
