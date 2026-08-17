import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { alertCleanupActionError } from '../../lib/home/cleanupActionAlerts';
import { SafeAreaView } from 'react-native-safe-area-context';

import ModerationQueueItem from '../../components/moderation/ModerationQueueItem';
import type { CleanupSpot } from '../../features/cleanupSpots/cleanupSpot.types';
import type { CleanupActionErrorCode } from '../../features/cleanupSpots/cleanupActionError';
import { useTranslation } from '../../lib/i18n/useTranslation';
import {
  approveCleanupSpot,
  approveReportSpot,
  fetchModerationQueue,
  isCurrentUserModerator,
  rejectCleanupSpot,
  rejectReportSpot,
} from '../../lib/supabase/moderation';

export default function ModerationScreen() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [queue, setQueue] = useState<CleanupSpot[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const mod = await isCurrentUserModerator();
      setAllowed(mod);
      if (!mod) {
        setQueue([]);
        return;
      }
      const items = await fetchModerationQueue();
      setQueue(items);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const runAction = useCallback(
    async (spot: CleanupSpot, action: 'approve' | 'reject') => {
      setBusyId(spot.id);
      try {
        let result: { ok: boolean; errorCode: CleanupActionErrorCode | null } = {
          ok: false,
          errorCode: 'unknown',
        };
        if (spot.status === 'pending_review') {
          result = action === 'approve' ? await approveReportSpot(spot.id) : await rejectReportSpot(spot.id);
        } else if (spot.status === 'pending_cleanup') {
          result =
            action === 'approve' ? await approveCleanupSpot(spot.id) : await rejectCleanupSpot(spot.id);
        } else {
          alertCleanupActionError(t, 'already_processed');
          return;
        }
        if (!result.ok) {
          alertCleanupActionError(t, result.errorCode ?? 'unknown');
          return;
        }
        setQueue((prev) => prev.filter((s) => s.id !== spot.id));
      } finally {
        setBusyId(null);
      }
    },
    [t]
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator color="#5aad6a" size="large" />
      </SafeAreaView>
    );
  }

  if (!allowed) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.back}>{t.moderationBack}</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.centered}>
          <Text style={styles.denied}>{t.moderationNotAllowed}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>{t.moderationBack}</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{t.moderationScreenTitle}</Text>
        <Text style={styles.count}>{queue.length}</Text>
      </View>

      <FlatList
        data={queue}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} tintColor="#5aad6a" />
        }
        ListEmptyComponent={
          <View style={styles.centered}>
            <Text style={styles.empty}>{t.moderationEmpty}</Text>
          </View>
        }
        renderItem={({ item }) => (
          <ModerationQueueItem
            t={t}
            spot={item}
            busy={busyId === item.id}
            onApprove={() => void runAction(item, 'approve')}
            onReject={() => void runAction(item, 'reject')}
          />
        )}
        contentContainerStyle={queue.length === 0 ? styles.listEmpty : styles.list}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#071C1C' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1e3020',
  },
  back: { color: '#5aad6a', fontSize: 15 },
  title: { flex: 1, color: '#e8f5ea', fontSize: 17, fontWeight: '600' },
  count: { color: 'rgba(255,255,255,0.45)', fontSize: 14 },
  list: { paddingTop: 12, paddingBottom: 24 },
  listEmpty: { flexGrow: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  empty: { color: 'rgba(255,255,255,0.45)', fontSize: 15, textAlign: 'center' },
  denied: { color: 'rgba(255,255,255,0.5)', fontSize: 15, textAlign: 'center' },
});
