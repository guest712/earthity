import React, { useEffect } from 'react';
import { Image, View, type ImageSourcePropType } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Marker } from 'react-native-maps';

import { MAP_LAYER_Z_INDEX } from '../../lib/map/mapMarker.constants';

const MARKER_SIZE = 44;

type Props = {
  coordinate: { latitude: number; longitude: number };
  image: ImageSourcePropType;
  onPress: () => void;
  zIndex?: number;
};

export default function WhiteFoxStoryMarker({
  coordinate,
  image,
  onPress,
  zIndex = MAP_LAYER_Z_INDEX.story,
}: Props) {
  const pulse = useSharedValue(0.35);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.35, { duration: 1200, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [pulse]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
    transform: [{ scale: 0.85 + pulse.value * 0.35 }],
  }));

  const outerRingStyle = useAnimatedStyle(() => ({
    opacity: pulse.value * 0.55,
    transform: [{ scale: 1 + pulse.value * 0.5 }],
  }));

  return (
    <Marker
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges
      onPress={onPress}
      zIndex={zIndex}
    >
      <View style={{ width: MARKER_SIZE * 2.2, height: MARKER_SIZE * 2.2, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View
          style={[
            {
              position: 'absolute',
              width: MARKER_SIZE * 1.9,
              height: MARKER_SIZE * 1.9,
              borderRadius: MARKER_SIZE,
              borderWidth: 2,
              borderColor: 'rgba(210, 235, 255, 0.95)',
              backgroundColor: 'rgba(180, 220, 255, 0.12)',
            },
            outerRingStyle,
          ]}
        />
        <Animated.View
          style={[
            {
              position: 'absolute',
              width: MARKER_SIZE * 1.35,
              height: MARKER_SIZE * 1.35,
              borderRadius: MARKER_SIZE,
              borderWidth: 2,
              borderColor: 'rgba(255, 255, 255, 0.95)',
              backgroundColor: 'rgba(230, 245, 255, 0.35)',
            },
            ringStyle,
          ]}
        />
        <Image source={image} style={{ width: MARKER_SIZE, height: MARKER_SIZE }} resizeMode="contain" />
      </View>
    </Marker>
  );
}
