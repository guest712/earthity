import type {
  ActiveDailyQuest,
  DailyQuestKind,
  WeeklyQuestsSave,
} from './types';
import {
  WEEKLY_QUESTS_PER_WEEK,
  WEEKLY_QUEST_TEMPLATES,
  type WeeklyQuestTemplate,
} from '../../features/dailyQuests/weeklyQuest.constants';

/** Monday date (local TZ) — rotation key for the week. */
export function getLocalWeekKey(now: Date = new Date()): string {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + mondayOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function djb2(str: string): number {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = (h * 33) ^ str.charCodeAt(i);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickN<T>(items: T[], n: number, rand: () => number): T[] {
  const pool = [...items];
  const out: T[] = [];
  const take = Math.min(n, pool.length);
  for (let i = 0; i < take; i++) {
    const idx = Math.floor(rand() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

export function generateWeeklyQuests(
  weekKey: string = getLocalWeekKey()
): WeeklyQuestsSave {
  const rand = mulberry32(djb2(`weekly:${weekKey}`));
  const picked = pickN<WeeklyQuestTemplate>(
    WEEKLY_QUEST_TEMPLATES,
    WEEKLY_QUESTS_PER_WEEK,
    rand
  );
  const quests: ActiveDailyQuest[] = picked.map((tpl) => ({
    kind: tpl.kind,
    target: tpl.target,
    progress: 0,
    rewardDobri: tpl.rewardDobri,
    rewardXp: tpl.rewardXp,
    claimed: false,
  }));
  return { weekKey, quests };
}

export function ensureWeeklyQuestsForWeek(
  state: WeeklyQuestsSave | null,
  weekKey: string = getLocalWeekKey()
): WeeklyQuestsSave {
  if (state && state.weekKey === weekKey) return state;
  return generateWeeklyQuests(weekKey);
}

export function incrementWeeklyQuestProgress(
  state: WeeklyQuestsSave,
  kind: DailyQuestKind,
  amount: number
): WeeklyQuestsSave {
  if (amount <= 0) return state;
  let touched = false;
  const quests = state.quests.map((q) => {
    if (q.kind !== kind) return q;
    if (q.progress >= q.target) return q;
    touched = true;
    return {
      ...q,
      progress: Math.min(q.target, q.progress + amount),
    };
  });
  return touched ? { ...state, quests } : state;
}

export function claimWeeklyQuestByKind(
  state: WeeklyQuestsSave,
  kind: DailyQuestKind
): { state: WeeklyQuestsSave; claimed: ActiveDailyQuest | null } {
  let claimed: ActiveDailyQuest | null = null;
  const quests = state.quests.map((q) => {
    if (q.kind !== kind) return q;
    if (q.claimed) return q;
    if (q.progress < q.target) return q;
    claimed = { ...q, claimed: true };
    return claimed;
  });
  return { state: { ...state, quests }, claimed };
}

export function getWeeklyQuestTemplate(
  kind: DailyQuestKind
): WeeklyQuestTemplate | undefined {
  return WEEKLY_QUEST_TEMPLATES.find((t) => t.kind === kind);
}
