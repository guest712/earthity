import type { CleanupSpotRewardTier } from './cleanupSpot.types';

export type CleanupFootprint = {
  id: string;
  latitude: number;
  longitude: number;
  rewardTier: CleanupSpotRewardTier;
  expiresAt: number;
};

const FOOTPRINT_TTL_MS = 48 * 60 * 60 * 1000;
const MAX_FOOTPRINTS = 24;

export function footprintRadiusMeters(tier: CleanupSpotRewardTier): number {
  if (tier === 'epic') return 22;
  if (tier === 'rare') return 16;
  return 12;
}

export function pruneCleanupFootprints(
  footprints: CleanupFootprint[],
  now = Date.now()
): CleanupFootprint[] {
  return footprints.filter((f) => f.expiresAt > now).slice(-MAX_FOOTPRINTS);
}

export function addCleanupFootprint(
  list: CleanupFootprint[],
  input: Pick<CleanupFootprint, 'latitude' | 'longitude' | 'rewardTier'>,
  now = Date.now()
): CleanupFootprint[] {
  const entry: CleanupFootprint = {
    id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
    latitude: input.latitude,
    longitude: input.longitude,
    rewardTier: input.rewardTier,
    expiresAt: now + FOOTPRINT_TTL_MS,
  };
  return pruneCleanupFootprints([...list, entry], now);
}

export function normalizeCleanupFootprints(input: unknown): CleanupFootprint[] {
  if (!Array.isArray(input)) return [];
  const now = Date.now();
  const parsed: CleanupFootprint[] = [];
  for (const row of input) {
    if (!row || typeof row !== 'object') continue;
    const r = row as Partial<CleanupFootprint>;
    if (
      typeof r.latitude !== 'number' ||
      typeof r.longitude !== 'number' ||
      typeof r.expiresAt !== 'number'
    ) {
      continue;
    }
    const tier = r.rewardTier;
    if (tier !== 'normal' && tier !== 'rare' && tier !== 'epic') continue;
    parsed.push({
      id: typeof r.id === 'string' ? r.id : `${r.expiresAt}`,
      latitude: r.latitude,
      longitude: r.longitude,
      rewardTier: tier,
      expiresAt: r.expiresAt,
    });
  }
  return pruneCleanupFootprints(parsed, now);
}
