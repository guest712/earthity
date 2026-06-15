import type { Region } from 'react-native-maps';

import { enrichCleanupSpot } from '../../features/cleanupSpots/cleanupReward';
import {
  CLEANUP_SPOT_MAX_ACTIVE_PER_USER,
  CLEANUP_SPOT_TTL_MS,
} from '../../features/cleanupSpots/cleanupSpot.constants';
import type {
  CleanupSpot,
  CleanupSpotKind,
  CleanupSpotMapBounds,
  CreateCleanupSpotErrorCode,
} from '../../features/cleanupSpots/cleanupSpot.types';
import { getSupabase, isSupabaseConfigured } from './client';

type CleanupSpotRow = {
  id: string;
  user_id: string;
  latitude: number;
  longitude: number;
  kind: CleanupSpot['kind'];
  status: CleanupSpot['status'];
  note: string | null;
  created_at: string;
  expires_at: string | null;
  cleaned_at: string | null;
  cleaned_by: string | null;
  report_photo_path: string | null;
  proof_path: string | null;
  owner_acknowledged_at: string | null;
  cleaned_reward_claimed: boolean;
};

function mapRow(row: CleanupSpotRow): CleanupSpot {
  return enrichCleanupSpot({
    id: row.id,
    userId: row.user_id,
    latitude: row.latitude,
    longitude: row.longitude,
    kind: row.kind ?? 'trash',
    status: row.status,
    note: row.note,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    cleanedAt: row.cleaned_at,
    cleanedBy: row.cleaned_by,
    reportPhotoPath: row.report_photo_path,
    proofPath: row.proof_path,
    ownerAcknowledgedAt: row.owner_acknowledged_at,
    cleanedRewardClaimed: row.cleaned_reward_claimed ?? false,
    rewardMultiplier: 1,
    rewardTier: 'normal',
  });
}

function nowIso(): string {
  return new Date().toISOString();
}

function defaultExpiresAtIso(): string {
  return new Date(Date.now() + CLEANUP_SPOT_TTL_MS).toISOString();
}

const ACTIVE_STATUSES = ['open', 'in_raid', 'pending_review'] as const;

/** Active = open/in_raid/pending_review and not past expires_at. */
function isSpotActive(row: {
  status: string;
  expires_at: string | null;
  created_at?: string;
}): boolean {
  if (!ACTIVE_STATUSES.includes(row.status as (typeof ACTIVE_STATUSES)[number])) return false;
  if (row.expires_at) {
    return Date.parse(row.expires_at) > Date.now();
  }
  if (row.created_at) {
    return Date.parse(row.created_at) + CLEANUP_SPOT_TTL_MS > Date.now();
  }
  return false;
}

const SPOT_SELECT =
  'id, user_id, latitude, longitude, kind, status, note, created_at, expires_at, cleaned_at, cleaned_by, report_photo_path, proof_path, owner_acknowledged_at, cleaned_reward_claimed';

export type ActiveCleanupCountResult =
  | { ok: true; count: number }
  | { ok: false; error: string };

export async function countActiveCleanupSpotsForUser(
  userId: string
): Promise<ActiveCleanupCountResult> {
  if (!isSupabaseConfigured()) {
    return { ok: true, count: 0 };
  }

  const now = nowIso();
  const { data, error } = await getSupabase()
    .from('cleanup_spots')
    .select('id, status, expires_at, created_at')
    .eq('user_id', userId)
    .in('status', [...ACTIVE_STATUSES])
    .or(`expires_at.is.null,expires_at.gt.${now}`);

  if (error) {
    if (__DEV__) console.warn('[cleanupSpots] count active failed', error.message);
    return { ok: false, error: error.message };
  }

  const count = (data ?? []).filter((row) =>
    isSpotActive(row as { status: string; expires_at: string | null; created_at?: string })
  ).length;

  return { ok: true, count };
}

export async function fetchOwnActiveCleanupSpots(userId: string): Promise<CleanupSpot[]> {
  if (!isSupabaseConfigured()) return [];

  const now = nowIso();
  const { data, error } = await getSupabase()
    .from('cleanup_spots')
    .select(SPOT_SELECT)
    .eq('user_id', userId)
    .in('status', [...ACTIVE_STATUSES])
    .or(`expires_at.is.null,expires_at.gt.${now}`)
    .order('created_at', { ascending: false });

  if (error) {
    if (__DEV__) console.warn('[cleanupSpots] fetch own active failed', error.message);
    return [];
  }

  return (data as CleanupSpotRow[] | null)
    ?.filter((row) =>
      isSpotActive(row as { status: string; expires_at: string | null; created_at?: string })
    )
    .map(mapRow) ?? [];
}

export async function fetchOwnPendingCleanupSpotsInBounds(
  userId: string,
  bounds: CleanupSpotMapBounds
): Promise<CleanupSpot[]> {
  if (!isSupabaseConfigured()) return [];

  const now = nowIso();
  const { data, error } = await getSupabase()
    .from('cleanup_spots')
    .select(SPOT_SELECT)
    .eq('user_id', userId)
    .eq('status', 'pending_review')
    .gte('latitude', bounds.minLat)
    .lte('latitude', bounds.maxLat)
    .gte('longitude', bounds.minLng)
    .lte('longitude', bounds.maxLng)
    .or(`expires_at.is.null,expires_at.gt.${now}`)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    if (__DEV__) console.warn('[cleanupSpots] fetch own pending failed', error.message);
    return [];
  }

  return (data as CleanupSpotRow[] | null)
    ?.filter((row) =>
      isSpotActive(row as { status: string; expires_at: string | null; created_at?: string })
    )
    .map(mapRow) ?? [];
}

export function regionToCleanupBounds(region: Region): CleanupSpotMapBounds {
  const halfLat = region.latitudeDelta / 2;
  const halfLng = region.longitudeDelta / 2;
  return {
    minLat: region.latitude - halfLat,
    maxLat: region.latitude + halfLat,
    minLng: region.longitude - halfLng,
    maxLng: region.longitude + halfLng,
  };
}

export async function getCurrentAuthUserId(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  const {
    data: { user },
    error,
  } = await getSupabase().auth.getUser();
  if (error || !user?.id) return null;
  return user.id;
}

export async function fetchCleanupSpotsInBounds(
  bounds: CleanupSpotMapBounds
): Promise<CleanupSpot[]> {
  if (!isSupabaseConfigured()) return [];

  const now = nowIso();
  const { data, error } = await getSupabase()
    .from('cleanup_spots')
    .select(SPOT_SELECT)
    .in('status', ['open', 'in_raid'])
    .gte('latitude', bounds.minLat)
    .lte('latitude', bounds.maxLat)
    .gte('longitude', bounds.minLng)
    .lte('longitude', bounds.maxLng)
    .or(`expires_at.is.null,expires_at.gt.${now}`)
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) {
    if (__DEV__) console.warn('[cleanupSpots] fetch failed', error.message);
    return [];
  }

  return (data as CleanupSpotRow[] | null)?.map(mapRow) ?? [];
}

export async function fetchInvolvedPendingCleanupInBounds(
  userId: string,
  bounds: CleanupSpotMapBounds
): Promise<CleanupSpot[]> {
  if (!isSupabaseConfigured()) return [];

  const { data, error } = await getSupabase()
    .from('cleanup_spots')
    .select(SPOT_SELECT)
    .eq('status', 'pending_cleanup')
    .gte('latitude', bounds.minLat)
    .lte('latitude', bounds.maxLat)
    .gte('longitude', bounds.minLng)
    .lte('longitude', bounds.maxLng)
    .or(`user_id.eq.${userId},cleaned_by.eq.${userId}`)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    if (__DEV__) console.warn('[cleanupSpots] fetch pending cleanup failed', error.message);
    return [];
  }

  return (data as CleanupSpotRow[] | null)?.map(mapRow) ?? [];
}

export async function fetchOwnerUnacknowledgedCleanedInBounds(
  userId: string,
  bounds: CleanupSpotMapBounds
): Promise<CleanupSpot[]> {
  if (!isSupabaseConfigured()) return [];

  const { data, error } = await getSupabase()
    .from('cleanup_spots')
    .select(SPOT_SELECT)
    .eq('user_id', userId)
    .eq('status', 'cleaned')
    .is('owner_acknowledged_at', null)
    .not('proof_path', 'is', null)
    .gte('latitude', bounds.minLat)
    .lte('latitude', bounds.maxLat)
    .gte('longitude', bounds.minLng)
    .lte('longitude', bounds.maxLng)
    .order('cleaned_at', { ascending: false })
    .limit(30);

  if (error) {
    if (__DEV__) console.warn('[cleanupSpots] fetch owner cleaned failed', error.message);
    return [];
  }

  return (data as CleanupSpotRow[] | null)?.map(mapRow) ?? [];
}

export async function fetchUnclaimedCleanupRewards(userId: string): Promise<CleanupSpot[]> {
  if (!isSupabaseConfigured()) return [];

  const { data, error } = await getSupabase()
    .from('cleanup_spots')
    .select(SPOT_SELECT)
    .eq('cleaned_by', userId)
    .eq('status', 'cleaned')
    .eq('cleaned_reward_claimed', false)
    .order('cleaned_at', { ascending: false })
    .limit(20);

  if (error) {
    if (__DEV__) console.warn('[cleanupSpots] fetch unclaimed rewards failed', error.message);
    return [];
  }

  return (data as CleanupSpotRow[] | null)?.map(mapRow) ?? [];
}

export async function claimCleanupReward(spotId: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;

  const { error } = await getSupabase()
    .from('cleanup_spots')
    .update({ cleaned_reward_claimed: true })
    .eq('id', spotId)
    .eq('status', 'cleaned')
    .eq('cleaned_reward_claimed', false);

  if (error) {
    if (__DEV__) console.warn('[cleanupSpots] claim reward failed', error.message);
    return false;
  }

  return true;
}

function mapInsertError(message: string): CreateCleanupSpotErrorCode {
  const m = message.toLowerCase();
  if (
    m.includes('report_photo_path') ||
    m.includes('proof_path') ||
    m.includes('owner_acknowledged_at') ||
    m.includes('pending_review') ||
    m.includes('cleanup_spots_status_check')
  ) {
    return 'schema_outdated';
  }
  if (m.includes('0 rows') || m.includes('json object requested')) {
    return 'schema_outdated';
  }
  return 'unknown';
}

async function fetchLatestOwnPendingSpot(
  userId: string,
  latitude: number,
  longitude: number
): Promise<CleanupSpot | null> {
  const { data, error } = await getSupabase()
    .from('cleanup_spots')
    .select(SPOT_SELECT)
    .eq('user_id', userId)
    .eq('status', 'pending_review')
    .gte('created_at', new Date(Date.now() - 120_000).toISOString())
    .order('created_at', { ascending: false })
    .limit(5);

  if (error || !data?.length) return null;

  const eps = 0.00005;
  const row = (data as CleanupSpotRow[]).find(
    (r) =>
      Math.abs(r.latitude - latitude) < eps && Math.abs(r.longitude - longitude) < eps
  );
  return row ? mapRow(row) : mapRow(data[0] as CleanupSpotRow);
}

export async function createCleanupSpotAt(
  latitude: number,
  longitude: number,
  options: {
    kind: CleanupSpotKind;
    reportPhotoPath?: string | null;
    note?: string;
  }
): Promise<{
  spot: CleanupSpot | null;
  error: string | null;
  errorCode: CreateCleanupSpotErrorCode | null;
}> {
  const { kind, reportPhotoPath, note } = options;
  const trimmedNote = note?.trim() || null;

  if (!isSupabaseConfigured()) {
    return { spot: null, error: 'missing_supabase', errorCode: 'missing_supabase' };
  }

  if (kind === 'trash' && !reportPhotoPath?.trim()) {
    return { spot: null, error: 'photo_required', errorCode: 'photo_required' };
  }

  if (kind === 'help' && !trimmedNote) {
    return { spot: null, error: 'description_required', errorCode: 'description_required' };
  }

  const userId = await getCurrentAuthUserId();
  if (!userId) {
    return { spot: null, error: 'not_authenticated', errorCode: 'not_authenticated' };
  }

  const activeResult = await countActiveCleanupSpotsForUser(userId);
  if (!activeResult.ok) {
    return { spot: null, error: activeResult.error, errorCode: 'unknown' };
  }
  if (activeResult.count >= CLEANUP_SPOT_MAX_ACTIVE_PER_USER) {
    return { spot: null, error: 'active_limit', errorCode: 'active_limit' };
  }

  const expiresAt = defaultExpiresAtIso();
  const { error: insertError } = await getSupabase().from('cleanup_spots').insert({
    user_id: userId,
    latitude,
    longitude,
    kind,
    note: trimmedNote,
    expires_at: expiresAt,
    status: 'pending_review',
    report_photo_path: kind === 'trash' ? reportPhotoPath!.trim() : null,
  });

  if (insertError) {
    if (__DEV__) console.warn('[cleanupSpots] insert failed', insertError.message);
    return {
      spot: null,
      error: insertError.message,
      errorCode: mapInsertError(insertError.message),
    };
  }

  const spot = await fetchLatestOwnPendingSpot(userId, latitude, longitude);
  if (spot) {
    return { spot, error: null, errorCode: null };
  }

  return {
    spot: null,
    error: 'insert_ok_but_row_not_visible',
    errorCode: 'schema_outdated',
  };
}

export async function submitCleanupProof(
  spotId: string,
  proofPath: string
): Promise<{ ok: boolean; error: string | null }> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: 'missing_supabase' };
  }

  if (!proofPath.trim()) {
    return { ok: false, error: 'photo_required' };
  }

  const userId = await getCurrentAuthUserId();
  if (!userId) {
    return { ok: false, error: 'not_authenticated' };
  }

  const { data, error } = await getSupabase()
    .from('cleanup_spots')
    .update({
      status: 'pending_cleanup',
      cleaned_by: userId,
      proof_path: proofPath,
      cleaned_at: null,
      cleaned_reward_claimed: false,
    })
    .eq('id', spotId)
    .eq('status', 'open')
    .select('id');

  if (error) {
    if (__DEV__) console.warn('[cleanupSpots] submit proof failed', error.message);
    return { ok: false, error: error.message };
  }

  if (!data?.length) {
    return { ok: false, error: 'not_updated' };
  }

  return { ok: true, error: null };
}

/** Help quest: volunteer responds without proof photo; reward from requester comes later. */
export async function respondToHelpSpot(
  spotId: string
): Promise<{ ok: boolean; error: string | null }> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: 'missing_supabase' };
  }

  const userId = await getCurrentAuthUserId();
  if (!userId) {
    return { ok: false, error: 'not_authenticated' };
  }

  const { data, error } = await getSupabase()
    .from('cleanup_spots')
    .update({
      status: 'pending_cleanup',
      cleaned_by: userId,
      proof_path: null,
      cleaned_at: null,
      cleaned_reward_claimed: true,
    })
    .eq('id', spotId)
    .eq('kind', 'help')
    .eq('status', 'open')
    .select('id');

  if (error) {
    if (__DEV__) console.warn('[cleanupSpots] respond help failed', error.message);
    return { ok: false, error: error.message };
  }

  if (!data?.length) {
    return { ok: false, error: 'not_updated' };
  }

  return { ok: true, error: null };
}

export async function acknowledgeOwnerCleanupSpot(spotId: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;

  const { data, error } = await getSupabase()
    .from('cleanup_spots')
    .update({ owner_acknowledged_at: nowIso() })
    .eq('id', spotId)
    .eq('status', 'cleaned')
    .is('owner_acknowledged_at', null)
    .select('id');

  if (error) {
    if (__DEV__) console.warn('[cleanupSpots] owner acknowledge failed', error.message);
    return false;
  }

  return (data?.length ?? 0) > 0;
}

export async function deleteOwnCleanupSpot(spotId: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;

  const { error } = await getSupabase().from('cleanup_spots').delete().eq('id', spotId);

  if (error) {
    if (__DEV__) console.warn('[cleanupSpots] delete failed', error.message);
    return false;
  }

  return true;
}
