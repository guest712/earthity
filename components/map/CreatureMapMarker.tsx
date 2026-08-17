import React, { useEffect, useState } from 'react';
import { Image, View, type ImageSourcePropType } from 'react-native';
import { Marker } from 'react-native-maps';

import {
  CREATURE_MAP_MARKER_SIZE_DP,
  MAP_LAYER_Z_INDEX,
  MAP_MARKER_DIMMED_OPACITY,
} from '../../lib/map/mapMarker.constants';

const MARKER_IMAGE_SIZE = CREATURE_MAP_MARKER_SIZE_DP;

/** Bitmap `image` on Marker uses full asset pixels — too large. Fixed-size child view + short tracksViewChanges. */
export default function CreatureMapMarker(props: {
  coordinate: { latitude: number; longitude: number };
  image: ImageSourcePropType;
  onPress: () => void;
  /** Native `Marker.image` tap target when creature GLB is in `MapARScene`. */
  hitboxOnly?: boolean;
  dimmed?: boolean;
  zIndex?: number;
}) {
  const {
    coordinate,
    image,
    onPress,
    hitboxOnly = false,
    dimmed = false,
    zIndex = MAP_LAYER_Z_INDEX.creature,
  } = props;
  const [tracksViewChanges, setTracksViewChanges] = useState(true);

  useEffect(() => {
    setTracksViewChanges(true);
    const t = setTimeout(() => setTracksViewChanges(false), hitboxOnly ? 400 : 600);
    return () => clearTimeout(t);
  }, [hitboxOnly, image, dimmed]);

  const markerOpacity = dimmed ? MAP_MARKER_DIMMED_OPACITY : 1;

  if (hitboxOnly) {
    return (
      <Marker
        coordinate={coordinate}
        anchor={{ x: 0.5, y: 0.5 }}
        tracksViewChanges={false}
        onPress={onPress}
        zIndex={zIndex}
      >
        <View
          style={{
            width: MARKER_IMAGE_SIZE,
            height: MARKER_IMAGE_SIZE,
            opacity: 0,
          }}
        />
      </Marker>
    );
  }

  return (
    <Marker
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={tracksViewChanges}
      onPress={onPress}
      zIndex={zIndex}
    >
      <View style={{ alignItems: 'center', justifyContent: 'center', opacity: markerOpacity }}>
        <Image
          source={image}
          style={{ width: MARKER_IMAGE_SIZE, height: MARKER_IMAGE_SIZE }}
          resizeMode="contain"
        />
      </View>
    </Marker>
  );
}
