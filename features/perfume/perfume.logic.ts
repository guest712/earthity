import {
  MAX_ESSENTIAL_OIL,
  ROSE_OIL_EXTRACTION_MS,
  ROSE_OIL_ROSES_INPUT,
} from './perfume.constants';
import type {
  EssentialOilId,
  EssentialOilsSave,
  HomePerfumeSave,
  PerfumeExtractionJobSave,
} from './perfume.types';

export function defaultHomePerfumeSave(): HomePerfumeSave {
  return { extractionJobs: [] };
}

export function newPerfumeExtractionJobId(): string {
  return `oil-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getExtractionJobs(home: HomePerfumeSave): PerfumeExtractionJobSave[] {
  return home.extractionJobs ?? [];
}

export function activeExtractionJobForTable(
  home: HomePerfumeSave,
  tableId: string,
  now = Date.now()
): PerfumeExtractionJobSave | null {
  // A completed job remains the table's current job until rewards are
  // collected. Otherwise the UI sees `null` and never triggers collection.
  void now;
  return getExtractionJobs(home).find((job) => job.tableId === tableId) ?? null;
}

export function extractionJobRemainingMs(job: PerfumeExtractionJobSave, now = Date.now()): number {
  return Math.max(0, job.completesAt - now);
}

export function formatExtractionRemaining(ms: number): string {
  const totalSec = Math.ceil(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

export type StartRoseExtractionCheck =
  | { ok: true }
  | {
      ok: false;
      reason: 'not_enough_roses' | 'oil_full' | 'busy' | 'no_table';
    };

export function canStartRoseExtraction(
  roseCount: number,
  essentialOils: EssentialOilsSave,
  home: HomePerfumeSave,
  tableId: string,
  now = Date.now()
): StartRoseExtractionCheck {
  if (!tableId) return { ok: false, reason: 'no_table' };
  if (roseCount < ROSE_OIL_ROSES_INPUT) return { ok: false, reason: 'not_enough_roses' };
  if (activeExtractionJobForTable(home, tableId, now)) return { ok: false, reason: 'busy' };
  if ((essentialOils.rose ?? 0) >= MAX_ESSENTIAL_OIL) return { ok: false, reason: 'oil_full' };
  return { ok: true };
}

export function startRoseExtractionJob(
  home: HomePerfumeSave,
  tableId: string,
  now = Date.now()
): HomePerfumeSave {
  const job: PerfumeExtractionJobSave = {
    id: newPerfumeExtractionJobId(),
    tableId,
    oilId: 'rose',
    startedAt: now,
    completesAt: now + ROSE_OIL_EXTRACTION_MS,
  };
  return {
    extractionJobs: [...getExtractionJobs(home), job],
  };
}

export function collectReadyExtractionJobs(
  home: HomePerfumeSave,
  essentialOils: EssentialOilsSave,
  now = Date.now()
): {
  home: HomePerfumeSave;
  essentialOils: EssentialOilsSave;
  collected: number;
} {
  let roseOil = essentialOils.rose ?? 0;
  let collected = 0;
  const pending: PerfumeExtractionJobSave[] = [];

  for (const job of getExtractionJobs(home)) {
    if (job.completesAt <= now) {
      roseOil = Math.min(MAX_ESSENTIAL_OIL, roseOil + 1);
      collected += 1;
    } else {
      pending.push(job);
    }
  }

  return {
    home: { extractionJobs: pending },
    essentialOils: { ...essentialOils, rose: roseOil },
    collected,
  };
}

export function normalizeHomePerfumeSave(input: unknown): HomePerfumeSave {
  const base = defaultHomePerfumeSave();
  if (!input || typeof input !== 'object') return base;
  const src = input as Partial<HomePerfumeSave>;
  const validOils = new Set<EssentialOilId>(['rose']);
  const jobs: PerfumeExtractionJobSave[] = [];

  if (Array.isArray(src.extractionJobs)) {
    for (const row of src.extractionJobs) {
      if (!row || typeof row !== 'object') continue;
      const job = row as Partial<PerfumeExtractionJobSave>;
      if (
        typeof job.id !== 'string' ||
        typeof job.tableId !== 'string' ||
        !validOils.has(job.oilId as EssentialOilId) ||
        typeof job.startedAt !== 'number' ||
        typeof job.completesAt !== 'number'
      ) {
        continue;
      }
      jobs.push({
        id: job.id,
        tableId: job.tableId,
        oilId: job.oilId as EssentialOilId,
        startedAt: job.startedAt,
        completesAt: job.completesAt,
      });
    }
  }

  return { extractionJobs: jobs };
}

export function normalizeEssentialOilsSave(input: unknown): EssentialOilsSave {
  if (!input || typeof input !== 'object') return {};
  return Object.fromEntries(
    Object.entries(input as Record<string, unknown>)
      .filter(([k]) => k === 'rose')
      .map(([k, v]) => [k, Math.max(0, Math.min(MAX_ESSENTIAL_OIL, Number(v) || 0))])
  ) as EssentialOilsSave;
}
