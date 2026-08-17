export type CleanupActionErrorCode =
  | 'offline'
  | 'not_authenticated'
  | 'location_permission'
  | 'location_unavailable'
  | 'too_far'
  | 'active_limit'
  | 'photo_required'
  | 'photo_cancelled'
  | 'photo_upload_failed'
  | 'storage_unavailable'
  | 'already_processed'
  | 'reward_already_claimed'
  | 'moderation'
  | 'description_required'
  | 'missing_supabase'
  | 'schema_outdated'
  | 'unknown';

/** Create/confirm/close share the same player-facing codes. */
export type CreateCleanupSpotErrorCode = CleanupActionErrorCode;

export function logCleanupUnknownError(scope: string, detail: unknown): void {
  if (!__DEV__) return;
  console.warn(`[cleanup] ${scope}`, detail);
}

function textOf(error: unknown): string {
  if (typeof error === 'string') return error;
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object') {
    const record = error as {
      message?: unknown;
      error?: unknown;
      code?: unknown;
      details?: unknown;
      hint?: unknown;
    };
    return [record.message, record.error, record.code, record.details, record.hint]
      .filter((part) => typeof part === 'string' && part.trim())
      .join(' ');
  }
  return '';
}

function statusOf(error: unknown): number | null {
  if (!error || typeof error !== 'object') return null;
  const record = error as { status?: unknown; statusCode?: unknown };
  const raw = record.status ?? record.statusCode;
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string' && raw.trim()) {
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function isOfflineLikeError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;

  const status = statusOf(error);
  if (status === 0 || status === 408) {
    return true;
  }

  const message = textOf(error).toLowerCase();
  return (
    message.includes('network request failed') ||
    message.includes('failed to fetch') ||
    message.includes('fetch failed') ||
    message.includes('networkerror') ||
    message.includes('network error') ||
    message.includes('err_internet_disconnected') ||
    message.includes('err_network') ||
    message.includes('err_connection') ||
    message.includes('econnrefused') ||
    message.includes('enotfound') ||
    message.includes('etimedout') ||
    message.includes('eai_again') ||
    message.includes('socket') ||
    message.includes('timed out') ||
    message.includes('timeout') ||
    message.includes('offline') ||
    message.includes('internet') ||
    message.includes('load failed') ||
    message.includes('connection reset') ||
    message.includes('connection refused')
  );
}

function isAuthLikeMessage(message: string): boolean {
  return (
    message.includes('jwt') ||
    message.includes('not authenticated') ||
    message.includes('unauthenticated') ||
    message.includes('invalid claim') ||
    message.includes('unauthorized') ||
    message.includes('permission denied for') ||
    message.includes('session') && message.includes('expired') ||
    message.includes('sign in') ||
    message.includes('auth session missing')
  );
}

function isStorageLikeMessage(message: string): boolean {
  return (
    message.includes('bucket') ||
    message.includes('storage') ||
    message.includes('object not found') ||
    message.includes('payload too large') ||
    message.includes('mime type') ||
    message.includes('entity too large') ||
    message.includes('cleanup-photos')
  );
}

function isSchemaLikeMessage(message: string): boolean {
  return (
    message.includes('report_photo_path') ||
    message.includes('proof_path') ||
    message.includes('owner_acknowledged_at') ||
    message.includes('pending_review') ||
    message.includes('pending_cleanup') ||
    message.includes('cleanup_spots_status_check') ||
    message.includes('schema cache') ||
    message.includes('could not find the') ||
    message.includes('column') && message.includes('does not exist')
  );
}

function isAlreadyProcessedMessage(message: string): boolean {
  return (
    message.includes('not_updated') ||
    message.includes('0 rows') ||
    message.includes('json object requested') ||
    message.includes('already') && (message.includes('cleaned') || message.includes('claimed'))
  );
}

function isModerationLikeMessage(message: string): boolean {
  return (
    message.includes('moderat') ||
    message.includes('pending_review') ||
    message.includes('rejected')
  );
}

/**
 * Maps a Supabase/PostgREST/Storage/network failure to a player-facing code.
 * Never return the raw message to UI — log unknowns in __DEV__ only.
 */
export function classifyCleanupError(error: unknown): CleanupActionErrorCode {
  if (isOfflineLikeError(error)) return 'offline';

  const status = statusOf(error);
  if (status === 401) return 'not_authenticated';

  const message = textOf(error).toLowerCase();
  if (!message) return 'unknown';

  if (isAuthLikeMessage(message) || message.includes('pgrst301')) {
    return 'not_authenticated';
  }
  if (isStorageLikeMessage(message) || status === 413) return 'storage_unavailable';
  if (isSchemaLikeMessage(message)) return 'schema_outdated';
  if (isModerationLikeMessage(message)) return 'moderation';
  if (isAlreadyProcessedMessage(message)) return 'already_processed';

  return 'unknown';
}

export function classifyCleanupErrorLogged(scope: string, error: unknown): CleanupActionErrorCode {
  const code = classifyCleanupError(error);
  if (code === 'unknown' || code === 'schema_outdated') {
    logCleanupUnknownError(scope, error);
  }
  return code === 'schema_outdated' ? 'unknown' : code;
}
