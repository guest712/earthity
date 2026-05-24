export type MapLatLng = { latitude: number; longitude: number };

export type CleanupSpotStatus =
  | 'pending_review'
  | 'open'
  | 'in_raid'
  | 'pending_cleanup'
  | 'cleaned'
  | 'expired'
  | 'rejected';

export type CleanupSpotRewardTier = 'normal' | 'rare' | 'epic';

export type CleanupSpot = {
  id: string;
  userId: string;
  latitude: number;
  longitude: number;
  kind: 'trash';
  status: CleanupSpotStatus;
  note: string | null;
  createdAt: string;
  expiresAt: string | null;
  cleanedAt: string | null;
  cleanedBy: string | null;
  reportPhotoPath: string | null;
  proofPath: string | null;
  ownerAcknowledgedAt: string | null;
  cleanedRewardClaimed: boolean;
  rewardMultiplier: number;
  rewardTier: CleanupSpotRewardTier;
};

export type CreateCleanupSpotErrorCode =
  | 'missing_supabase'
  | 'not_authenticated'
  | 'active_limit'
  | 'photo_required'
  | 'photo_upload_failed'
  | 'schema_outdated'
  | 'unknown';

export type CleanupSpotMapBounds = {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
};
