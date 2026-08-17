import { useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { getAvatarById } from '../../features/profile/avatar.constants';
import { getStrings } from '../../lib/i18n/useTranslation';
import type { HomeOrigin, LanguageCode } from '../../lib/shared/types';
import { DevToolsLayer } from '../../lib/dev/DevToolsHostContext';

type SelectableOrigin = Exclude<HomeOrigin, 'unselected' | 'legacy'>;

export default function HomeOriginChoice({
  visible,
  lang,
  onChoose,
}: {
  visible: boolean;
  lang: LanguageCode;
  onChoose: (origin: SelectableOrigin) => Promise<void>;
}) {
  const [submitting, setSubmitting] = useState<SelectableOrigin | null>(null);
  const t = getStrings(lang);
  const eva = getAvatarById('earthity');

  const choose = async (origin: SelectableOrigin) => {
    if (submitting) return;
    setSubmitting(origin);
    try {
      await onChoose(origin);
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <Modal visible={visible} animationType="fade" transparent>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.evaRow}>
            {eva ? <Image source={eva.image} style={styles.eva} resizeMode="contain" /> : null}
            <View style={styles.heading}>
              <Text style={styles.eyebrow}>{t.homeOriginEyebrow}</Text>
              <Text style={styles.title}>{t.homeOriginTitle}</Text>
            </View>
          </View>
          <Text style={styles.body}>{t.homeOriginBody}</Text>

          <Pressable
            disabled={Boolean(submitting)}
            style={[styles.option, styles.optionRecommended]}
            onPress={() => void choose('abandoned')}
          >
            <View style={styles.optionTitleRow}>
              <Text style={styles.optionEmoji}>🏚️</Text>
              <Text style={styles.optionTitle}>{t.homeOriginAbandoned}</Text>
              <Text style={styles.badge}>{t.homeOriginRecommended}</Text>
            </View>
            <Text style={styles.optionBody}>{t.homeOriginAbandonedBody}</Text>
          </Pressable>

          <Pressable
            disabled={Boolean(submitting)}
            style={styles.option}
            onPress={() => void choose('custom')}
          >
            <View style={styles.optionTitleRow}>
              <Text style={styles.optionEmoji}>📐</Text>
              <Text style={styles.optionTitle}>{t.homeOriginCustom}</Text>
            </View>
            <Text style={styles.optionBody}>{t.homeOriginCustomBody}</Text>
          </Pressable>

          <Text style={styles.restHint}>ϟ {t.homeOriginRestHint}</Text>
        </View>
        <DevToolsLayer />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 18,
    backgroundColor: 'rgba(4,10,5,0.84)',
  },
  sheet: {
    padding: 18,
    borderRadius: 24,
    backgroundColor: '#142218',
    borderWidth: 1,
    borderColor: 'rgba(139,218,126,0.48)',
    gap: 12,
  },
  evaRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  eva: { width: 68, height: 68, borderRadius: 34 },
  heading: { flex: 1 },
  eyebrow: { color: '#9bd67d', fontSize: 10, fontWeight: '900', letterSpacing: 1.1 },
  title: { color: '#eff9ec', fontSize: 22, lineHeight: 27, fontWeight: '800', marginTop: 3 },
  body: { color: 'rgba(239,249,236,0.72)', fontSize: 13, lineHeight: 18 },
  option: {
    padding: 14,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.045)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    gap: 7,
  },
  optionRecommended: {
    backgroundColor: 'rgba(102,166,91,0.14)',
    borderColor: 'rgba(159,223,120,0.52)',
  },
  optionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  optionEmoji: { fontSize: 23 },
  optionTitle: { flex: 1, color: '#f0faed', fontSize: 16, fontWeight: '800' },
  optionBody: { color: 'rgba(235,246,232,0.7)', fontSize: 12, lineHeight: 17 },
  badge: {
    color: '#173018',
    backgroundColor: '#9fdf78',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9,
    fontSize: 9,
    fontWeight: '900',
  },
  restHint: { color: '#b8f0a8', textAlign: 'center', fontSize: 12, fontWeight: '700' },
});
