import {
  COMPOST_BIO_INPUT,
  COMPOST_DURATION_MS,
  COMPOST_FEED_OUTPUT,
  COMPOST_FERTILIZER_OUTPUT,
  MAX_FERTILIZER,
} from './compost.constants';
import { MAX_FEED } from '../resources/resource.constants';
import type { Resources } from '../resources/resource.types';
import type { CompostJobSave, HomeGardenSave } from './garden.types';

export type StartCompostCheck =
  | { ok: true }
  | { ok: false; reason: 'not_enough_bio' | 'fertilizer_full' | 'feed_full' | 'busy' };

export function newCompostJobId(): string {
  return `compost-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getCompostJobs(garden: HomeGardenSave): CompostJobSave[] {
  return garden.compostJobs ?? [];
}

export function activeCompostJobForBin(
  garden: HomeGardenSave,
  binId: string,
  now = Date.now()
): CompostJobSave | null {
  // Keep returning the job after its timer expires: the UI needs that ready
  // job in order to run collection instead of treating the bin as empty.
  void now;
  return getCompostJobs(garden).find((job) => job.binId === binId) ?? null;
}

export function compostJobRemainingMs(job: CompostJobSave, now = Date.now()): number {
  return Math.max(0, job.completesAt - now);
}

export function formatCompostRemaining(ms: number): string {
  const totalSec = Math.ceil(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

export function canStartCompost(
  bioAvailable: number,
  resources: Resources,
  garden: HomeGardenSave,
  binId: string,
  now = Date.now()
): StartCompostCheck {
  if (bioAvailable < COMPOST_BIO_INPUT) {
    return { ok: false, reason: 'not_enough_bio' };
  }
  if (activeCompostJobForBin(garden, binId, now)) {
    return { ok: false, reason: 'busy' };
  }
  if ((resources.fertilizer ?? 0) + COMPOST_FERTILIZER_OUTPUT > MAX_FERTILIZER) {
    return { ok: false, reason: 'fertilizer_full' };
  }
  if (resources.feed + COMPOST_FEED_OUTPUT > MAX_FEED) {
    return { ok: false, reason: 'feed_full' };
  }
  return { ok: true };
}

export function startCompostJob(
  garden: HomeGardenSave,
  binId: string,
  now = Date.now()
): HomeGardenSave {
  const job: CompostJobSave = {
    id: newCompostJobId(),
    binId,
    startedAt: now,
    completesAt: now + COMPOST_DURATION_MS,
  };
  return {
    ...garden,
    compostJobs: [...getCompostJobs(garden), job],
  };
}

export function collectReadyCompostJobs(
  garden: HomeGardenSave,
  resources: Resources,
  now = Date.now()
): {
  garden: HomeGardenSave;
  resources: Resources;
  collected: number;
} {
  let fertilizer = resources.fertilizer ?? 0;
  let feed = resources.feed;
  let collected = 0;
  const pending: CompostJobSave[] = [];

  for (const job of getCompostJobs(garden)) {
    if (job.completesAt <= now) {
      fertilizer = Math.min(MAX_FERTILIZER, fertilizer + COMPOST_FERTILIZER_OUTPUT);
      feed = Math.min(MAX_FEED, feed + COMPOST_FEED_OUTPUT);
      collected += 1;
    } else {
      pending.push(job);
    }
  }

  return {
    garden: { ...garden, compostJobs: pending },
    resources: { ...resources, fertilizer, feed },
    collected,
  };
}

/** @deprecated use canStartCompost */
export type CompostBatchResult = StartCompostCheck;

/** @deprecated use canStartCompost */
export function canCompostBatch(
  bioAvailable: number,
  resources: Resources,
  garden: HomeGardenSave,
  binId: string,
  now = Date.now()
): StartCompostCheck {
  return canStartCompost(bioAvailable, resources, garden, binId, now);
}
