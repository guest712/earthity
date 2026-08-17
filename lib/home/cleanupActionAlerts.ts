import type { LocaleStrings } from '../i18n/locale-strings';
import type { CleanupActionErrorCode } from '../../features/cleanupSpots/cleanupActionError';
import { Alert } from '../ui/appAlert';

export function getCleanupErrorCopy(
  t: LocaleStrings,
  code: CleanupActionErrorCode
): { title: string; body: string } {
  switch (code) {
    case 'offline':
      return { title: t.cleanupErrorOfflineTitle, body: t.cleanupErrorOfflineBody };
    case 'not_authenticated':
      return { title: t.cleanupErrorNotSignedInTitle, body: t.cleanupErrorNotSignedInBody };
    case 'location_permission':
      return {
        title: t.cleanupErrorLocationPermissionTitle,
        body: t.cleanupErrorLocationPermissionBody,
      };
    case 'location_unavailable':
      return {
        title: t.cleanupErrorLocationPendingTitle,
        body: t.cleanupErrorLocationPendingBody,
      };
    case 'too_far':
      return { title: t.cleanupPlacementTooFarTitle, body: t.cleanupPlacementTooFarBody };
    case 'active_limit':
      return { title: t.cleanupReportActiveLimitTitle, body: t.cleanupReportActiveLimitBody };
    case 'photo_required':
    case 'photo_cancelled':
      return { title: t.cleanupErrorPhotoMissingTitle, body: t.cleanupErrorPhotoMissingBody };
    case 'photo_upload_failed':
      return { title: t.cleanupErrorPhotoUploadTitle, body: t.cleanupPhotoUploadFailed };
    case 'storage_unavailable':
      return { title: t.cleanupErrorStorageTitle, body: t.cleanupErrorStorageBody };
    case 'already_processed':
      return {
        title: t.cleanupErrorAlreadyProcessedTitle,
        body: t.cleanupErrorAlreadyProcessedBody,
      };
    case 'reward_already_claimed':
      return {
        title: t.cleanupErrorRewardClaimedTitle,
        body: t.cleanupErrorRewardClaimedBody,
      };
    case 'moderation':
      return { title: t.cleanupErrorModerationTitle, body: t.cleanupErrorModerationBody };
    case 'description_required':
      return { title: t.cleanupReportError, body: t.cleanupPlacementDescriptionRequired };
    case 'missing_supabase':
    case 'schema_outdated':
    case 'unknown':
    default:
      return { title: t.cleanupErrorUnknownTitle, body: t.cleanupErrorUnknownBody };
  }
}

export function alertCleanupActionError(t: LocaleStrings, code: CleanupActionErrorCode): void {
  const { title, body } = getCleanupErrorCopy(t, code);
  Alert.alert(title, body, undefined, { tone: 'warning' });
}

export function alertCleanupPhotoCaptureError(
  t: LocaleStrings,
  reason: 'denied' | 'cancelled'
): void {
  if (reason === 'denied') {
    Alert.alert(t.cleanupErrorPhotoMissingTitle, t.cleanupPhotoPermissionDenied, undefined, {
      tone: 'warning',
    });
    return;
  }
  alertCleanupActionError(t, 'photo_cancelled');
}
