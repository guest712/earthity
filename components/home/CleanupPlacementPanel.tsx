import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import type { CleanupSpotKind } from '../../features/cleanupSpots/cleanupSpot.types';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';

type Props = {
  t: LocaleStrings;
  kind: CleanupSpotKind;
  note: string;
  isSubmitting: boolean;
  onChangeKind: (kind: CleanupSpotKind) => void;
  onChangeNote: (note: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
};

export default function CleanupPlacementPanel({
  t,
  kind,
  note,
  isSubmitting,
  onChangeKind,
  onChangeNote,
  onSubmit,
  onCancel,
}: Props) {
  const canSubmit = kind === 'help' ? note.trim().length > 0 : true;

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <Pressable style={styles.backdrop} onPress={onCancel} />
      <View style={styles.card}>
        <Text style={styles.title}>{t.cleanupPlacementPanelTitle}</Text>
        <Text style={styles.hint}>{t.cleanupPlacementHint}</Text>

        <Text style={styles.label}>{t.cleanupPlacementKindLabel}</Text>
        <View style={styles.kindRow}>
          <TouchableOpacity
            style={[styles.kindBtn, kind === 'trash' && styles.kindBtnActive]}
            onPress={() => onChangeKind('trash')}
            disabled={isSubmitting}
          >
            <Text style={styles.kindEmoji}>🗑️</Text>
            <Text style={[styles.kindText, kind === 'trash' && styles.kindTextActive]}>
              {t.cleanupPlacementKindTrash}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.kindBtn, kind === 'help' && styles.kindBtnActiveHelp]}
            onPress={() => onChangeKind('help')}
            disabled={isSubmitting}
          >
            <Text style={styles.kindEmoji}>🤝</Text>
            <Text style={[styles.kindText, kind === 'help' && styles.kindTextActiveHelp]}>
              {t.cleanupPlacementKindHelp}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>{t.cleanupPlacementDescriptionLabel}</Text>
        <TextInput
          style={styles.input}
          value={note}
          onChangeText={onChangeNote}
          placeholder={
            kind === 'help'
              ? t.cleanupPlacementDescriptionPlaceholderHelp
              : t.cleanupPlacementDescriptionPlaceholderTrash
          }
          placeholderTextColor="rgba(255,255,255,0.3)"
          multiline
          maxLength={280}
          editable={!isSubmitting}
        />
        {kind === 'help' ? (
          <Text style={styles.helpHint}>{t.cleanupSpotHelpRewardLaterHint}</Text>
        ) : (
          <Text style={styles.helpHint}>{t.cleanupReportPhotoHint}</Text>
        )}

        <TouchableOpacity
          style={[styles.submitBtn, !canSubmit && styles.submitBtnDisabled]}
          onPress={onSubmit}
          disabled={isSubmitting || !canSubmit}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#0c120c" />
          ) : (
            <Text style={styles.submitText}>{t.cleanupPlacementSubmit}</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.cancelBtn} onPress={onCancel} disabled={isSubmitting}>
          <Text style={styles.cancelText}>{t.cleanupReportCancel}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    zIndex: 90,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  card: {
    margin: 12,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#0f1a0f',
    borderWidth: 1,
    borderColor: '#2a4a30',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#e8f5ea',
    marginBottom: 4,
  },
  hint: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.45)',
    marginBottom: 12,
    lineHeight: 17,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.45)',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  kindRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  kindBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a4a30',
    backgroundColor: 'rgba(255,255,255,0.04)',
    alignItems: 'center',
  },
  kindBtnActive: {
    borderColor: '#5aad6a',
    backgroundColor: 'rgba(90,173,106,0.15)',
  },
  kindBtnActiveHelp: {
    borderColor: '#7aa8e8',
    backgroundColor: 'rgba(120,160,220,0.15)',
  },
  kindEmoji: {
    fontSize: 22,
    marginBottom: 4,
  },
  kindText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.55)',
    textAlign: 'center',
  },
  kindTextActive: {
    color: '#8fd89a',
    fontWeight: '600',
  },
  kindTextActiveHelp: {
    color: '#9ec5f0',
    fontWeight: '600',
  },
  input: {
    minHeight: 72,
    maxHeight: 120,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a4a30',
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#e8f5ea',
    fontSize: 14,
    textAlignVertical: 'top',
    marginBottom: 8,
  },
  helpHint: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.4)',
    marginBottom: 12,
    lineHeight: 16,
  },
  submitBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#5aad6a',
    alignItems: 'center',
  },
  submitBtnDisabled: {
    opacity: 0.45,
  },
  submitText: {
    color: '#0c120c',
    fontWeight: '700',
    fontSize: 15,
  },
  cancelBtn: {
    marginTop: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  cancelText: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 14,
  },
});
