import { useEffect } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import type { EnergyJourneyNotice } from '../../features/energy/energy.context';
import { HOME_UNLOCK_TRACE_TARGET } from '../../features/energy/energy.logic';
import { getAvatarById } from '../../features/profile/avatar.constants';
import { getStrings } from '../../lib/i18n/useTranslation';
import type { HomeOrigin, LanguageCode } from '../../lib/shared/types';

export default function EnergyJourneyOverlay({
  notice,
  lang,
  collected,
  homeOrigin,
  onDismiss,
  onOpenHome,
}: {
  notice: EnergyJourneyNotice | null;
  lang: LanguageCode;
  collected: number;
  homeOrigin: HomeOrigin;
  onDismiss: () => void;
  onOpenHome: () => void;
}) {
  const isMilestone = notice === 'energy_exhausted' || notice === 'home_ready';
  const t = getStrings(lang);
  const eva = getAvatarById('earthity');

  useEffect(() => {
    if (!notice || isMilestone) return;
    const timer = setTimeout(onDismiss, 4_000);
    return () => clearTimeout(timer);
  }, [isMilestone, notice, onDismiss]);

  if (!notice) return null;
  const title =
    notice === 'first_trace'
      ? t.energyJourneyFirstTitle
      : notice === 'materials_question'
        ? t.energyJourneySecondTitle
        : notice === 'energy_exhausted'
          ? t.energyJourneyEmptyTitle
          : t.energyJourneyReadyTitle;
  const body =
    notice === 'first_trace'
      ? t.energyJourneyFirstBody
      : notice === 'materials_question'
        ? t.energyJourneySecondBody
        : notice === 'energy_exhausted'
          ? homeOrigin === 'unselected'
            ? t.energyJourneyEmptyBody
            : t.energyJourneyRestBody
          : t.energyJourneyReadyBody;

  return (
    <View style={[styles.card, isMilestone && styles.cardMilestone]}>
      {eva ? <Image source={eva.image} style={styles.eva} resizeMode="contain" /> : null}
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{title}</Text>
          <Pressable onPress={onDismiss} hitSlop={10}>
            <Text style={styles.close}>×</Text>
          </Pressable>
        </View>
        <Text style={styles.body}>{body}</Text>
        <Text style={styles.progress}>
          {t.energyJourneyObjective}: {Math.min(collected, HOME_UNLOCK_TRACE_TARGET)}/{HOME_UNLOCK_TRACE_TARGET}
        </Text>
        {isMilestone ? (
          <Pressable style={styles.cta} onPress={onOpenHome}>
            <Text style={styles.ctaText}>{t.energyJourneyOpenHome}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    top: 106,
    left: 14,
    right: 14,
    zIndex: 80,
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: 18,
    backgroundColor: 'rgba(21,39,25,0.96)',
    borderWidth: 1,
    borderColor: 'rgba(134,222,145,0.58)',
    shadowColor: '#000',
    shadowOpacity: 0.32,
    shadowRadius: 12,
    elevation: 12,
  },
  cardMilestone: {
    top: 124,
    borderColor: '#a7ee87',
    backgroundColor: 'rgba(27,55,31,0.98)',
  },
  eva: { width: 54, height: 54, borderRadius: 27 },
  content: { flex: 1, gap: 5 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { flex: 1, color: '#dff8d4', fontSize: 15, fontWeight: '800' },
  close: { color: 'rgba(255,255,255,0.55)', fontSize: 22, lineHeight: 22 },
  body: { color: 'rgba(239,249,238,0.82)', fontSize: 12, lineHeight: 17 },
  progress: { color: '#9cdb91', fontSize: 11, fontWeight: '700' },
  cta: {
    marginTop: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: '#9fdf78',
  },
  ctaText: { color: '#102315', fontSize: 12, fontWeight: '900' },
});
