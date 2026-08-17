import type { Region } from 'react-native-maps';

import { enrichCleanupSpot } from '../../features/cleanupSpots/cleanupReward';
import {
  CLEANUP_SPOT_MAX_ACTIVE_PER_USER,
  CLEANUP_SPOT_TTL_MS,
} from '../../features/cleanupSpots/cleanupSpot.constants';
import {
  classifyCleanupErrorLogged,
  type CleanupActionErrorCode,
} from '../../features/cleanupSpots/cleanupActionError';
import type {
  CleanupSpot,
  CleanupSpotKind,
  CleanupSpotMapBounds,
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
  | { ok: false; errorCode: CleanupActionErrorCode };

export async function countActiveCleanupSpotsForUser(
  userId: string
): Promise<ActiveCleanupCountResult> {
  if (!isSupabaseConfigured()) {
    return { ok: true, count: 0 };
  }

  const now = nowIso();
  try {
    const { data, error } = await getSupabase()
      .from('cleanup_spots')
      .select('id, status, expires_at, created_at')
      .eq('user_id', userId)
      .in('status', [...ACTIVE_STATUSES])
      .or(`expires_at.is.null,expires_at.gt.${now}`);

    if (error) {
      return { ok: false, errorCode: classifyCleanupErrorLogged('cleanupSpots.countActive', error) };
    }

    const count = (data ?? []).filter((row) =>
      isSpotActive(row as { status: string; expires_at: string | null; created_at?: string })
    ).length;

    return { ok: true, count };
  } catch (e) {
    return { ok: false, errorCode: classifyCleanupErrorLogged('cleanupSpots.countActive', e) };
  }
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

  const { data, error } = await getSupabase()
    .from('cleanup_spots')
    .update({ cleaned_reward_claimed: true })
    .eq('id', spotId)
    .eq('status', 'cleaned')
    .eq('cleaned_reward_claimed', false)
    .select('id');

  if (error) {
    if (__DEV__) console.warn('[cleanupSpots] claim reward failed', error.message);
    return false;
  }

  return (data?.length ?? 0) > 0;
}

function mapInsertError(error: unknown): CleanupActionErrorCode {
  const classified = classifyCleanupErrorLogged('cleanupSpots.insert', error);
  return classified;
}

async function inspectSpotActionBlock(spotId: string): Promise<CleanupActionErrorCode> {
  try {
    const { data, error } = await getSupabase()
      .from('cleanup_spots')
      .select('status, cleaned_reward_claimed')
      .eq('id', spotId)
      .maybeSingle();

    if (error) {
      return classifyCleanupErrorLogged('cleanupSpots.inspect', error);
    }
    if (!data) return 'already_processed';
    if (data.status === 'pending_review' || data.status === 'rejected') return 'moderation';
    if (data.status === 'cleaned' && data.cleaned_reward_claimed) {
      return 'reward_already_claimed';
    }
    return 'already_processed';
  } catch (e) {
    return classifyCleanupErrorLogged('cleanupSpots.inspect', e);
  }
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
  errorCode: CleanupActionErrorCode | null;
}> {
  const { kind, reportPhotoPath, note } = options;
  const trimmedNote = note?.trim() || null;

  if (!isSupabaseConfigured()) {
    return { spot: null, errorCode: 'missing_supabase' };
  }

  if (kind === 'trash' && !reportPhotoPath?.trim()) {
    return { spot: null, errorCode: 'photo_required' };
  }

  if (kind === 'help' && !trimmedNote) {
    return { spot: null, errorCode: 'description_required' };
  }

  try {
    const userId = await getCurrentAuthUserId();
    if (!userId) {
      return { spot: null, errorCode: 'not_authenticated' };
    }

    const activeResult = await countActiveCleanupSpotsForUser(userId);
    if (!activeResult.ok) {
      return { spot: null, errorCode: activeResult.errorCode };
    }
    if (activeResult.count >= CLEANUP_SPOT_MAX_ACTIVE_PER_USER) {
      return { spot: null, errorCode: 'active_limit' };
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
      return {
        spot: null,
        errorCode: mapInsertError(insertError),
      };
    }

    const spot = await fetchLatestOwnPendingSpot(userId, latitude, longitude);
    if (spot) {
      return { spot, errorCode: null };
    }

    classifyCleanupErrorLogged('cleanupSpots.insertInvisible', 'insert_ok_but_row_not_visible');
    return {
      spot: null,
      errorCode: 'unknown',
    };
  } catch (e) {
    return { spot: null, errorCode: classifyCleanupErrorLogged('cleanupSpots.create', e) };
  }
}

export async function submitCleanupProof(
  spotId: string,
  proofPath: string
): Promise<{ ok: boolean; errorCode: CleanupActionErrorCode | null }> {
  if (!isSupabaseConfigured()) {
    return { ok: false, errorCode: 'missing_supabase' };
  }

  if (!proofPath.trim()) {
    return { ok: false, errorCode: 'photo_required' };
  }

  try {
    const userId = await getCurrentAuthUserId();
    if (!userId) {
      return { ok: false, errorCode: 'not_authenticated' };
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
      return { ok: false, errorCode: classifyCleanupErrorLogged('cleanupSpots.submitProof', error) };
    }

    if (!data?.length) {
      return { ok: false, errorCode: await inspectSpotActionBlock(spotId) };
    }

    return { ok: true, errorCode: null };
  } catch (e) {
    return { ok: false, errorCode: classifyCleanupErrorLogged('cleanupSpots.submitProof', e) };
  }
}

/** Help quest: volunteer responds without proof photo; reward from requester comes later. */
export async function respondToHelpSpot(
  spotId: string
): Promise<{ ok: boolean; errorCode: CleanupActionErrorCode | null }> {
  if (!isSupabaseConfigured()) {
    return { ok: false, errorCode: 'missing_supabase' };
  }

  try {
    const userId = await getCurrentAuthUserId();
    if (!userId) {
      return { ok: false, errorCode: 'not_authenticated' };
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
      return { ok: false, errorCode: classifyCleanupErrorLogged('cleanupSpots.respondHelp', error) };
    }

    if (!data?.length) {
      return { ok: false, errorCode: await inspectSpotActionBlock(spotId) };
    }

    return { ok: true, errorCode: null };
  } catch (e) {
    return { ok: false, errorCode: classifyCleanupErrorLogged('cleanupSpots.respondHelp', e) };
  }
}

export async function acknowledgeOwnerCleanupSpot(
  spotId: string
): Promise<{ ok: boolean; errorCode: CleanupActionErrorCode | null }> {
  if (!isSupabaseConfigured()) {
    return { ok: false, errorCode: 'missing_supabase' };
  }

  try {
    const { data, error } = await getSupabase()
      .from('cleanup_spots')
      .update({ owner_acknowledged_at: nowIso() })
      .eq('id', spotId)
      .eq('status', 'cleaned')
      .is('owner_acknowledged_at', null)
      .select('id');

    if (error) {
      return {
        ok: false,
        errorCode: classifyCleanupErrorLogged('cleanupSpots.ownerAcknowledge', error),
      };
    }

    if (!data?.length) {
      return { ok: false, errorCode: await inspectSpotActionBlock(spotId) };
    }

    return { ok: true, errorCode: null };
  } catch (e) {
    return {
      ok: false,
      errorCode: classifyCleanupErrorLogged('cleanupSpots.ownerAcknowledge', e),
    };
  }
}

export async function deleteOwnCleanupSpot(
  spotId: string
): Promise<{ ok: boolean; errorCode: CleanupActionErrorCode | null }> {
  if (!isSupabaseConfigured()) {
    return { ok: false, errorCode: 'missing_supabase' };
  }

  try {
    const { error } = await getSupabase().from('cleanup_spots').delete().eq('id', spotId);

    if (error) {
      return { ok: false, errorCode: classifyCleanupErrorLogged('cleanupSpots.delete', error) };
    }

    return { ok: true, errorCode: null };
  } catch (e) {
    return { ok: false, errorCode: classifyCleanupErrorLogged('cleanupSpots.delete', e) };
  }
}
