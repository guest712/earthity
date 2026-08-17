import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { Marker } from 'react-native-maps';

import { E_PARTS_ITEM } from '../../features/items/questItems.constants';
import { MAP_LAYER_Z_INDEX } from '../../lib/map/mapMarker.constants';

const SIZE = 42;

type Props = {
  coordinate: { latitude: number; longitude: number };
  onPress: () => void;
  zIndex?: number;
};

export default function StoryPartMapMarker({
  coordinate,
  onPress,
  zIndex = MAP_LAYER_Z_INDEX.story,
}: Props) {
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
      zIndex={zIndex}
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
