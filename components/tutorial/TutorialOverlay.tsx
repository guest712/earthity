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
import Animated, { FadeInUp, FadeOutDown } from 'react-native-reanimated';

import type { TutorialHighlightZone } from '../../features/tutorial/tutorial.types';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import type { TutorialStepId } from '../../lib/shared/types';

type Props = {
  visible: boolean;
  step: TutorialStepId | null;
  highlight: TutorialHighlightZone;
  t: LocaleStrings;
  showSkip: boolean;
  feedReady?: boolean;
  onAdvance: () => void;
  onSkip: () => void;
  onRequestLocation?: () => void;
  locationLoading?: boolean;
  locationDenied?: boolean;
};

function getStepCopy(
  step: TutorialStepId | null,
  t: LocaleStrings,
  feedReady: boolean,
  locationDenied: boolean
): { title: string; body: string; cta: string } {
  switch (step) {
    case 'eva_wakeup':
      return { title: t.tutorialIntroTitle, body: t.tutorialIntroBody, cta: t.tutorialGotIt };
    case 'enable_location':
      return {
        title: t.tutorialEnableLocationTitle,
        body: locationDenied ? t.tutorialLocationDeniedBody : t.tutorialEnableLocationBody,
        cta: t.tutorialEnableLocationCta,
      };
    case 'locate_self':
      return {
        title: t.tutorialLocateSelfTitle,
        body: t.tutorialLocateSelfBody,
        cta: t.tutorialGotIt,
      };
    case 'training_marker':
      return { title: t.tutorialSeeTrashTitle, body: t.tutorialSeeTrashBody, cta: t.tutorialNext };
    case 'training_cleanup':
      return { title: t.tutorialCleanupTitle, body: t.tutorialCleanupBody, cta: t.tutorialNext };
    case 'reward_dobri':
      return { title: t.tutorialRewardTitle, body: t.tutorialRewardBody, cta: t.tutorialNext };
    case 'meet_creature':
      return feedReady
        ? { title: t.tutorialReturnCreatureTitle, body: t.tutorialReturnCreatureBody, cta: t.tutorialNext }
        : { title: t.tutorialMeetCreatureTitle, body: t.tutorialMeetCreatureBody, cta: t.tutorialNext };
    case 'find_feed':
      return { title: t.tutorialFindFeedTitle, body: t.tutorialFindFeedBody, cta: t.tutorialNext };
    case 'care_action':
      return { title: t.tutorialCareTitle, body: t.tutorialCareBody, cta: t.tutorialNext };
    case 'freedom':
      return { title: t.tutorialDoneTitle, body: t.tutorialDoneBody, cta: t.tutorialStartExploring };
    default:
      return { title: '', body: '', cta: t.tutorialNext };
  }
}

export default function TutorialOverlay({
  visible,
  step,
  highlight,
  t,
  showSkip,
  feedReady = false,
  onAdvance,
  onSkip,
  onRequestLocation,
  locationLoading = false,
  locationDenied = false,
}: Props) {
  void highlight;
  const copy = getStepCopy(step, t, feedReady, locationDenied);
  const mapInteractiveStep =
    step === 'training_marker' || step === 'meet_creature' || step === 'find_feed';
  const showPrimaryButton =
    step === 'eva_wakeup' ||
    step === 'enable_location' ||
    step === 'locate_self' ||
    step === 'reward_dobri' ||
    step === 'freedom';
  const isSimulation = step === 'training_marker' || step === 'training_cleanup';

  if (!visible || !step) return null;

  return (
    <View style={styles.root} pointerEvents="box-none">
      {!mapInteractiveStep ? <View style={styles.dim} pointerEvents="auto" /> : null}

      <Animated.View
        key={step}
        entering={FadeInUp.duration(320)}
        exiting={FadeOutDown.duration(200)}
        style={styles.card}
        pointerEvents="auto"
      >
        <View style={styles.speakerRow}>
          <View style={styles.evaHalo}>
            <Image
              source={require('../../assets/images/avatars/earthity.png')}
              style={styles.evaImage}
              resizeMode="cover"
            />
          </View>
          <View style={styles.speakerCopy}>
            <Text style={styles.speakerName}>EVA</Text>
            {isSimulation ? (
              <Text style={styles.simulationBadge}>{t.tutorialSimulationBadge}</Text>
            ) : null}
          </View>
        </View>

        <Text style={styles.title}>{copy.title}</Text>
        <Text style={styles.body}>{copy.body}</Text>

        {showPrimaryButton ? (
          step === 'enable_location' ? (
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={onRequestLocation}
              disabled={locationLoading}
            >
              {locationLoading ? (
                <ActivityIndicator color="#0c120c" />
              ) : (
                <Text style={styles.primaryBtnText}>{copy.cta}</Text>
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.primaryBtn} onPress={onAdvance}>
              <Text style={styles.primaryBtnText}>{copy.cta}</Text>
            </TouchableOpacity>
          )
        ) : (
          <Text style={styles.hint}>{t.tutorialFollowHighlight}</Text>
        )}

        {showSkip || locationDenied ? (
          <Pressable style={styles.skipBtn} onPress={onSkip}>
            <Text style={styles.skipText}>{t.tutorialSkip}</Text>
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2000,
    elevation: 2000,
    justifyContent: 'flex-end',
    paddingHorizontal: 18,
    paddingBottom: 28,
  },
  dim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(5, 12, 8, 0.66)',
  },
  card: {
    backgroundColor: 'rgba(18, 31, 22, 0.97)',
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 18,
    borderWidth: 1,
    borderColor: 'rgba(159, 212, 168, 0.48)',
    shadowColor: '#7de795',
    shadowOpacity: 0.2,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
  },
  speakerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginBottom: 12,
  },
  evaHalo: {
    width: 58,
    height: 58,
    borderRadius: 29,
    padding: 3,
    backgroundColor: '#c9f7b7',
    borderWidth: 1,
    borderColor: '#84dc91',
  },
  evaImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  speakerCopy: { flex: 1, gap: 4 },
  speakerName: {
    color: '#c9f7b7',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2.2,
  },
  simulationBadge: {
    alignSelf: 'flex-start',
    color: '#d6ef9c',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    borderWidth: 1,
    borderColor: 'rgba(214,239,156,0.45)',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  title: {
    color: '#edf9ee',
    fontSize: 21,
    fontWeight: '700',
    marginBottom: 7,
  },
  body: {
    color: '#bfd3c1',
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 15,
  },
  hint: {
    color: '#9fd4a8',
    fontSize: 14,
    fontWeight: '600',
  },
  primaryBtn: {
    backgroundColor: '#c9f7b7',
    borderRadius: 14,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#0c120c',
    fontSize: 16,
    fontWeight: '800',
  },
  skipBtn: {
    marginTop: 10,
    alignItems: 'center',
    paddingVertical: 7,
  },
  skipText: {
    color: '#829887',
    fontSize: 13,
  },
});
