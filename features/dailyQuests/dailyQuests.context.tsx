import React, {

  createContext,

  useCallback,

  useContext,

  useEffect,

  useMemo,

  useRef,

  useState,

} from 'react';

import { AppState, Platform, StyleSheet, View, type AppStateStatus } from 'react-native';



import NewDayBanner from '../../components/daily/NewDayBanner';

import { LANGS } from '../../lib/i18n/i18n';

import { useAppLanguage } from '../../lib/i18n/LanguageContext';

import { loadSave, updateSave } from '../../lib/storage/storage';
import { useFeatureGate } from '../../lib/tutorial/FeatureGateContext';

import {

  claimDailyQuestByKind,

  ensureDailyQuestsForToday,

  getLocalDayKey,

  incrementDailyQuestProgress,

} from '../../lib/shared/daily-engine';

import {

  claimWeeklyQuestByKind,

  ensureWeeklyQuestsForWeek,

  getLocalWeekKey,

  incrementWeeklyQuestProgress,

} from '../../lib/shared/weekly-engine';

import type {

  DailyQuestKind,

  DailyQuestsSave,

  LanguageCode,

  WeeklyQuestsSave,

} from '../../lib/shared/types';



const PEDOMETER_POLL_MS = 12_000;

const AVG_STEP_LENGTH_M = 0.78;

const MAX_WALK_DELTA_PER_TICK_M = 800;



type PedometerModule = {

  isAvailableAsync: () => Promise<boolean>;

  requestPermissionsAsync: () => Promise<{ status: string }>;

  getStepCountAsync: (start: Date, end: Date) => Promise<{ steps: number }>;

};



let pedometerLoad: Promise<PedometerModule | null> | null = null;

function loadPedometerModule(): Promise<PedometerModule | null> {

  if (!pedometerLoad) {

    pedometerLoad = (async () => {

      try {

        const m = await import('expo-sensors');

        return m.Pedometer;

      } catch {

        return null;

      }

    })();

  }

  return pedometerLoad;

}



type WalkTrackingKind = 'pending' | 'pedometer' | 'gps';



type ClaimResult = {

  ok: boolean;

  rewardDobri: number;

  rewardXp: number;

  kind: DailyQuestKind;

};



type DailyQuestsApi = {

  state: DailyQuestsSave;

  weeklyState: WeeklyQuestsSave;

  isHydrated: boolean;

  walkTrackingKind: WalkTrackingKind;

  claimableCount: number;

  weeklyClaimableCount: number;

  increment: (kind: DailyQuestKind, amount?: number) => void;

  claim: (kind: DailyQuestKind) => ClaimResult;

  claimWeekly: (kind: DailyQuestKind) => ClaimResult;

};



const DailyQuestsContext = createContext<DailyQuestsApi | undefined>(undefined);



export function DailyQuestsProvider({ children }: { children: React.ReactNode }) {

  const { lang } = useAppLanguage();

  const tStrings = LANGS[(lang ?? 'en') as LanguageCode];
  const { isFeatureUnlocked } = useFeatureGate();
  const dailyEnabled = isFeatureUnlocked('daily');
  const allowedDailyKinds = useMemo<DailyQuestKind[]>(
    () => [
      'walk_meters',
      'feed_animals',
      'collect_trash',
      'collect_feed',
      ...(isFeatureUnlocked('garden') ? (['water_flowers'] as DailyQuestKind[]) : []),
      ...(isFeatureUnlocked('workbench') ? (['do_crafts'] as DailyQuestKind[]) : []),
    ],
    [isFeatureUnlocked]
  );



  const [state, setState] = useState<DailyQuestsSave>(() =>

    ensureDailyQuestsForToday(null)

  );

  const [weeklyState, setWeeklyState] = useState<WeeklyQuestsSave>(() =>

    ensureWeeklyQuestsForWeek(null)

  );

  const [isHydrated, setIsHydrated] = useState(false);

  const [bannerVisible, setBannerVisible] = useState(false);

  const [walkTrackingKind, setWalkTrackingKind] =

    useState<WalkTrackingKind>('pending');



  const lastDateRef = useRef<string>(state.date);

  const lastWeekRef = useRef<string>(weeklyState.weekKey);

  const lastPedometerMetersRef = useRef(0);

  const stateRef = useRef<DailyQuestsSave>(state);

  const weeklyStateRef = useRef<WeeklyQuestsSave>(weeklyState);



  const persistDaily = useCallback((next: DailyQuestsSave) => {

    void updateSave({ dailyQuests: next });

  }, []);



  const persistWeekly = useCallback((next: WeeklyQuestsSave) => {

    void updateSave({ weeklyQuests: next });

  }, []);



  const dismissBanner = useCallback(() => setBannerVisible(false), []);



  useEffect(() => {

    stateRef.current = state;

  }, [state]);



  useEffect(() => {

    weeklyStateRef.current = weeklyState;

  }, [weeklyState]);



  const increment = useCallback(

    (kind: DailyQuestKind, amount = 1) => {

      setState((prev) => {

        const next = incrementDailyQuestProgress(prev, kind, amount);

        if (next !== prev) {

          persistDaily(next);

          stateRef.current = next;

        }

        return next;

      });

      setWeeklyState((prev) => {

        const next = incrementWeeklyQuestProgress(prev, kind, amount);

        if (next !== prev) {

          persistWeekly(next);

          weeklyStateRef.current = next;

        }

        return next;

      });

    },

    [persistDaily, persistWeekly]

  );



  const claim = useCallback(

    (kind: DailyQuestKind): ClaimResult => {

      const prev = stateRef.current;

      const { state: nextState, claimed: row } = claimDailyQuestByKind(prev, kind);

      if (!row) {

        return { ok: false, rewardDobri: 0, rewardXp: 0, kind };

      }

      stateRef.current = nextState;

      setState(nextState);

      persistDaily(nextState);

      return {

        ok: true,

        rewardDobri: row.rewardDobri,

        rewardXp: row.rewardXp,

        kind,

      };

    },

    [persistDaily]

  );



  const claimWeekly = useCallback(

    (kind: DailyQuestKind): ClaimResult => {

      const prev = weeklyStateRef.current;

      const { state: nextState, claimed: row } = claimWeeklyQuestByKind(prev, kind);

      if (!row) {

        return { ok: false, rewardDobri: 0, rewardXp: 0, kind };

      }

      weeklyStateRef.current = nextState;

      setWeeklyState(nextState);

      persistWeekly(nextState);

      return {

        ok: true,

        rewardDobri: row.rewardDobri,

        rewardXp: row.rewardXp,

        kind,

      };

    },

    [persistWeekly]

  );



  useEffect(() => {

    let cancelled = false;

    (async () => {

      try {

        const save = await loadSave();

        if (cancelled) return;

        const today = getLocalDayKey();

        const weekKey = getLocalWeekKey();

        const oldDate = save.dailyQuests?.date;

        const nextDaily = ensureDailyQuestsForToday(
          save.dailyQuests ?? null,
          today,
          allowedDailyKinds
        );

        const nextWeekly = ensureWeeklyQuestsForWeek(save.weeklyQuests ?? null, weekKey);

        stateRef.current = nextDaily;

        weeklyStateRef.current = nextWeekly;

        setState(nextDaily);

        setWeeklyState(nextWeekly);

        lastDateRef.current = nextDaily.date;

        lastWeekRef.current = nextWeekly.weekKey;

        if (!save.dailyQuests || save.dailyQuests.date !== today) {

          persistDaily(nextDaily);

        }

        if (!save.weeklyQuests || save.weeklyQuests.weekKey !== weekKey) {

          persistWeekly(nextWeekly);

        }

        if (oldDate && oldDate !== today) {

          setBannerVisible(true);

        }

      } catch (e) {

        console.warn('Daily quests load error', e);

      } finally {

        if (!cancelled) setIsHydrated(true);

      }

    })();

    return () => {

      cancelled = true;

    };

  }, [allowedDailyKinds, persistDaily, persistWeekly]);



  useEffect(() => {

    lastPedometerMetersRef.current = 0;

  }, [state.date]);



  useEffect(() => {

    if (!isHydrated || !dailyEnabled) return;

    let cancelled = false;

    (async () => {

      if (Platform.OS === 'web') {

        setWalkTrackingKind('gps');

        return;

      }

      try {

        const Pedometer = await loadPedometerModule();

        if (cancelled) return;

        if (!Pedometer) {

          setWalkTrackingKind('gps');

          return;

        }

        const avail = await Pedometer.isAvailableAsync();

        if (cancelled) return;

        if (!avail) {

          setWalkTrackingKind('gps');

          return;

        }

        const perm = await Pedometer.requestPermissionsAsync();

        if (cancelled) return;

        if (perm.status !== 'granted') {

          setWalkTrackingKind('gps');

          return;

        }

        setWalkTrackingKind('pedometer');

      } catch {

        if (!cancelled) setWalkTrackingKind('gps');

      }

    })();

    return () => {

      cancelled = true;

    };

  }, [dailyEnabled, isHydrated]);



  useEffect(() => {

    if (!isHydrated || !dailyEnabled || walkTrackingKind !== 'pedometer') return;

    let cancelled = false;

    const sync = async () => {

      try {

        const Pedometer = await loadPedometerModule();

        if (!Pedometer) return;

        const now = new Date();

        const start = new Date(now);

        start.setHours(0, 0, 0, 0);

        const { steps } = await Pedometer.getStepCountAsync(start, now);

        if (cancelled) return;

        const meters = Math.round(steps * AVG_STEP_LENGTH_M);

        const delta = meters - lastPedometerMetersRef.current;

        if (delta < 0) {

          lastPedometerMetersRef.current = meters;

          return;

        }

        if (delta === 0) return;

        const applied = Math.min(delta, MAX_WALK_DELTA_PER_TICK_M);

        lastPedometerMetersRef.current = meters;

        increment('walk_meters', applied);

      } catch {

        /* single tick failure — next interval retries */

      }

    };

    void sync();

    const id = setInterval(sync, PEDOMETER_POLL_MS);

    const sub = AppState.addEventListener('change', (s: AppStateStatus) => {

      if (s === 'active') void sync();

    });

    return () => {

      cancelled = true;

      clearInterval(id);

      sub.remove();

    };

  }, [dailyEnabled, isHydrated, walkTrackingKind, increment, state.date]);



  const rotateIfNeeded = useCallback(() => {

    const today = getLocalDayKey();

    const weekKey = getLocalWeekKey();

    let dayRotated = false;



    if (today !== lastDateRef.current) {

      setState((prev) => {

        const rotated = ensureDailyQuestsForToday(prev, today, allowedDailyKinds);

        if (rotated === prev) {

          lastDateRef.current = today;

          return prev;

        }

        persistDaily(rotated);

        lastDateRef.current = today;

        stateRef.current = rotated;

        dayRotated = prev.date !== today;

        return rotated;

      });

    }



    if (weekKey !== lastWeekRef.current) {

      setWeeklyState((prev) => {

        const rotated = ensureWeeklyQuestsForWeek(prev, weekKey);

        if (rotated === prev) {

          lastWeekRef.current = weekKey;

          return prev;

        }

        persistWeekly(rotated);

        lastWeekRef.current = weekKey;

        weeklyStateRef.current = rotated;

        return rotated;

      });

    }



    if (dayRotated) {

      queueMicrotask(() => setBannerVisible(true));

    }

  }, [allowedDailyKinds, persistDaily, persistWeekly]);



  useEffect(() => {

    rotateIfNeeded();

    const sub = AppState.addEventListener('change', (s: AppStateStatus) => {

      if (s === 'active') rotateIfNeeded();

    });

    const tick = setInterval(rotateIfNeeded, 60_000);

    return () => {

      sub.remove();

      clearInterval(tick);

    };

  }, [rotateIfNeeded]);



  const dailyClaimableCount = useMemo(

    () =>

      state.quests.filter((q) => q.progress >= q.target && !q.claimed).length,

    [state.quests]

  );



  const weeklyClaimableCount = useMemo(

    () =>

      weeklyState.quests.filter((q) => q.progress >= q.target && !q.claimed).length,

    [weeklyState.quests]

  );



  const claimableCount = dailyClaimableCount + weeklyClaimableCount;



  const value = useMemo<DailyQuestsApi>(

    () => ({

      state,

      weeklyState,

      isHydrated,

      walkTrackingKind,

      claimableCount,

      weeklyClaimableCount,

      increment,

      claim,

      claimWeekly,

    }),

    [

      state,

      weeklyState,

      isHydrated,

      walkTrackingKind,

      claimableCount,

      weeklyClaimableCount,

      increment,

      claim,

      claimWeekly,

    ]

  );



  return (

    <DailyQuestsContext.Provider value={value}>

      <View style={styles.fill}>

        {children}

        {dailyEnabled ? <NewDayBanner

          visible={bannerVisible}

          title={tStrings.newQuests}

          body={tStrings.dailyNewDayBannerBody}

          onDismiss={dismissBanner}

        /> : null}

      </View>

    </DailyQuestsContext.Provider>

  );

}



export function useDailyQuests(): DailyQuestsApi {

  const ctx = useContext(DailyQuestsContext);

  if (!ctx) {

    throw new Error('useDailyQuests must be used inside DailyQuestsProvider');

  }

  return ctx;

}



const styles = StyleSheet.create({

  fill: { flex: 1 },

});

