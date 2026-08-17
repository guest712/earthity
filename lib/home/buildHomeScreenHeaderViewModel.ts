import type { StyleProp, ViewStyle } from 'react-native';

import { FLAG } from '../i18n/i18n';
import type { LocaleStrings } from '../i18n/locale-strings';
import { getLevelName } from '../shared/game-utils';
import type { EnergySave, LanguageCode } from '../shared/types';
import type { HomeScreenHeaderViewModel } from './useHomeScreen.types';

export function computeXpProgress(xp: number): {
  nextXp: number;
  prevXp: number;
  xpProgress: number;
} {
  const nextXp = xp < 50 ? 50 : xp < 150 ? 150 : xp < 300 ? 300 : 500;
  const prevXp = xp < 50 ? 0 : xp < 150 ? 50 : xp < 300 ? 150 : 300;
  const xpProgress = Math.min(100, ((xp - prevXp) / (nextXp - prevXp)) * 100);
  return { nextXp, prevXp, xpProgress };
}

export function buildHomeScreenHeaderViewModel(input: {
  lang: LanguageCode;
  xp: number;
  streak: number;
  dobri: number;
  deeds: number;
  energy: EnergySave;
  t: LocaleStrings;
  rewardAnimStyle: StyleProp<ViewStyle>;
}): HomeScreenHeaderViewModel {
  const { nextXp, xpProgress } = computeXpProgress(input.xp);

  return {
    level: getLevelName(input.xp, input.t),
    streak: input.streak,
    dobri: input.dobri,
    deeds: input.deeds,
    xp: input.xp,
    nextXp,
    xpProgress,
    energy: input.energy.current,
    maxEnergy: input.energy.max,
    dobrikiLabel: input.t.dobriki,
    deedsLabel: input.t.deeds,
    flag: FLAG[input.lang],
    rewardAnimStyle: input.rewardAnimStyle,
  };
}
