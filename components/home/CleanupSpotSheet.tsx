import React from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  CLEANUP_BASE_DOBRI,
  CLEANUP_BASE_XP,
  displayRewardMultiplier,
} from '../../features/cleanupSpots/cleanupReward';
import type { CleanupSpot } from '../../features/cleanupSpots/cleanupSpot.types';
import { useCleanupSpotPhotoUrl } from '../../lib/home/useCleanupSpotPhotoUrl';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';

type Props = {
  t: LocaleStrings;
  spot: CleanupSpot;
  currentUserId: string | null;
  isSubmitting: boolean;
  onClose: () => void;
  onMarkCleaned: () => void;
  onDeleteOwn: () => void;
  onAcknowledgeOwnerCleanup: () => void;
};

function CleanupSpotPhoto({
  label,
  storagePath,
  large,
}: {
  label: string;
  storagePath: string | null;
  large?: boolean;
}) {
  const { url, loading } = useCleanupSpotPhotoUrl(storagePath);

  if (!storagePath) return null;

  return (
    <View style={photoStyles.block}>
      <Text style={photoStyles.label}>{label}</Text>
      {loading ? (
        <View style={[photoStyles.frame, large && photoStyles.frameLarge]}>
          <ActivityIndicator color="#8ab896" />
        </View>
      ) : url ? (
        <Image
          source={{ uri: url }}
          style={[photoStyles.frame, large && photoStyles.frameLarge]}
          resizeMode="cover"
        />
      ) : (
        <View style={[photoStyles.frame, large && photoStyles.frameLarge]}>
          <Text style={photoStyles.fallback}>🗑️</Text>
        </View>
      )}
    </View>
  );
}

export default function CleanupSpotSheet({
  t,
  spot,
  currentUserId,
  isSubmitting,
  onClose,
  onMarkCleaned,
  onDeleteOwn,
  onAcknowledgeOwnerCleanup,
}: Props) {
  const isOwn = currentUserId != null && spot.userId === currentUserId;
  const isCleaner = currentUserId != null && spot.cleanedBy === currentUserId;
  const isPendingCleanup = spot.status === 'pending_cleanup';
  const isOwnerCleaned =
    isOwn && spot.status === 'cleaned' && spot.proofPath != null && spot.ownerAcknowledgedAt == null;
  const isHelp = spot.kind === 'help';
  const multLabel = displayRewardMultiplier(spot.rewardMultiplier);
  const epicLine =
    !isHelp && spot.rewardTier === 'epic'
      ? t.cleanupSpotEpicQuest.replace('{mult}', String(multLabel))
      : !isHelp && spot.rewardTier === 'rare'
        ? t.cleanupSpotRareQuest.replace('{mult}', String(multLabel))
        : null;

  const showReportPhoto =
    !isHelp &&
    spot.reportPhotoPath != null &&
    (spot.status === 'open' ||
      spot.status === 'pending_review' ||
      spot.status === 'pending_cleanup' ||
      isOwnerCleaned);

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.card}>
        {!showReportPhoto && !isOwnerCleaned && !spot.proofPath ? (
          <Text style={styles.emoji}>{isHelp ? '🤝' : '🗑️'}</Text>
        ) : null}

        <Text style={styles.title}>
          {isOwnerCleaned
            ? t.cleanupSpotOwnerCleanedTitle
            : isHelp
              ? t.cleanupSpotHelpTitle
              : t.cleanupSpotTitle}
        </Text>

        {isOwnerCleaned ? (
          <>
            <Text style={styles.ownerCleanedHint}>{t.cleanupSpotOwnerCleanedHint}</Text>
            <CleanupSpotPhoto label={t.cleanupSpotProofPhotoLabel} storagePath={spot.proofPath} large />
            {spot.reportPhotoPath ? (
              <CleanupSpotPhoto
                label={t.cleanupSpotReportPhotoLabel}
                storagePath={spot.reportPhotoPath}
              />
            ) : null}
          </>
        ) : (
          <>
            {showReportPhoto ? (
              <CleanupSpotPhoto
                label={t.cleanupSpotReportPhotoLabel}
                storagePath={spot.reportPhotoPath}
                large
              />
            ) : null}
            {isPendingCleanup && spot.proofPath && (isOwn || isCleaner) ? (
              <CleanupSpotPhoto
                label={t.cleanupSpotProofPhotoLabel}
                storagePath={spot.proofPath}
              />
            ) : null}
          </>
        )}

        {spot.status === 'pending_review' ? (
          <>
            <Text style={styles.pendingBadge}>{t.cleanupSpotPendingReview}</Text>
            <Text style={styles.pendingHint}>{t.cleanupSpotPendingHint}</Text>
          </>
        ) : null}
        {isPendingCleanup ? (
          <>
            <Text style={[styles.pendingBadge, styles.pendingCleanupBadge]}>
              {t.cleanupSpotPendingCleanup}
            </Text>
            <Text style={styles.pendingHint}>
              {isCleaner
                ? t.cleanupSpotCleanerPendingHint
                : isOwn
                  ? t.cleanupSpotOwnerPendingCleanupHint
                  : t.cleanupSpotPendingCleanupHint}
            </Text>
          </>
        ) : null}
        <Text style={styles.body}>{spot.note ?? t.cleanupReportMessage}</Text>
        {!isOwnerCleaned && epicLine ? (
          <Text
            style={[
              styles.rewardLine,
              spot.rewardTier === 'epic' && styles.rewardLineEpic,
            ]}
          >
            {epicLine}
          </Text>
        ) : null}
        {!isOwn && !isOwnerCleaned && !isHelp && spot.rewardTier !== 'normal' ? (
          <Text style={styles.rewardHint}>
            {t.cleanupSpotRewardHint
              .replace('{dobri}', String(Math.round(CLEANUP_BASE_DOBRI * spot.rewardMultiplier)))
              .replace('{xp}', String(Math.round(CLEANUP_BASE_XP * spot.rewardMultiplier)))}
          </Text>
        ) : null}
        {isHelp && !isOwn && !isOwnerCleaned && spot.status === 'open' ? (
          <Text style={styles.rewardHint}>{t.cleanupSpotHelpRewardLaterHint}</Text>
        ) : null}
        {isOwn && !isOwnerCleaned ? (
          <Text style={styles.ownHint}>{t.cleanupSpotYourReport}</Text>
        ) : null}

        {isOwnerCleaned ? (
          <TouchableOpacity
            style={[styles.btn, styles.btnPrimary]}
            onPress={onAcknowledgeOwnerCleanup}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#0c120c" />
            ) : (
              <Text style={styles.btnPrimaryText}>{t.cleanupSpotOwnerAcknowledge}</Text>
            )}
          </TouchableOpacity>
        ) : null}

        {isOwn && !isPendingCleanup && !isOwnerCleaned ? (
          <TouchableOpacity
            style={[styles.btn, styles.btnDanger]}
            onPress={onDeleteOwn}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#f0c0c0" />
            ) : (
              <Text style={styles.btnDangerText}>{t.cleanupSpotDelete}</Text>
            )}
          </TouchableOpacity>
        ) : null}
        {!isOwn && !isPendingCleanup && !isOwnerCleaned ? (
          <TouchableOpacity
            style={[styles.btn, styles.btnPrimary]}
            onPress={onMarkCleaned}
            disabled={isSubmitting || spot.status !== 'open'}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#0c120c" />
            ) : (
              <Text style={styles.btnPrimaryText}>
                {isHelp ? t.cleanupSpotMarkHelped : t.cleanupSpotMarkCleaned}
              </Text>
            )}
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity style={styles.btnGhost} onPress={onClose}>
          <Text style={styles.btnGhostText}>{t.creaturePopupClose}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const photoStyles = StyleSheet.create({
  block: {
    width: '100%',
    marginBottom: 10,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.45)',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  frame: {
    width: '100%',
    height: 120,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  frameLarge: {
    height: 180,
  },
  fallback: {
    fontSize: 36,
  },
});

const styles = StyleSheet.create({
  wrap: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    zIndex: 100,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  card: {
    margin: 12,
    padding: 20,
    borderRadius: 16,
    backgroundColor: '#0f1a0f',
    borderWidth: 1,
    borderColor: '#2a4a30',
    alignItems: 'center',
  },
  emoji: { fontSize: 40, marginBottom: 8 },
  title: {
    fontSize: 17,
    fontWeight: '600',
    color: '#e8f5ea',
    textAlign: 'center',
    marginBottom: 8,
  },
  ownerCleanedHint: {
    fontSize: 13,
    color: '#8ab896',
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 18,
  },
  pendingBadge: {
    fontSize: 13,
    fontWeight: '700',
    color: '#9ec5f0',
    marginBottom: 6,
  },
  pendingCleanupBadge: {
    color: '#e8c070',
  },
  pendingHint: {
    fontSize: 12,
    color: 'rgba(158,197,240,0.85)',
    textAlign: 'center',
    marginBottom: 10,
    lineHeight: 18,
  },
  body: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.65)',
    textAlign: 'center',
    marginBottom: 8,
  },
  ownHint: {
    fontSize: 12,
    color: '#8ab896',
    marginBottom: 12,
  },
  rewardLine: {
    fontSize: 13,
    fontWeight: '600',
    color: '#d09050',
    textAlign: 'center',
    marginBottom: 6,
  },
  rewardLineEpic: {
    color: '#e8c97a',
    fontSize: 14,
  },
  rewardHint: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
    textAlign: 'center',
    marginBottom: 10,
  },
  btn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  btnPrimary: { backgroundColor: '#5aad6a' },
  btnPrimaryText: { color: '#0c120c', fontWeight: '700', fontSize: 15 },
  btnDanger: { backgroundColor: 'rgba(180,80,80,0.25)', borderWidth: 1, borderColor: '#8a4040' },
  btnDangerText: { color: '#e8a0a0', fontWeight: '600', fontSize: 15 },
  btnGhost: { marginTop: 4, padding: 10 },
  btnGhostText: { color: 'rgba(255,255,255,0.45)', fontSize: 14 },
});
