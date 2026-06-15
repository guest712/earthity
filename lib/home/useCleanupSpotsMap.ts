import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import type { Region } from 'react-native-maps';

import {
  CLEANUP_SPOT_PLACE_MAX_DISTANCE_M,
  CLEANUP_SPOTS_FETCH_DEBOUNCE_MS,
} from '../../features/cleanupSpots/cleanupSpot.constants';
import { computeCleanupCleaningRewards } from '../../features/cleanupSpots/cleanupReward';
import type { CleanupSpot, CleanupSpotKind, MapLatLng } from '../../features/cleanupSpots/cleanupSpot.types';
import type { LocaleStrings } from '../i18n/locale-strings';
import { getDistance } from '../shared/game-utils';
import {
  captureCleanupPhoto,
  uploadProofPhoto,
  uploadReportPhoto,
} from '../supabase/cleanupPhoto';
import {
  claimCleanupReward,
  createCleanupSpotAt,
  deleteOwnCleanupSpot,
  fetchCleanupSpotsInBounds,
  fetchInvolvedPendingCleanupInBounds,
  fetchOwnActiveCleanupSpots,
  fetchOwnPendingCleanupSpotsInBounds,
  fetchOwnerUnacknowledgedCleanedInBounds,
  fetchUnclaimedCleanupRewards,
  acknowledgeOwnerCleanupSpot,
  getCurrentAuthUserId,
  regionToCleanupBounds,
  respondToHelpSpot,
  submitCleanupProof,
} from '../supabase/cleanupSpots';
import { isSupabaseConfigured } from '../supabase/client';

type CleanupRewardGrant = {
  dobri: number;
  xp: number;
  multiplier: number;
};

type Args = {
  t: LocaleStrings;
  location: MapLatLng | null;
  mapRegion: Region | null;
  devBypassDistance: boolean;
  onGrantCleanupReward: (grant: CleanupRewardGrant) => void;
};

function alertCleanupSaveError(
  t: LocaleStrings,
  errorCode: string | null | undefined,
  detail: string | null | undefined
) {
  if (errorCode === 'schema_outdated') {
    Alert.alert(t.cleanupReportError, t.cleanupReportErrorMigration);
    return;
  }
  if (errorCode === 'description_required') {
    Alert.alert(t.cleanupReportError, t.cleanupPlacementDescriptionRequired);
    return;
  }
  const body = detail ? t.cleanupReportErrorDetail.replace('{detail}', detail) : undefined;
  Alert.alert(t.cleanupReportError, body);
}

function mergeSpotsById(...lists: CleanupSpot[][]): CleanupSpot[] {
  const byId = new Map<string, CleanupSpot>();
  for (const list of lists) {
    for (const spot of list) {
      byId.set(spot.id, spot);
    }
  }
  return Array.from(byId.values());
}

function newReportFileId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function useCleanupSpotsMap({
  t,
  location,
  mapRegion,
  devBypassDistance,
  onGrantCleanupReward,
}: Args) {
  const [spots, setSpots] = useState<CleanupSpot[]>([]);
  const [selectedSpot, setSelectedSpot] = useState<CleanupSpot | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [placementMode, setPlacementMode] = useState(false);
  const [draftCoordinate, setDraftCoordinate] = useState<MapLatLng | null>(null);
  const [draftKind, setDraftKind] = useState<CleanupSpotKind>('trash');
  const [draftNote, setDraftNote] = useState('');
  const fetchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const claimUnclaimedCleanupRewards = useCallback(async () => {
    const userId = await getCurrentAuthUserId();
    if (!userId) return;

    const unclaimed = await fetchUnclaimedCleanupRewards(userId);
    const rewardable = unclaimed.filter((spot) => spot.kind !== 'help');
    if (rewardable.length === 0) return;

    for (const spot of rewardable) {
      onGrantCleanupReward(computeCleanupCleaningRewards(spot));
      await claimCleanupReward(spot.id);
    }

    Alert.alert(t.cleanupRewardApprovedTitle, t.cleanupRewardApprovedBody);
  }, [onGrantCleanupReward, t]);

  const refreshSpots = useCallback(
    async (region: Region) => {
      if (!isSupabaseConfigured()) {
        setSpots([]);
        return;
      }
      const bounds = regionToCleanupBounds(region);
      const userId = await getCurrentAuthUserId();
      const [publicSpots, pendingOwn, pendingCleanup, ownerCleaned] = await Promise.all([
        fetchCleanupSpotsInBounds(bounds),
        userId ? fetchOwnPendingCleanupSpotsInBounds(userId, bounds) : Promise.resolve([]),
        userId ? fetchInvolvedPendingCleanupInBounds(userId, bounds) : Promise.resolve([]),
        userId ? fetchOwnerUnacknowledgedCleanedInBounds(userId, bounds) : Promise.resolve([]),
      ]);
      setSpots(mergeSpotsById(publicSpots, pendingOwn, pendingCleanup, ownerCleaned));
      await claimUnclaimedCleanupRewards();
    },
    [claimUnclaimedCleanupRewards]
  );

  const exitPlacementMode = useCallback(() => {
    setPlacementMode(false);
    setDraftCoordinate(null);
    setDraftKind('trash');
    setDraftNote('');
  }, []);

  const isWithinPlacementRadius = useCallback(
    (coord: MapLatLng): boolean => {
      if (!location) return false;
      if (devBypassDistance) return true;
      return (
        getDistance(location.latitude, location.longitude, coord.latitude, coord.longitude) <=
        CLEANUP_SPOT_PLACE_MAX_DISTANCE_M
      );
    },
    [devBypassDistance, location]
  );

  useEffect(() => {
    void getCurrentAuthUserId().then(setCurrentUserId);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    const region =
      mapRegion ??
      (location
        ? {
            latitude: location.latitude,
            longitude: location.longitude,
            latitudeDelta: 0.02,
            longitudeDelta: 0.02,
          }
        : null);
    if (!region) return;

    if (fetchDebounceRef.current) {
      clearTimeout(fetchDebounceRef.current);
    }

    fetchDebounceRef.current = setTimeout(() => {
      void refreshSpots(region);
    }, CLEANUP_SPOTS_FETCH_DEBOUNCE_MS);

    return () => {
      if (fetchDebounceRef.current) {
        clearTimeout(fetchDebounceRef.current);
      }
    };
  }, [mapRegion, location, refreshSpots]);

  const finalizeCreatedSpot = useCallback(
    async (spot: CleanupSpot) => {
      exitPlacementMode();
      setSpots((prev) => mergeSpotsById(prev, [spot]));
      setSelectedSpot(spot);
      Alert.alert(t.cleanupSpotPendingReview, t.cleanupReportPendingSuccess);
      if (mapRegion) {
        await refreshSpots(mapRegion);
      }
    },
    [exitPlacementMode, mapRegion, refreshSpots, t]
  );

  const handleActiveLimitError = useCallback(
    async (userId: string) => {
      const ownActive = await fetchOwnActiveCleanupSpots(userId);
      if (ownActive.length > 0) {
        setSpots((prev) => mergeSpotsById(prev, ownActive));
      }
      const limitBody = t.cleanupReportActiveLimitBody.replace(
        '{count}',
        String(ownActive.length > 0 ? ownActive.length : 3)
      );
      Alert.alert(t.cleanupReportActiveLimitTitle, limitBody);
    },
    [t]
  );

  const submitPlacementAt = useCallback(
    (coord: MapLatLng, kind: CleanupSpotKind, note: string) => {
      if (!isSupabaseConfigured()) {
        Alert.alert(t.cleanupReportError);
        return;
      }

      const trimmedNote = note.trim();
      if (kind === 'help' && !trimmedNote) {
        Alert.alert(t.cleanupReportError, t.cleanupPlacementDescriptionRequired);
        return;
      }

      const runCreate = async (reportPhotoPath: string | null) => {
        setIsSubmitting(true);
        try {
          const userId = await getCurrentAuthUserId();
          if (!userId) {
            Alert.alert(t.cleanupReportError);
            return;
          }

          const { spot, error, errorCode } = await createCleanupSpotAt(coord.latitude, coord.longitude, {
            kind,
            reportPhotoPath,
            note: trimmedNote || t.cleanupReportMessage,
          });
          if (errorCode === 'active_limit') {
            await handleActiveLimitError(userId);
            return;
          }
          if (error || !spot) {
            alertCleanupSaveError(t, errorCode, error);
            return;
          }
          await finalizeCreatedSpot(spot);
        } finally {
          setIsSubmitting(false);
        }
      };

      if (kind === 'help') {
        Alert.alert(t.cleanupSpotHelpTitle, trimmedNote, [
          { text: t.cleanupReportCancel, style: 'cancel' },
          {
            text: t.cleanupReportConfirm,
            onPress: () => {
              void runCreate(null);
            },
          },
        ]);
        return;
      }

      Alert.alert(t.cleanupReportTitle, `${t.cleanupReportMessage}\n\n${t.cleanupReportPhotoHint}`, [
        { text: t.cleanupReportCancel, style: 'cancel' },
        {
          text: t.cleanupReportConfirm,
          onPress: () => {
            void (async () => {
              setIsSubmitting(true);
              try {
                const userId = await getCurrentAuthUserId();
                if (!userId) {
                  Alert.alert(t.cleanupReportError);
                  return;
                }

                const capture = await captureCleanupPhoto();
                if (!capture.ok) {
                  if (capture.reason === 'denied') {
                    Alert.alert(t.cleanupSpotTitle, t.cleanupPhotoPermissionDenied);
                  }
                  return;
                }

                const upload = await uploadReportPhoto(userId, newReportFileId(), capture.uri);
                if ('error' in upload) {
                  Alert.alert(t.cleanupPhotoUploadFailed, upload.error);
                  return;
                }

                const { spot, error, errorCode } = await createCleanupSpotAt(
                  coord.latitude,
                  coord.longitude,
                  {
                    kind: 'trash',
                    reportPhotoPath: upload.path,
                    note: trimmedNote || t.cleanupReportMessage,
                  }
                );
                if (errorCode === 'active_limit') {
                  await handleActiveLimitError(userId);
                  return;
                }
                if (error || !spot) {
                  alertCleanupSaveError(t, errorCode, error);
                  return;
                }
                await finalizeCreatedSpot(spot);
              } finally {
                setIsSubmitting(false);
              }
            })();
          },
        },
      ]);
    },
    [finalizeCreatedSpot, handleActiveLimitError, t]
  );

  const onMapPressPlacement = useCallback(
    (coord: MapLatLng) => {
      if (!placementMode || !location) return;

      if (!isWithinPlacementRadius(coord)) {
        Alert.alert(t.cleanupPlacementTooFarTitle, t.cleanupPlacementTooFarBody);
        return;
      }

      setDraftCoordinate(coord);
    },
    [isWithinPlacementRadius, location, placementMode, t]
  );

  const confirmPlacementDraft = useCallback(() => {
    if (!draftCoordinate) {
      Alert.alert(t.cleanupPlacementPickFirst);
      return;
    }
    submitPlacementAt(draftCoordinate, draftKind, draftNote);
  }, [draftCoordinate, draftKind, draftNote, submitPlacementAt, t]);

  const onPressReportTrash = useCallback(() => {
    if (!location) {
      Alert.alert(t.cleanupReportNoLocation);
      return;
    }
    if (!isSupabaseConfigured()) {
      Alert.alert(t.cleanupReportError);
      return;
    }

    if (placementMode) {
      exitPlacementMode();
      return;
    }

    setPlacementMode(true);
    setDraftCoordinate(null);
    setDraftKind('trash');
    setDraftNote('');
  }, [exitPlacementMode, location, placementMode, t]);

  const onPressSpot = useCallback(
    (spot: CleanupSpot) => {
      if (placementMode) return;
      setSelectedSpot(spot);
    },
    [placementMode]
  );

  const dismissSpot = useCallback(() => {
    setSelectedSpot(null);
  }, []);

  const markSelectedCleaned = useCallback(() => {
    if (!selectedSpot) return;

    if (selectedSpot.kind === 'help') {
      Alert.alert(t.cleanupSpotMarkHelpedConfirm, t.cleanupSpotHelpRewardLaterHint, [
        { text: t.no, style: 'cancel' },
        {
          text: t.yes,
          onPress: () => {
            void (async () => {
              setIsSubmitting(true);
              try {
                const { ok, error: helpError } = await respondToHelpSpot(selectedSpot.id);
                if (!ok) {
                  alertCleanupSaveError(t, helpError?.includes('kind') ? 'schema_outdated' : null, helpError);
                  return;
                }
                setSelectedSpot(null);
                Alert.alert(t.cleanupSpotPendingCleanup, t.cleanupSpotHelpPendingHint);
                if (mapRegion) {
                  await refreshSpots(mapRegion);
                }
              } finally {
                setIsSubmitting(false);
              }
            })();
          },
        },
      ]);
      return;
    }

    Alert.alert(
      t.cleanupSpotMarkCleanedConfirm,
      t.cleanupMarkCleanedPhotoHint,
      [
        { text: t.no, style: 'cancel' },
        {
          text: t.yes,
          onPress: () => {
            void (async () => {
              setIsSubmitting(true);
              try {
                const userId = await getCurrentAuthUserId();
                if (!userId) {
                  Alert.alert(t.cleanupReportError);
                  return;
                }

                const capture = await captureCleanupPhoto();
                if (!capture.ok) {
                  if (capture.reason === 'denied') {
                    Alert.alert(t.cleanupSpotTitle, t.cleanupPhotoPermissionDenied);
                  }
                  return;
                }

                const upload = await uploadProofPhoto(userId, selectedSpot.id, capture.uri);
                if ('error' in upload) {
                  Alert.alert(t.cleanupPhotoUploadFailed, upload.error);
                  return;
                }

                const { ok, error: cleanError } = await submitCleanupProof(
                  selectedSpot.id,
                  upload.path
                );
                if (!ok) {
                  alertCleanupSaveError(
                    t,
                    cleanError?.includes('proof') ||
                      cleanError?.includes('column') ||
                      cleanError?.includes('pending_cleanup')
                      ? 'schema_outdated'
                      : null,
                    cleanError
                  );
                  return;
                }
                setSelectedSpot(null);
                Alert.alert(t.cleanupSpotPendingCleanup, t.cleanupCleanupPendingSuccess);
                if (mapRegion) {
                  await refreshSpots(mapRegion);
                }
              } finally {
                setIsSubmitting(false);
              }
            })();
          },
        },
      ]
    );
  }, [mapRegion, refreshSpots, selectedSpot, t]);

  const deleteSelectedOwnSpot = useCallback(() => {
    if (!selectedSpot) return;

    Alert.alert(t.cleanupSpotYourReport, t.cleanupSpotDeleteConfirm, [
      { text: t.no, style: 'cancel' },
      {
        text: t.yes,
        style: 'destructive',
        onPress: () => {
          void (async () => {
            setIsSubmitting(true);
            try {
              const ok = await deleteOwnCleanupSpot(selectedSpot.id);
              if (!ok) {
                Alert.alert(t.cleanupReportError);
                return;
              }
              setSpots((prev) => prev.filter((s) => s.id !== selectedSpot.id));
              setSelectedSpot(null);
              if (mapRegion) {
                await refreshSpots(mapRegion);
              }
            } finally {
              setIsSubmitting(false);
            }
          })();
        },
      },
    ]);
  }, [mapRegion, refreshSpots, selectedSpot, t]);

  const acknowledgeSelectedOwnerCleanup = useCallback(() => {
    if (!selectedSpot) return;

    void (async () => {
      setIsSubmitting(true);
      try {
        const ok = await acknowledgeOwnerCleanupSpot(selectedSpot.id);
        if (!ok) {
          Alert.alert(t.cleanupReportError, t.cleanupReportErrorMigration);
          return;
        }
        setSpots((prev) => prev.filter((s) => s.id !== selectedSpot.id));
        setSelectedSpot(null);
        if (mapRegion) {
          await refreshSpots(mapRegion);
        }
      } finally {
        setIsSubmitting(false);
      }
    })();
  }, [mapRegion, refreshSpots, selectedSpot, t]);

  return {
    cleanupSpots: spots,
    selectedCleanupSpot: selectedSpot,
    currentUserId,
    isCleanupSubmitting: isSubmitting,
    cleanupPlacementMode: placementMode,
    cleanupDraftCoordinate: draftCoordinate,
    cleanupDraftKind: draftKind,
    setCleanupDraftKind: setDraftKind,
    cleanupDraftNote: draftNote,
    setCleanupDraftNote: setDraftNote,
    cleanupPlacementRadiusM: CLEANUP_SPOT_PLACE_MAX_DISTANCE_M,
    onPressReportTrash,
    onMapPressPlacement,
    confirmPlacementDraft,
    cancelPlacementMode: exitPlacementMode,
    onPressCleanupSpot: onPressSpot,
    dismissCleanupSpot: dismissSpot,
    markSelectedCleanupCleaned: markSelectedCleaned,
    deleteSelectedOwnCleanupSpot: deleteSelectedOwnSpot,
    acknowledgeSelectedOwnerCleanup,
  };
}
