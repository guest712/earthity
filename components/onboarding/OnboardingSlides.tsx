import { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTranslation } from '../../lib/i18n/useTranslation';

const SLIDE_EMOJI = ['🌍', '🪙', '🗺️', '⚠️', '☯'] as const;

type Props = {
  onDone: () => void;
};

export default function OnboardingSlides({ onDone }: Props) {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);

  const slides = useMemo(
    () => [
      { emoji: SLIDE_EMOJI[0], title: t.onboardingWelcomeTitle, text: t.onboardingWelcomeText },
      { emoji: SLIDE_EMOJI[1], title: t.onboardingDobriTitle, text: t.onboardingDobriText },
      { emoji: SLIDE_EMOJI[2], title: t.onboardingHowTitle, text: t.onboardingHowText },
      { emoji: SLIDE_EMOJI[3], title: t.onboardingSafetyTitle, text: t.onboardingSafetyText },
      { emoji: SLIDE_EMOJI[4], title: t.onboardingPrincipleTitle, text: t.onboardingPrincipleText },
    ],
    [t],
  );

  const slide = slides[step];
  const isLast = step === slides.length - 1;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.dots}>
          {slides.map((_, i) => (
            <View key={i} style={[styles.dot, i === step && styles.dotActive]} />
          ))}
        </View>

        <View style={styles.slide}>
          <Text style={styles.emoji}>{slide.emoji}</Text>
          <Text style={styles.title}>{slide.title}</Text>
          <Text style={styles.text}>{slide.text}</Text>
        </View>

        <View style={styles.buttons}>
          <TouchableOpacity
            style={styles.btnMain}
            onPress={() => (isLast ? onDone() : setStep((s) => s + 1))}
          >
            <Text style={styles.btnMainText}>{isLast ? t.onboardingStart : t.onboardingNext}</Text>
          </TouchableOpacity>

          {step > 0 && (
            <TouchableOpacity style={styles.btnBack} onPress={() => setStep((s) => s - 1)}>
              <Text style={styles.btnBackText}>{t.back}</Text>
            </TouchableOpacity>
          )}

          {!isLast && (
            <TouchableOpacity style={styles.btnSkip} onPress={onDone}>
              <Text style={styles.btnSkipText}>{t.onboardingSkip}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0c120c' },
  content: { flex: 1, padding: 28, justifyContent: 'space-between' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingTop: 20 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#1e3020' },
  dotActive: { backgroundColor: '#5aad6a', width: 20 },
  slide: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 },
  emoji: { fontSize: 72 },
  title: { fontSize: 28, fontWeight: '400', color: '#e8e4d8', textAlign: 'center', lineHeight: 36 },
  text: { fontSize: 15, color: '#8aab8a', textAlign: 'center', lineHeight: 24, maxWidth: 300 },
  buttons: { gap: 10, paddingBottom: 20 },
  btnMain: { backgroundColor: '#2d6a3f', borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  btnMainText: { color: 'white', fontSize: 16, fontWeight: '600' },
  btnBack: { paddingVertical: 12, alignItems: 'center' },
  btnBackText: { color: 'rgba(255,255,255,0.4)', fontSize: 14 },
  btnSkip: { paddingVertical: 8, alignItems: 'center' },
  btnSkipText: { color: 'rgba(255,255,255,0.3)', fontSize: 13 },
});
