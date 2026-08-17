import type { EnergySave, HomeJourneySave, HomeOrigin } from '../../lib/shared/types';

export const AWAKENING_ENERGY_MAX = 3;
export const HOME_ENERGY_MAX = 5;
/** Sleeping/resting restores one energy point per real hour, including offline time. */
export const ENERGY_REGEN_INTERVAL_MS = 60 * 60 * 1000;
export const DIGITAL_TRACE_ENERGY_COST = 1;
export const HOME_UNLOCK_TRACE_TARGET = 3;
export const VERIFIED_CLEANUP_ENERGY_REWARD = 3;

export function defaultEnergySave(now = Date.now()): EnergySave {
  return {
    current: AWAKENING_ENERGY_MAX,
    max: AWAKENING_ENERGY_MAX,
    updatedAt: now,
    regenEnabled: false,
  };
}

export function establishedEnergySave(now = Date.now()): EnergySave {
  return {
    current: HOME_ENERGY_MAX,
    max: HOME_ENERGY_MAX,
    updatedAt: now,
    regenEnabled: true,
  };
}

export function defaultHomeJourneySave(): HomeJourneySave {
  return {
    digitalTracesCollected: 0,
    homeOrigin: 'unselected',
    homeUnlockedAt: null,
    firstRestAt: null,
  };
}

export function establishedHomeJourneySave(): HomeJourneySave {
  return {
    digitalTracesCollected: HOME_UNLOCK_TRACE_TARGET,
    homeOrigin: 'legacy',
    homeUnlockedAt: null,
    firstRestAt: null,
  };
}

function finiteNonNegative(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.floor(parsed)) : fallback;
}

export function settleEnergy(source: EnergySave, now = Date.now()): EnergySave {
  const max = Math.max(1, finiteNonNegative(source.max, AWAKENING_ENERGY_MAX));
  const current = Math.min(max, finiteNonNegative(source.current, max));
  const updatedAt = finiteNonNegative(source.updatedAt, now) || now;

  if (!source.regenEnabled || current >= max || now <= updatedAt) {
    return { current, max, updatedAt, regenEnabled: Boolean(source.regenEnabled) };
  }

  const recovered = Math.floor((now - updatedAt) / ENERGY_REGEN_INTERVAL_MS);
  if (recovered <= 0) {
    return { current, max, updatedAt, regenEnabled: true };
  }

  const nextCurrent = Math.min(max, current + recovered);
  return {
    current: nextCurrent,
    max,
    updatedAt:
      nextCurrent >= max ? now : updatedAt + recovered * ENERGY_REGEN_INTERVAL_MS,
    regenEnabled: true,
  };
}

export function normalizeEnergySave(
  source: unknown,
  options: { established?: boolean; now?: number } = {}
): EnergySave {
  const now = options.now ?? Date.now();
  if (!source || typeof source !== 'object') {
    return options.established ? establishedEnergySave(now) : defaultEnergySave(now);
  }
  const raw = source as Partial<EnergySave>;
  return settleEnergy(
    {
      current: finiteNonNegative(raw.current, AWAKENING_ENERGY_MAX),
      max: Math.max(1, finiteNonNegative(raw.max, AWAKENING_ENERGY_MAX)),
      updatedAt: finiteNonNegative(raw.updatedAt, now) || now,
      regenEnabled: Boolean(raw.regenEnabled),
    },
    now
  );
}

export function normalizeHomeJourneySave(
  source: unknown,
  options: { established?: boolean } = {}
): HomeJourneySave {
  if (!source || typeof source !== 'object') {
    return options.established ? establishedHomeJourneySave() : defaultHomeJourneySave();
  }
  const raw = source as Partial<HomeJourneySave>;
  const validOrigins = new Set<HomeOrigin>(['unselected', 'abandoned', 'custom', 'legacy']);
  const timestampOrNull = (value: unknown) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  };
  return {
    digitalTracesCollected: Math.min(
      HOME_UNLOCK_TRACE_TARGET,
      finiteNonNegative(raw.digitalTracesCollected, 0)
    ),
    homeOrigin: validOrigins.has(raw.homeOrigin as HomeOrigin)
      ? (raw.homeOrigin as HomeOrigin)
      : 'unselected',
    homeUnlockedAt: timestampOrNull(raw.homeUnlockedAt),
    firstRestAt: timestampOrNull(raw.firstRestAt),
  };
}

export function spendEnergy(
  source: EnergySave,
  amount = DIGITAL_TRACE_ENERGY_COST,
  now = Date.now()
): EnergySave | null {
  const settled = settleEnergy(source, now);
  const cost = Math.max(0, Math.floor(amount));
  if (settled.current < cost) return null;
  return {
    ...settled,
    current: settled.current - cost,
    updatedAt: now,
  };
}

export function grantEnergy(source: EnergySave, amount: number, now = Date.now()): EnergySave {
  const settled = settleEnergy(source, now);
  return {
    ...settled,
    current: Math.min(settled.max, settled.current + Math.max(0, Math.floor(amount))),
    updatedAt: now,
  };
}

export function activateHomeRest(source: EnergySave, now = Date.now()): EnergySave {
  const max = Math.max(HOME_ENERGY_MAX, source.max);
  return {
    current: max,
    max,
    updatedAt: now,
    regenEnabled: true,
  };
}

export function startBedRest(source: EnergySave, now = Date.now()): EnergySave {
  const settled = settleEnergy(source, now);
  return {
    ...settled,
    max: Math.max(HOME_ENERGY_MAX, settled.max),
    updatedAt: settled.regenEnabled ? settled.updatedAt : now,
    regenEnabled: true,
  };
}

export function nextEnergyAt(source: EnergySave): number | null {
  const settled = settleEnergy(source);
  if (!settled.regenEnabled || settled.current >= settled.max) return null;
  return settled.updatedAt + ENERGY_REGEN_INTERVAL_MS;
}
