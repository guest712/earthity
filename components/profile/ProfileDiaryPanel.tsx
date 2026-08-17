import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import CreatureCareStage from '../home/CreatureCareStage';
import { CREATURES } from '../../features/creatures/creature.constants';
import { formatTemplate } from '../../lib/i18n/formatTemplate';
import { useTranslation } from '../../lib/i18n/useTranslation';
import { loadSave } from '../../lib/storage/storage';
import type { CareDiaryEntry, LanguageCode } from '../../lib/shared/types';
import type { FirstAnomalyStorySave } from '../../lib/shared/storyQuest.types';

function dateLocaleTag(lang: LanguageCode): string {
  switch (lang) {
    case 'ar':
      return 'ar-SA';
    case 'uk':
      return 'uk-UA';
    case 'de':
      return 'de-DE';
    case 'ru':
      return 'ru-RU';
    default:
      return 'en-US';
  }
}

export default function ProfileDiaryPanel() {
  const { t, lang } = useTranslation();
  const [diary, setDiary] = useState<CareDiaryEntry[]>([]);
  const [firstAnomaly, setFirstAnomaly] = useState<FirstAnomalyStorySave | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const save = await loadSave();
      if (!cancelled) {
        setDiary(save.careDiary || []);
        setFirstAnomaly(save.storyQuests.firstAnomaly);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const getCreature = (id: string) => CREATURES.find((c) => c.id === id);

  return (
    <View style={styles.panel}>
      <Text style={styles.title}>{t.diaryCareTitle}</Text>
      <FlatList
        data={diary}
        keyExtractor={(item) => item.creatureId}
        extraData={lang}
        scrollEnabled={false}
        ListEmptyComponent={
          firstAnomaly?.stage === 'cleansed' ? null : <Text style={styles.empty}>{t.diaryEmpty}</Text>
        }
        renderItem={({ item }) => {
          const creature = getCreature(item.creatureId);
          const name = creature?.label?.[lang] || creature?.label?.en || item.creatureId;
          const localeTag = dateLocaleTag(lang);

          return (
            <View style={styles.card}>
              <Text style={styles.name}>{name}</Text>
              <Text style={styles.meta}>
                {t.diaryFirstSeen} {new Date(item.firstSeenAt).toLocaleDateString(localeTag)}
              </Text>
              <Text style={styles.meta}>
                {formatTemplate(t.diaryCareCount, { count: item.interactions })}
              </Text>
              <CreatureCareStage t={t} interactions={item.interactions} compact />
            </View>
          );
        }}
      />
      {firstAnomaly?.stage === 'cleansed' ? (
        <View style={styles.anomalySection}>
          <Text style={styles.title}>{t.diaryAnomalyTitle}</Text>
          <View style={[styles.card, styles.anomalyCard]}>
            <View style={styles.anomalyIcon}>
              <Text style={styles.anomalyIconText}>✦</Text>
            </View>
            <View style={styles.anomalyCopy}>
              <Text style={styles.name}>{t.diaryAnomalyName}</Text>
              {firstAnomaly.firstCleansedAt ? (
                <Text style={styles.meta}>
                  {t.diaryAnomalyCleansed}{' '}
                  {new Date(firstAnomaly.firstCleansedAt).toLocaleDateString(dateLocaleTag(lang))}
                </Text>
              ) : null}
              <Text style={styles.meta}>
                {formatTemplate(t.diaryAnomalyCount, { count: firstAnomaly.cleansedCount })}
              </Text>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { width: '100%' },
  title: { fontSize: 20, color: '#e8e4d8', marginBottom: 14, fontWeight: '600' },
  empty: { color: 'rgba(255,255,255,0.4)', textAlign: 'center', marginTop: 24 },
  card: {
    padding: 12,
    marginBottom: 10,
    borderRadius: 10,
    backgroundColor: '#1e3020',
    borderWidth: 1,
    borderColor: '#243828',
  },
  name: { fontSize: 16, color: '#e8e4d8', fontWeight: '600' },
  meta: { color: '#8aab8a', marginTop: 4 },
  anomalySection: { marginTop: 16 },
  anomalyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: '#55743c',
    backgroundColor: '#192719',
  },
  anomalyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#d9ff9e',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  anomalyIconText: { color: '#34532c', fontSize: 25, fontWeight: '800' },
  anomalyCopy: { flex: 1 },
});
