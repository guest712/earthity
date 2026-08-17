import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Alert } from '../../lib/ui/appAlert';

import { useHomeRoomState } from '../../features/homeRoom/homeRoom.context';
import { useHomePerfumeState } from '../../features/perfume/homePerfume.context';
import { ROSE_OIL_EXTRACTION_MS, ROSE_OIL_ROSES_INPUT } from '../../features/perfume/perfume.constants';
import {
  activeExtractionJobForTable,
  canStartRoseExtraction,
  collectReadyExtractionJobs,
  extractionJobRemainingMs,
  formatExtractionRemaining,
  startRoseExtractionJob,
} from '../../features/perfume/perfume.logic';
import { useInventory } from '../../features/inventory/inventory.context';
import { formatTemplate } from '../../lib/i18n/formatTemplate';
import type { LanguageCode } from '../../lib/shared/types';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';

type Props = {
  t: LocaleStrings;
  lang: LanguageCode;
};

export default function DomPerfumeExtractionPanel({ t }: Props) {
  const { room } = useHomeRoomState();
  const { homePerfume, persistHomePerfume } = useHomePerfumeState();
  const {
    essentialOils,
    getGardenHarvestCount,
    consumeGardenHarvest,
    setEssentialOilsSnapshot,
  } = useInventory();
  const [now, setNow] = useState(() => Date.now());
  const alertRef = useRef(false);

  const perfumeTables = room.placed.filter((p) => p.itemId === 'perfume_table');
  const table = perfumeTables[0];
  const roseCount = getGardenHarvestCount('rose');
  const oilCount = essentialOils.rose ?? 0;
  const activeJob = table ? activeExtractionJobForTable(homePerfume, table.id, now) : null;
  const remainingMs = activeJob ? extractionJobRemainingMs(activeJob, now) : 0;

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const syncExtraction = useCallback(() => {
    const result = collectReadyExtractionJobs(homePerfume, essentialOils, Date.now());
    if (result.collected === 0) return;
    persistHomePerfume(result.home);
    setEssentialOilsSnapshot(result.essentialOils);
    if (!alertRef.current) {
      alertRef.current = true;
      Alert.alert(t.domPerfumeExtractSuccess);
    }
  }, [essentialOils, homePerfume, persistHomePerfume, setEssentialOilsSnapshot, t]);

  useEffect(() => {
    if (!activeJob) {
      alertRef.current = false;
      return;
    }
    if (remainingMs <= 0) syncExtraction();
  }, [activeJob, remainingMs, syncExtraction]);

  const handleExtract = () => {
    if (!table) return;
    const check = canStartRoseExtraction(roseCount, essentialOils, homePerfume, table.id, now);
    if (!check.ok) {
      if (check.reason === 'not_enough_roses') {
        Alert.alert(formatTemplate(t.domPerfumeNeedRoses, { n: String(ROSE_OIL_ROSES_INPUT) }));
      } else if (check.reason === 'oil_full') {
        Alert.alert(t.domPerfumeOilFull);
      } else if (check.reason === 'busy') {
        Alert.alert(t.domPerfumeExtractBusy);
      }
      return;
    }
    if (!consumeGardenHarvest('rose', ROSE_OIL_ROSES_INPUT)) return;
    alertRef.current = false;
    persistHomePerfume(startRoseExtractionJob(homePerfume, table.id, now));
    Alert.alert(t.domPerfumeExtractStarted);
  };

  if (perfumeTables.length === 0) {
    return <Text style={styles.empty}>{t.domPerfumeNoTable}</Text>;
  }

  const minutes = String(Math.round(ROSE_OIL_EXTRACTION_MS / 60000));

  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>{t.domPerfumeExtractTitle}</Text>
      <Text style={styles.hint}>{t.domPerfumeExtractHint}</Text>
      <View style={styles.row}>
        <Text style={styles.emoji}>🧪</Text>
        <View style={styles.info}>
          <Text style={styles.title}>
            {activeJob ? t.domPerfumeExtractProcessing : t.domPerfumeExtractReady}
          </Text>
          <Text style={styles.sub}>
            {activeJob
              ? formatTemplate(t.domPerfumeExtractTimer, {
                  time: formatExtractionRemaining(remainingMs),
                })
              : formatTemplate(t.domPerfumeExtractRatio, {
                  roses: String(ROSE_OIL_ROSES_INPUT),
                  minutes,
                })}
          </Text>
          <Text style={styles.stock}>
            {formatTemplate(t.domPerfumeExtractStock, {
              roses: String(roseCount),
              oil: String(oilCount),
            })}
          </Text>
        </View>
        {!activeJob ? (
          <Pressable
            style={[styles.btn, roseCount >= ROSE_OIL_ROSES_INPUT && styles.btnActive]}
            onPress={handleExtract}
          >
            <Text style={styles.btnText}>{t.domPerfumeExtractAction}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 8,
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.55)',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  hint: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.4)',
    lineHeight: 16,
    marginBottom: 8,
  },
  empty: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 12,
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3a2a4a',
    backgroundColor: 'rgba(60,40,80,0.25)',
    padding: 12,
  },
  emoji: { fontSize: 32 },
  info: { flex: 1 },
  title: { fontSize: 13, color: '#f0e8f5', fontWeight: '600' },
  sub: { fontSize: 10, color: 'rgba(255,255,255,0.45)', marginTop: 2, lineHeight: 14 },
  stock: { fontSize: 10, color: '#d8c0e8', marginTop: 4 },
  btn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#4a3a5a',
  },
  btnActive: { backgroundColor: '#6a4a8a' },
  btnText: { color: '#f0e8f5', fontSize: 10, fontWeight: '600' },
});
