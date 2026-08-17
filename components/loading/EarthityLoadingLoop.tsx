import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
} from 'react-native';

type Props = {
  label?: string;
  fullScreen?: boolean;
};

export default function EarthityLoadingLoop({ label, fullScreen = false }: Props) {
  const orbit = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const orbitAnimation = Animated.loop(
      Animated.timing(orbit, {
        toValue: 1,
        duration: 2600,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1200,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );

    orbitAnimation.start();
    pulseAnimation.start();
    return () => {
      orbitAnimation.stop();
      pulseAnimation.stop();
    };
  }, [orbit, pulse]);

  const orbitRotation = orbit.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const pulseScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.72, 1.45],
  });
  const pulseOpacity = pulse.interpolate({
    inputRange: [0, 0.55, 1],
    outputRange: [0, 0.38, 0],
  });

  return (
    <View
      accessibilityLabel={label ?? 'Earthity loading'}
      accessibilityRole="progressbar"
      style={[styles.container, fullScreen && styles.fullScreen]}
    >
      <View style={styles.animation}>
        <Animated.View
          style={[
            styles.pulse,
            { opacity: pulseOpacity, transform: [{ scale: pulseScale }] },
          ]}
        />
        <Animated.View
          style={[styles.orbit, { transform: [{ rotate: orbitRotation }] }]}
        >
          <View style={styles.orbitSeed} />
        </Animated.View>
        <View style={styles.planet}>
          <View style={styles.leafLeft} />
          <View style={styles.leafRight} />
          <View style={styles.stem} />
          <View style={styles.planetGlow} />
        </View>
      </View>
      {fullScreen ? <Text style={styles.brand}>EARTHITY</Text> : null}
      {label ? <Text style={[styles.label, fullScreen && styles.fullLabel]}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  fullScreen: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
    backgroundColor: '#071c1c',
  },
  animation: {
    width: 74,
    height: 74,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulse: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: '#7fe6a1',
  },
  orbit: {
    position: 'absolute',
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 1,
    borderColor: 'rgba(126, 232, 186, 0.3)',
  },
  orbitSeed: {
    position: 'absolute',
    top: 5,
    left: 5,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#d8f58a',
    shadowColor: '#cfff8a',
    shadowOpacity: 0.8,
    shadowRadius: 5,
    elevation: 4,
  },
  planet: {
    width: 43,
    height: 43,
    borderRadius: 22,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0c514a',
    borderWidth: 1.5,
    borderColor: '#71d98c',
  },
  planetGlow: {
    position: 'absolute',
    right: 5,
    top: 5,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: 'rgba(190, 255, 198, 0.46)',
  },
  leafLeft: {
    position: 'absolute',
    left: 9,
    top: 14,
    width: 19,
    height: 11,
    borderTopLeftRadius: 11,
    borderBottomRightRadius: 11,
    backgroundColor: '#8ee66f',
    transform: [{ rotate: '27deg' }],
  },
  leafRight: {
    position: 'absolute',
    right: 8,
    top: 11,
    width: 18,
    height: 10,
    borderTopRightRadius: 10,
    borderBottomLeftRadius: 10,
    backgroundColor: '#c2ed70',
    transform: [{ rotate: '-31deg' }],
  },
  stem: {
    position: 'absolute',
    width: 3,
    height: 24,
    bottom: 4,
    borderRadius: 2,
    backgroundColor: '#d9f080',
    transform: [{ rotate: '8deg' }],
  },
  brand: {
    marginTop: 10,
    color: '#dcf6df',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 5,
  },
  label: {
    maxWidth: 250,
    color: 'rgba(220, 246, 223, 0.62)',
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
  fullLabel: {
    marginTop: 1,
    letterSpacing: 0.3,
  },
});
