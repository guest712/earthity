import type { CraftedItemId, WorkbenchCraftJobSave } from '../../lib/shared/types';
import type { CraftRecipe } from './craft.types';

/** Real-time duration for papier-mâché mask at the workbench. */
export const PAPIER_MASK_CRAFT_MS = 5 * 60 * 1000;

export function newCraftJobId(): string {
  return `craft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function activeCraftJobForRecipe(
  jobs: WorkbenchCraftJobSave[],
  recipeId: CraftedItemId,
  now = Date.now()
): WorkbenchCraftJobSave | null {
  return (
    jobs.find((job) => job.recipeId === recipeId && job.completesAt > now) ?? null
  );
}

export function startWorkbenchCraftJob(
  jobs: WorkbenchCraftJobSave[],
  recipe: CraftRecipe,
  now = Date.now()
): WorkbenchCraftJobSave[] | null {
  const durationMs = recipe.craftDurationMs ?? 0;
  if (durationMs <= 0) return null;
  if (activeCraftJobForRecipe(jobs, recipe.id, now)) return null;
  return [
    ...jobs,
    {
      id: newCraftJobId(),
      recipeId: recipe.id,
      completesAt: now + durationMs,
    },
  ];
}

export function collectReadyWorkbenchCraftJobs(
  jobs: WorkbenchCraftJobSave[],
  crafted: Partial<Record<CraftedItemId, number>>,
  now = Date.now()
): {
  jobs: WorkbenchCraftJobSave[];
  crafted: Partial<Record<CraftedItemId, number>>;
  completedRecipeIds: CraftedItemId[];
} {
  const completedRecipeIds: CraftedItemId[] = [];
  const nextCrafted = { ...crafted };
  const pending: WorkbenchCraftJobSave[] = [];

  for (const job of jobs) {
    if (job.completesAt <= now) {
      completedRecipeIds.push(job.recipeId);
      nextCrafted[job.recipeId] = (nextCrafted[job.recipeId] ?? 0) + 1;
    } else {
      pending.push(job);
    }
  }

  return {
    jobs: pending,
    crafted: nextCrafted,
    completedRecipeIds,
  };
}

export function craftJobRemainingMs(
  job: WorkbenchCraftJobSave,
  now = Date.now()
): number {
  return Math.max(0, job.completesAt - now);
}

export function formatCraftRemaining(ms: number): string {
  const totalSec = Math.ceil(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
}
