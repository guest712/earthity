import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { Marker } from 'react-native-maps';

import { E_PARTS_ITEM } from '../../features/items/questItems.constants';

const SIZE = 42;

type Props = {
  coordinate: { latitude: number; longitude: number };
  onPress: () => void;
};

export default function StoryPartMapMarker({ coordinate, onPress }: Props) {
  const [tracksViewChanges, setTracksViewChanges] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setTracksViewChanges(false), 600);
    return () => clearTimeout(t);
  }, []);

  return (
    <Marker
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={tracksViewChanges}
      onPress={onPress}
      zIndex={900}
    >
      <View
        style={{
          width: SIZE + 8,
          height: SIZE + 8,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: (SIZE + 8) / 2,
          backgroundColor: 'rgba(180, 220, 255, 0.35)',
          borderWidth: 2,
          borderColor: 'rgba(255, 255, 255, 0.9)',
        }}
      >
        <Image
          source={E_PARTS_ITEM.image}
          style={{ width: SIZE, height: SIZE }}
          resizeMode="contain"
        />
      </View>
    </Marker>
  );
}
