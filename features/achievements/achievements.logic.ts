import type { EarthitySave, UnlockedTitle } from '../../lib/shared/types';
import {
  ACHIEVEMENTS,
  type AchievementCategory,
  type AchievementDefinition,
  type AchievementProgressSnapshot,
} from './achievements.data';

export function achievementStatsFromSave(save: EarthitySave): AchievementProgressSnapshot {
  return {
    deeds: save.deeds,
    xp: save.xp,
    outdoorDeeds: save.outdoorDeeds,
    homeDeeds: save.homeDeeds,
    petDeeds: save.petDeeds,
    totalDobri: save.totalDobri,
    testDeeds: save.testDeeds,
  };
}

/** Category order follows first appearance in `ACHIEVEMENTS`. */
export function achievementCategoriesInOrder(): AchievementCategory[] {
  return [...new Set(ACHIEVEMENTS.map((a) => a.category))];
}

export function countUnlockedAchievements(stats: AchievementProgressSnapshot): number {
  return ACHIEVEMENTS.filter((a) => a.condition(stats)).length;
}

export function isAchievementUnlocked(
  def: AchievementDefinition,
  stats: AchievementProgressSnapshot
): boolean {
  return def.condition(stats);
}

export function titleUnlocksEarnedFromProgress(stats: AchievementProgressSnapshot): UnlockedTitle[] {
  return ACHIEVEMENTS.filter((a) => a.givesTitle === true && a.condition(stats)).map((a) => ({
    id: a.id,
    title: a.title,
    emoji: a.emoji,
  }));
}

export function mergeUnlockedTitles(
  existing: UnlockedTitle[],
  additions: UnlockedTitle[]
): { merged: UnlockedTitle[]; changed: boolean } {
  const merged = [...existing];
  let changed = false;
  for (const add of additions) {
    if (!merged.some((e) => e.id === add.id)) {
      merged.push(add);
      changed = true;
    }
  }
  return { merged, changed };
}

export type AchievementAwardResult = {
  save: EarthitySave;
  newlyAwarded: AchievementDefinition[];
  rewardDobri: number;
  changed: boolean;
};

/**
 * Applies achievement rewards and title unlocks to one save snapshot.
 * Pure and idempotent: each achievement id is rewarded at most once, while
 * missing legacy titles are repaired independently of reward claim state.
 */
export function applyAchievementAwards(save: EarthitySave): AchievementAwardResult {
  const alreadyClaimed = new Set(save.claimedAchievementRewards || []);
  const newlyAwarded: AchievementDefinition[] = [];
  let rewardDobri = 0;
  let nextDobri = save.dobri;
  let nextTotalDobri = save.totalDobri;

  // Rewards themselves may cross a totalDobri threshold, so settle to a fixed
  // point within the same transaction instead of waiting for another save.
  for (let pass = 0; pass < ACHIEVEMENTS.length; pass += 1) {
    const progress = achievementStatsFromSave({
      ...save,
      dobri: nextDobri,
      totalDobri: nextTotalDobri,
    });
    const batch = ACHIEVEMENTS.filter(
      (achievement) => achievement.condition(progress) && !alreadyClaimed.has(achievement.id)
    );
    if (batch.length === 0) break;

    const batchReward = batch.reduce((sum, achievement) => sum + achievement.reward, 0);
    batch.forEach((achievement) => {
      alreadyClaimed.add(achievement.id);
      newlyAwarded.push(achievement);
    });
    rewardDobri += batchReward;
    nextDobri += batchReward;
    nextTotalDobri += batchReward;
  }

  const { merged: unlockedTitles, changed: titlesChanged } = mergeUnlockedTitles(
    save.unlockedTitles || [],
    titleUnlocksEarnedFromProgress(
      achievementStatsFromSave({
        ...save,
        dobri: nextDobri,
        totalDobri: nextTotalDobri,
      })
    )
  );

  if (newlyAwarded.length === 0 && !titlesChanged) {
    return { save, newlyAwarded, rewardDobri: 0, changed: false };
  }

  return {
    save: {
      ...save,
      unlockedTitles,
      claimedAchievementRewards: [...alreadyClaimed],
      dobri: nextDobri,
      totalDobri: nextTotalDobri,
    },
    newlyAwarded,
    rewardDobri,
    changed: true,
  };
}
