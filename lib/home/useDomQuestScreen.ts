import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useInventory } from '../../features/inventory/inventory.context';
import { LANGS } from '../i18n/i18n';
import { useAppLanguage } from '../i18n/LanguageContext';
import { getSave, patchSave } from '../storage/save.repository';
import type { LanguageCode, Quest } from '../shared/types';
import { useHomeQuestFlow } from './useHomeQuestFlow';
import { useHomeQuestLists } from './useHomeQuestLists';
import { useHomeRewardFeedback } from './useHomeRewardFeedback';

const QUEST_SAVE_DEBOUNCE_MS = 500;
const COOLDOWN_TICK_MS = 60_000;

export function useDomQuestScreen() {
  const { lang } = useAppLanguage();
  const { drops } = useInventory();
  const [completed, setCompleted] = useState<number[]>([]);
  const [homeQuestCompletedAt, setHomeQuestCompletedAt] = useState<Record<string, number>>({});
  const [now, setNow] = useState(() => Date.now());
  const [selected, setSelected] = useState<Quest | null>(null);
  const [dobri, setDobri] = useState(0);
  const [totalDobri, setTotalDobri] = useState(0);
  const [xp, setXp] = useState(0);
  const [deeds, setDeeds] = useState(0);
  const [outdoorDeeds, setOutdoorDeeds] = useState(0);
  const [homeDeeds, setHomeDeeds] = useState(0);
  const [petDeeds, setPetDeeds] = useState(0);
  const [testDeeds, setTestDeeds] = useState(0);
  const [streak, setStreak] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const applySave = useCallback((save: Awaited<ReturnType<typeof getSave>>) => {
    setCompleted(save.completed);
    setHomeQuestCompletedAt(save.homeQuestCompletedAt ?? {});
    setDobri(save.dobri);
    setTotalDobri(save.totalDobri || save.dobri || 0);
    setXp(save.xp);
    setDeeds(save.deeds);
    setOutdoorDeeds(save.outdoorDeeds);
    setHomeDeeds(save.homeDeeds);
    setPetDeeds(save.petDeeds);
    setTestDeeds(save.testDeeds);
    setStreak(save.streak || 0);
    setNow(Date.now());
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      void (async () => {
        try {
          const save = await getSave();
          if (!cancelled) {
            applySave(save);
            setHydrated(true);
          }
        } catch {
          if (!cancelled) setHydrated(true);
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [applySave])
  );

  useFocusEffect(
    useCallback(() => {
      setNow(Date.now());
      const id = setInterval(() => setNow(Date.now()), COOLDOWN_TICK_MS);
      return () => clearInterval(id);
    }, [])
  );

  const { filteredQuests, lockedQuests, cooldownQuests } = useHomeQuestLists(
    'home',
    completed,
    drops,
    homeQuestCompletedAt,
    now
  );
  const localeStrings = lang ? LANGS[lang] : null;
  const { animateReward, playRewardSound } = useHomeRewardFeedback();

  const questFlow = useHomeQuestFlow({
    localeStrings,
    lang,
    selected,
    completed,
    dobri,
    totalDobri,
    xp,
    deeds,
    outdoorDeeds,
    homeDeeds,
    petDeeds,
    testDeeds,
    streak,
    setSelected,
    setCompleted,
    setHomeQuestCompletedAt,
    setDobri,
    setTotalDobri,
    setXp,
    setDeeds,
    setOutdoorDeeds,
    setHomeDeeds,
    setPetDeeds,
    setTestDeeds,
    animateReward,
    playRewardSound,
  });

  const questSavePatch = useMemo(
    () => ({
      completed,
      homeQuestCompletedAt,
      dobri,
      totalDobri,
      xp,
      deeds,
      outdoorDeeds,
      homeDeeds,
      petDeeds,
      testDeeds,
      streak,
    }),
    [
      completed,
      homeQuestCompletedAt,
      dobri,
      totalDobri,
      xp,
      deeds,
      outdoorDeeds,
      homeDeeds,
      petDeeds,
      testDeeds,
      streak,
    ]
  );

  useEffect(() => {
    if (!hydrated) return;

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      void patchSave(questSavePatch).catch((e) => {
        console.warn('Dom quest save error', e);
      });
    }, QUEST_SAVE_DEBOUNCE_MS);

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [hydrated, questSavePatch]);

  const t = localeStrings ?? LANGS.en;
  const resolvedLang = (lang ?? 'en') as LanguageCode;

  return {
    t,
    lang: resolvedLang,
    filteredQuests,
    lockedQuests,
    cooldownQuests,
    drops,
    selected,
    setSelected,
    questFlow,
  };
}
