import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { Circle, Marker } from 'react-native-maps';

import { MAP_LAYER_Z_INDEX } from '../../lib/map/mapMarker.constants';

type Props = {
  coordinate: { latitude: number; longitude: number };
  onPress: () => void;
};

const MARKER_SIZE = 52;

export default function TutorialFeedMapMarker({ coordinate, onPress }: Props) {
  const [tracksViewChanges, setTracksViewChanges] = useState(true);

  useEffect(() => {
    setTracksViewChanges(true);
    const timer = setTimeout(() => setTracksViewChanges(false), 800);
    return () => clearTimeout(timer);
  }, [coordinate.latitude, coordinate.longitude]);

  return (
    <>
      <Circle
        center={coordinate}
        radius={24}
        strokeWidth={2}
        strokeColor="rgba(159, 212, 168, 0.95)"
        fillColor="rgba(159, 212, 168, 0.28)"
        zIndex={MAP_LAYER_Z_INDEX.tutorial - 1}
      />
      <Marker
        coordinate={coordinate}
        zIndex={MAP_LAYER_Z_INDEX.tutorial}
        anchor={{ x: 0.5, y: 0.5 }}
        tracksViewChanges={tracksViewChanges}
        onPress={onPress}
      >
        <View
          style={{
            width: MARKER_SIZE,
            height: MARKER_SIZE,
            borderRadius: MARKER_SIZE / 2,
            backgroundColor: 'rgba(21, 32, 24, 0.92)',
            borderWidth: 3,
            borderColor: '#9fd4a8',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Image
            source={require('../../assets/images/items/feed.png')}
            style={{ width: 34, height: 34 }}
            resizeMode="contain"
          />
        </View>
      </Marker>
    </>
  );
}
