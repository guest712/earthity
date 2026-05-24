import type { CleanupSpot } from '../../features/cleanupSpots/cleanupSpot.types';

export function getCleanupSpotMarkerStyle(
  spot: CleanupSpot,
  selected: boolean
): { backgroundColor: string; borderColor: string; borderWidth: number } {
  if (spot.status === 'pending_review') {
    return {
      backgroundColor: selected ? 'rgba(120,160,220,0.45)' : 'rgba(80,120,200,0.28)',
      borderColor: '#7aa8e8',
      borderWidth: selected ? 2 : 1,
    };
  }

  if (spot.status === 'pending_cleanup') {
    return {
      backgroundColor: selected ? 'rgba(220,180,80,0.45)' : 'rgba(200,150,60,0.28)',
      borderColor: '#d0a040',
      borderWidth: selected ? 2 : 1,
    };
  }

  if (spot.status === 'cleaned') {
    return {
      backgroundColor: selected ? 'rgba(90,173,106,0.45)' : 'rgba(70,140,90,0.28)',
      borderColor: '#5aad6a',
      borderWidth: selected ? 2 : 1,
    };
  }

  if (selected) {
    return {
      backgroundColor: 'rgba(232,160,80,0.4)',
      borderColor: '#e8a050',
      borderWidth: 2,
    };
  }

  if (spot.rewardTier === 'epic') {
    return {
      backgroundColor: 'rgba(232, 201, 122, 0.35)',
      borderColor: '#e8c97a',
      borderWidth: 2,
    };
  }

  if (spot.rewardTier === 'rare') {
    return {
      backgroundColor: 'rgba(232, 160, 80, 0.22)',
      borderColor: '#d09050',
      borderWidth: 1,
    };
  }

  return {
    backgroundColor: 'rgba(12,18,12,0.55)',
    borderColor: '#5aad6a',
    borderWidth: 1,
  };
}
