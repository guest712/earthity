import { formatTemplate } from '../../lib/i18n/formatTemplate';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';

export const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Cooldown after completion before a home quest reappears. */
export const HOME_QUEST_COOLDOWN_MS: Partial<Record<number, number>> = {
  5: MS_PER_DAY, // take out trash
  6: 3 * MS_PER_DAY, // water plants
  7: MS_PER_DAY, // exercise
  8: MS_PER_DAY, // draw
  9: MS_PER_DAY, // pet
  10: 3 * MS_PER_DAY, // sort recycling
};

export function getHomeQuestCooldownMs(questId: number): number | null {
  return HOME_QUEST_COOLDOWN_MS[questId] ?? null;
}

export function isTimedHomeQuest(questId: number): boolean {
  return getHomeQuestCooldownMs(questId) != null;
}

export function isHomeQuestOnCooldown(
  questId: number,
  homeQuestCompletedAt: Record<string, number>,
  now = Date.now()
): boolean {
  const cooldown = getHomeQuestCooldownMs(questId);
  if (!cooldown) return false;
  const at = homeQuestCompletedAt[String(questId)];
  if (!at) return false;
  return now < at + cooldown;
}

export function getHomeQuestNextAvailableAt(
  questId: number,
  homeQuestCompletedAt: Record<string, number>
): number | null {
  const cooldown = getHomeQuestCooldownMs(questId);
  if (!cooldown) return null;
  const at = homeQuestCompletedAt[String(questId)];
  if (!at) return null;
  return at + cooldown;
}

export function isHomeQuestAvailable(
  questId: number,
  homeQuestCompletedAt: Record<string, number>,
  now = Date.now()
): boolean {
  if (!isTimedHomeQuest(questId)) return true;
  return !isHomeQuestOnCooldown(questId, homeQuestCompletedAt, now);
}

export function formatHomeQuestCooldownLabel(
  remainingMs: number,
  t: LocaleStrings
): string {
  if (remainingMs <= 0) return t.domQuestAvailableNow;

  const totalMinutes = Math.ceil(remainingMs / 60_000);
  if (totalMinutes < 60) {
    return formatTemplate(t.domQuestCooldownMinutes, { count: totalMinutes });
  }

  const totalHours = Math.ceil(remainingMs / 3_600_000);
  if (totalHours < 24) {
    return formatTemplate(t.domQuestCooldownHours, { count: totalHours });
  }

  const totalDays = Math.ceil(remainingMs / MS_PER_DAY);
  return formatTemplate(t.domQuestCooldownDays, { count: totalDays });
}
