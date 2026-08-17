import React, { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { Marker } from 'react-native-maps';

import type { CleanupSpot, CleanupSpotKind } from '../../features/cleanupSpots/cleanupSpot.types';
import { MAP_LAYER_Z_INDEX } from '../../lib/map/mapMarker.constants';
import { getCleanupSpotMarkerStyle } from './cleanupSpotMarkerStyle';

export function cleanupSpotMarkerEmoji(kind: CleanupSpotKind): string {
  return kind === 'help' ? '🤝' : '🗑️';
}

export const CLEANUP_MARKER_SIZE = 40;

const markerBubbleBase = {
  width: CLEANUP_MARKER_SIZE,
  height: CLEANUP_MARKER_SIZE,
  borderRadius: CLEANUP_MARKER_SIZE / 2,
  overflow: 'hidden' as const,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
};

type Props = {
  coordinate: { latitude: number; longitude: number };
  spot?: CleanupSpot;
  selected?: boolean;
  zIndex?: number;
  title?: string;
  epicLabel?: string;
  onPress?: (e: { stopPropagation?: () => void }) => void;
  /** Placement draft pin — fixed orange style, no spot metadata. */
  draft?: boolean;
  draftKind?: CleanupSpotKind;
};

/** Fixed-size circle + short tracksViewChanges — same approach as user avatar / creature markers. */
export default function CleanupSpotMapMarker({
  coordinate,
  spot,
  selected = false,
  zIndex = MAP_LAYER_Z_INDEX.cleanup,
  title,
  epicLabel,
  onPress,
  draft = false,
  draftKind = 'trash',
}: Props) {
  const [tracksViewChanges, setTracksViewChanges] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setTracksViewChanges(false), 600);
    return () => clearTimeout(t);
  }, [spot?.id, selected, draft]);

  const markerStyle = draft
    ? {
        backgroundColor: 'rgba(232, 160, 80, 0.45)',
        borderColor: '#e8a050',
        borderWidth: 2,
      }
    : getCleanupSpotMarkerStyle(spot!, selected);

  if (!draft && !spot) return null;

  const emoji = draft ? cleanupSpotMarkerEmoji(draftKind) : cleanupSpotMarkerEmoji(spot!.kind);

  return (
    <Marker
      coordinate={coordinate}
      zIndex={zIndex}
      title={title}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={tracksViewChanges}
      onPress={onPress}
    >
      <View style={{ alignItems: 'center', maxWidth: 140 }}>
        <View style={[markerBubbleBase, markerStyle]}>
          <Text
            style={{
              fontSize: 26,
              lineHeight: Platform.OS === 'android' ? 28 : 26,
              textAlign: 'center',
              ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
            }}
          >
            {emoji}
          </Text>
        </View>
        {epicLabel ? (
          <Text
            style={{
              marginTop: 2,
              fontSize: 9,
              fontWeight: '700',
              color: '#e8c97a',
              textAlign: 'center',
            }}
            numberOfLines={2}
          >
            {epicLabel}
          </Text>
        ) : null}
      </View>
    </Marker>
  );
}
