import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Alert } from '../../lib/ui/appAlert';

import {
  COMPOST_BIO_INPUT,
  COMPOST_FEED_OUTPUT,
  COMPOST_FERTILIZER_OUTPUT,
} from '../../features/garden/compost.constants';
import {
  activeCompostJobForBin,
  canStartCompost,
  collectReadyCompostJobs,
  compostJobRemainingMs,
  formatCompostRemaining,
  startCompostJob,
} from '../../features/garden/compost.logic';
import { useHomeGardenState } from '../../features/garden/homeGarden.context';
import { useHomeRoomState } from '../../features/homeRoom/homeRoom.context';
import { useInventory } from '../../features/inventory/inventory.context';
import { formatTemplate } from '../../lib/i18n/formatTemplate';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';

type Props = {
  t: LocaleStrings;
};

export default function DomCompostStationPanel({ t }: Props) {
  const { garden, persistGarden } = useHomeGardenState();
  const { room } = useHomeRoomState();
  const { resources, consumeTrash, setResourcesSnapshot } = useInventory();
  const [now, setNow] = useState(() => Date.now());
  const alertRef = useRef(false);

  const compostBin = room.placed.find((item) => item.itemId === 'compost_bin');
  const activeJob = compostBin
    ? activeCompostJobForBin(garden, compostBin.id, now)
    : null;
  const remainingMs = activeJob ? compostJobRemainingMs(activeJob, now) : 0;
  const bioCount = resources.trash.bio;
  const fertilizerCount = resources.fertilizer ?? 0;

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const syncRewards = useCallback(() => {
    const result = collectReadyCompostJobs(garden, resources, Date.now());
    if (result.collected === 0) return;
    persistGarden(result.garden);
    setResourcesSnapshot(result.resources);
    if (!alertRef.current) {
      alertRef.current = true;
      Alert.alert(
        formatTemplate(t.domGardenCompostSuccess, {
          fertilizer: String(COMPOST_FERTILIZER_OUTPUT),
          feed: String(COMPOST_FEED_OUTPUT),
        })
      );
    }
  }, [garden, persistGarden, resources, setResourcesSnapshot, t]);

  useEffect(() => {
    if (!activeJob) {
      alertRef.current = false;
      return;
    }
    if (remainingMs <= 0) syncRewards();
  }, [activeJob, remainingMs, syncRewards]);

  const handleStart = () => {
    if (!compostBin) return;
    const check = canStartCompost(bioCount, resources, garden, compostBin.id, now);
    if (!check.ok) {
      if (check.reason === 'not_enough_bio') {
        Alert.alert(
          formatTemplate(t.domGardenCompostNeedBio, {
            n: String(COMPOST_BIO_INPUT),
          })
        );
      } else if (check.reason === 'fertilizer_full') {
        Alert.alert(t.domGardenCompostFertilizerFull);
      } else if (check.reason === 'feed_full') {
        Alert.alert(t.domGardenCompostFeedFull);
      } else {
        Alert.alert(t.domGardenCompostBusy);
      }
      return;
    }

    if (!consumeTrash('bio', COMPOST_BIO_INPUT)) return;
    alertRef.current = false;
    persistGarden(startCompostJob(garden, compostBin.id, now));
    Alert.alert(t.domGardenCompostStarted);
  };

  if (!compostBin) {
    return <Text style={styles.empty}>{t.domGardenNoComposter}</Text>;
  }

  return (
    <View style={styles.card}>
      <Text style={styles.emoji}>♻️</Text>
      <View style={styles.info}>
        <Text style={styles.title}>
          {activeJob ? t.domGardenCompostProcessing : t.domGardenCompostReady}
        </Text>
        <Text style={styles.sub}>
          {activeJob
            ? formatTemplate(t.domGardenCompostTimer, {
                time: formatCompostRemaining(remainingMs),
              })
            : formatTemplate(t.domGardenCompostRatio, {
                bio: String(COMPOST_BIO_INPUT),
                fertilizer: String(COMPOST_FERTILIZER_OUTPUT),
                feed: String(COMPOST_FEED_OUTPUT),
                minutes: '15',
              })}
        </Text>
        <Text style={styles.stock}>
          {formatTemplate(t.domGardenCompostStock, {
            bio: String(bioCount),
            fertilizer: String(fertilizerCount),
          })}
        </Text>
      </View>
      {!activeJob ? (
        <Pressable
          style={[styles.button, bioCount >= COMPOST_BIO_INPUT && styles.buttonActive]}
          onPress={handleStart}
        >
          <Text style={styles.buttonText}>{t.domGardenCompostAction}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 12,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3a4a2a',
    backgroundColor: 'rgba(60,80,40,0.2)',
    padding: 12,
  },
  emoji: { fontSize: 32 },
  info: { flex: 1 },
  title: { fontSize: 13, color: '#e8f5ea', fontWeight: '600' },
  sub: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.45)',
    marginTop: 2,
    lineHeight: 14,
  },
  stock: { fontSize: 10, color: '#c8efd0', marginTop: 4 },
  button: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#3a4a2a',
  },
  buttonActive: { backgroundColor: '#3d6a2d' },
  buttonText: { color: '#e8f5ea', fontSize: 10, fontWeight: '600' },
});
