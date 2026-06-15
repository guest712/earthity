import React from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import type { CleanupSpot } from '../../features/cleanupSpots/cleanupSpot.types';
import { useCleanupSpotPhotoUrl } from '../../lib/home/useCleanupSpotPhotoUrl';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';

function ModerationPhoto({
  label,
  path,
}: {
  label: string;
  path: string | null;
}) {
  const { url, loading } = useCleanupSpotPhotoUrl(path);

  return (
    <View style={styles.photoCol}>
      <Text style={styles.photoLabel}>{label}</Text>
      <View style={styles.photoFrame}>
        {!path ? (
          <Text style={styles.photoMissing}>—</Text>
        ) : loading ? (
          <ActivityIndicator color="#8ab896" />
        ) : url ? (
          <Image source={{ uri: url }} style={styles.photoImage} resizeMode="cover" />
        ) : (
          <Text style={styles.photoMissing}>?</Text>
        )}
      </View>
    </View>
  );
}

type Props = {
  t: LocaleStrings;
  spot: CleanupSpot;
  busy: boolean;
  onApprove: () => void;
  onReject: () => void;
};

export default function ModerationQueueItem({ t, spot, busy, onApprove, onReject }: Props) {
  const isReport = spot.status === 'pending_review';
  const title = isReport
    ? spot.kind === 'help'
      ? t.cleanupSpotHelpTitle
      : t.moderationReportTitle
    : spot.kind === 'help'
      ? t.cleanupSpotHelpTitle
      : t.moderationCleanupTitle;

  return (
    <View style={styles.card}>
      <Text style={styles.badge}>{title}</Text>
      <Text style={styles.meta} numberOfLines={1}>
        {spot.id}
      </Text>

      <View style={styles.photoRow}>
        <ModerationPhoto label={t.cleanupSpotReportPhotoLabel} path={spot.reportPhotoPath} />
        {!isReport ? (
          <ModerationPhoto label={t.cleanupSpotProofPhotoLabel} path={spot.proofPath} />
        ) : null}
      </View>

      {spot.note ? <Text style={styles.note}>{spot.note}</Text> : null}

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.btn, styles.btnApprove]}
          onPress={onApprove}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator color="#0c120c" />
          ) : (
            <Text style={styles.btnApproveText}>{t.moderationApprove}</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btn, styles.btnReject]}
          onPress={onReject}
          disabled={busy}
        >
          <Text style={styles.btnRejectText}>{t.moderationReject}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#0f1a0f',
    borderWidth: 1,
    borderColor: '#2a4a30',
  },
  badge: {
    fontSize: 13,
    fontWeight: '700',
    color: '#9ec5f0',
    marginBottom: 4,
  },
  meta: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.35)',
    marginBottom: 10,
    fontFamily: 'monospace',
  },
  photoRow: {
    flexDirection: 'row',
    gap: 8,
  },
  photoCol: {
    flex: 1,
  },
  photoLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.45)',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  photoFrame: {
    aspectRatio: 1,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  photoMissing: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 18,
  },
  note: {
    marginTop: 8,
    fontSize: 12,
    color: 'rgba(255,255,255,0.55)',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  btn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnApprove: {
    backgroundColor: '#5aad6a',
  },
  btnApproveText: {
    color: '#0c120c',
    fontWeight: '700',
    fontSize: 14,
  },
  btnReject: {
    borderWidth: 1,
    borderColor: '#8a4040',
    backgroundColor: 'rgba(180,80,80,0.2)',
  },
  btnRejectText: {
    color: '#e8a0a0',
    fontWeight: '600',
    fontSize: 14,
  },
});
