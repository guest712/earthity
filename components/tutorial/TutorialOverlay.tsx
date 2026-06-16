import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';

import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import type { TutorialStepId } from '../../lib/shared/types';

import type { TutorialHighlightZone } from '../../features/tutorial/tutorial.types';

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
};

type Rect = { x: number; y: number; width: number; height: number };

function getHighlightRect(zone: TutorialHighlightZone, width: number, height: number): Rect | null {
  const headerH = 72;
  const mapTop = headerH + 8;
  const mapH = height * 0.42;
  const stripH = 56;

  switch (zone) {
    case 'map':
      return { x: 12, y: mapTop, width: width - 24, height: mapH };
    case 'tutorial_trash':
      return {
        x: width * 0.35,
        y: mapTop + mapH * 0.35,
        width: width * 0.3,
        height: mapH * 0.25,
      };
    case 'cleanup_confirm':
      return {
        x: 24,
        y: height * 0.55,
        width: width - 48,
        height: height * 0.22,
      };
    case 'header_dobri':
      return { x: width * 0.45, y: 8, width: width * 0.45, height: headerH };
    case 'resource_strip':
      return {
        x: 12,
        y: mapTop + mapH - stripH - 8,
        width: width - 24,
        height: stripH + 16,
      };
    case 'creature_marker':
      return {
        x: width * 0.3,
        y: mapTop + mapH * 0.3,
        width: width * 0.4,
        height: mapH * 0.35,
      };
    case 'care_button':
      return {
        x: 24,
        y: height * 0.58,
        width: width - 48,
        height: 72,
      };
    case 'none':
    default:
      return null;
  }
}

function getStepCopy(
  step: TutorialStepId | null,
  t: LocaleStrings,
  feedReady: boolean
): { title: string; body: string; cta: string } {
  switch (step) {
    case 'enable_location':
      return { title: t.tutorialEnableLocationTitle, body: t.tutorialEnableLocationBody, cta: t.tutorialEnableLocationCta };
    case 'intro':
      return { title: t.tutorialIntroTitle, body: t.tutorialIntroBody, cta: t.tutorialGotIt };
    case 'see_trash':
      return { title: t.tutorialSeeTrashTitle, body: t.tutorialSeeTrashBody, cta: t.tutorialNext };
    case 'cleanup_sheet':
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
    case 'done':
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
  locationLoading,
}: Props) {
  const { width, height } = useWindowDimensions();
  const spotlight = getHighlightRect(highlight, width, height);
  const copy = getStepCopy(step, t, feedReady);
  const isEventStep =
    step === 'see_trash' || step === 'meet_creature' || step === 'find_feed' || step === 'care_action';
  const showPrimaryButton =
    step === 'enable_location' || step === 'intro' || step === 'reward_dobri' || step === 'done';
  const blocksMap = !isEventStep && step !== 'cleanup_sheet';

  if (!visible || !step) return null;

  return (
    <View style={styles.root} pointerEvents="box-none">
      {blocksMap ? <View style={styles.dim} pointerEvents="auto" /> : null}

      {spotlight && blocksMap ? (
        <View
          pointerEvents="none"
          style={[
            styles.spotlightRing,
            {
              left: spotlight.x - 4,
              top: spotlight.y - 4,
              width: spotlight.width + 8,
              height: spotlight.height + 8,
            },
          ]}
        />
      ) : null}

      <View style={[styles.card, { bottom: height * 0.08 }]} pointerEvents="auto">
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
        ) : isEventStep ? (
          <Text style={styles.hint}>{t.tutorialFollowHighlight}</Text>
        ) : null}

        {showSkip ? (
          <Pressable style={styles.skipBtn} onPress={onSkip}>
            <Text style={styles.skipText}>{t.tutorialSkip}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2000,
    elevation: 2000,
  },
  dim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(8, 14, 10, 0.72)',
  },
  spotlightRing: {
    position: 'absolute',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#9fd4a8',
    backgroundColor: 'transparent',
  },
  card: {
    position: 'absolute',
    left: 20,
    right: 20,
    backgroundColor: '#152018',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: '#2a4030',
  },
  title: {
    color: '#e8f5ea',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  body: {
    color: '#b8cdb9',
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 16,
  },
  hint: {
    color: '#8ab896',
    fontSize: 14,
    fontStyle: 'italic',
  },
  primaryBtn: {
    backgroundColor: '#9fd4a8',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: {
    color: '#0c120c',
    fontSize: 16,
    fontWeight: '700',
  },
  skipBtn: {
    marginTop: 14,
    alignItems: 'center',
    paddingVertical: 8,
  },
  skipText: {
    color: '#7a9480',
    fontSize: 14,
  },
});
