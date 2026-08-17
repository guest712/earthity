import type { CleanupSpot } from '../../features/cleanupSpots/cleanupSpot.types';
import {
  classifyCleanupErrorLogged,
  type CleanupActionErrorCode,
} from '../../features/cleanupSpots/cleanupActionError';
import { getCurrentAuthUserId } from './cleanupSpots';
import { getSupabase, isSupabaseConfigured } from './client';

const QUEUE_SELECT =
  'id, user_id, latitude, longitude, kind, status, note, created_at, expires_at, cleaned_at, cleaned_by, report_photo_path, proof_path, owner_acknowledged_at, cleaned_reward_claimed';

type QueueRow = {
  id: string;
  user_id: string;
  latitude: number;
  longitude: number;
  kind: 'trash';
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

function mapQueueRow(row: QueueRow): CleanupSpot {
  return {
    id: row.id,
    userId: row.user_id,
    latitude: row.latitude,
    longitude: row.longitude,
    kind: row.kind,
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
  };
}

export async function isCurrentUserModerator(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const userId = await getCurrentAuthUserId();
  if (!userId) return false;

  const { data, error } = await getSupabase()
    .from('app_moderators')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    if (__DEV__) console.warn('[moderation] isModerator failed', error.message);
    return false;
  }

  return data != null;
}

export async function fetchModerationQueue(): Promise<CleanupSpot[]> {
  if (!isSupabaseConfigured()) return [];

  const { data, error } = await getSupabase()
    .from('cleanup_spots')
    .select(QUEUE_SELECT)
    .in('status', ['pending_review', 'pending_cleanup'])
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    if (__DEV__) console.warn('[moderation] fetch queue failed', error.message);
    return [];
  }

  return (data as QueueRow[] | null)?.map(mapQueueRow) ?? [];
}

export type ModerationActionResult = {
  ok: boolean;
  errorCode: CleanupActionErrorCode | null;
};

async function runModerationUpdate(
  scope: string,
  run: () => PromiseLike<{ data: { id?: string }[] | null; error: unknown }>
): Promise<ModerationActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, errorCode: 'missing_supabase' };
  }

  try {
    const { data, error } = await run();
    if (error) {
      return { ok: false, errorCode: classifyCleanupErrorLogged(scope, error) };
    }
    if (!data?.length) {
      return { ok: false, errorCode: 'already_processed' };
    }
    return { ok: true, errorCode: null };
  } catch (e) {
    return { ok: false, errorCode: classifyCleanupErrorLogged(scope, e) };
  }
}

export async function approveReportSpot(spotId: string): Promise<ModerationActionResult> {
  return runModerationUpdate('moderation.approveReport', async () =>
    getSupabase()
      .from('cleanup_spots')
      .update({ status: 'open' })
      .eq('id', spotId)
      .eq('status', 'pending_review')
      .select('id')
  );
}

export async function rejectReportSpot(spotId: string): Promise<ModerationActionResult> {
  return runModerationUpdate('moderation.rejectReport', async () =>
    getSupabase()
      .from('cleanup_spots')
      .update({ status: 'rejected' })
      .eq('id', spotId)
      .eq('status', 'pending_review')
      .select('id')
  );
}

export async function approveCleanupSpot(spotId: string): Promise<ModerationActionResult> {
  return runModerationUpdate('moderation.approveCleanup', async () =>
    getSupabase()
      .from('cleanup_spots')
      .update({ status: 'cleaned', cleaned_at: new Date().toISOString() })
      .eq('id', spotId)
      .eq('status', 'pending_cleanup')
      .select('id')
  );
}

export async function rejectCleanupSpot(spotId: string): Promise<ModerationActionResult> {
  return runModerationUpdate('moderation.rejectCleanup', async () =>
    getSupabase()
      .from('cleanup_spots')
      .update({
        status: 'open',
        cleaned_by: null,
        proof_path: null,
      })
      .eq('id', spotId)
      .eq('status', 'pending_cleanup')
      .select('id')
  );
}
