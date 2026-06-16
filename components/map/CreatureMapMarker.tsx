import React, { useEffect, useState } from 'react';
import { Image, View, type ImageSourcePropType } from 'react-native';
import { Marker } from 'react-native-maps';

import { CREATURE_MAP_MARKER_SIZE_DP } from '../../features/creatures/creatureMapSpawn.constants';

const MARKER_IMAGE_SIZE = CREATURE_MAP_MARKER_SIZE_DP;

/** Bitmap `image` on Marker uses full asset pixels — too large. Fixed-size child view + short tracksViewChanges. */
export default function CreatureMapMarker(props: {
  coordinate: { latitude: number; longitude: number };
  image: ImageSourcePropType;
  onPress: () => void;
  /** Native `Marker.image` tap target when creature GLB is in `MapARScene`. */
  hitboxOnly?: boolean;
}) {
  const { coordinate, image, onPress, hitboxOnly = false } = props;
  const [tracksViewChanges, setTracksViewChanges] = useState(true);

  useEffect(() => {
    setTracksViewChanges(true);
    const t = setTimeout(() => setTracksViewChanges(false), hitboxOnly ? 400 : 600);
    return () => clearTimeout(t);
  }, [hitboxOnly, image]);

  if (hitboxOnly) {
    return (
      <Marker
        coordinate={coordinate}
        anchor={{ x: 0.5, y: 0.5 }}
        tracksViewChanges={false}
        onPress={onPress}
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
    >
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Image
          source={image}
          style={{ width: MARKER_IMAGE_SIZE, height: MARKER_IMAGE_SIZE }}
          resizeMode="contain"
        />
      </View>
    </Marker>
  );
}
