import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Marker } from 'react-native-maps';

export default function TrashElementalMapMarker(props: {
  coordinate: { latitude: number; longitude: number };
  onPress: () => void;
  zIndex?: number;
}) {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Marker coordinate={props.coordinate} onPress={props.onPress} zIndex={props.zIndex}>
      <View style={styles.wrap}>
        <Animated.View
          style={[
            styles.pulse,
            {
              opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0.08] }),
              transform: [
                { scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.35] }) },
              ],
            },
          ]}
        />
        <View style={styles.body}>
          <View style={[styles.scrap, styles.scrapPaper]} />
          <View style={[styles.scrap, styles.scrapPlastic]} />
          <View style={styles.eyes}>
            <View style={styles.eye} />
            <View style={styles.eye} />
          </View>
          <View style={[styles.scrap, styles.scrapGlass]} />
        </View>
        <View style={styles.shadow} />
      </View>
    </Marker>
  );
}

const styles = StyleSheet.create({
  wrap: { width: 68, height: 76, alignItems: 'center', justifyContent: 'center' },
  pulse: {
    position: 'absolute',
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#b6ff67',
    borderWidth: 2,
    borderColor: '#d8ff99',
  },
  body: {
    width: 45,
    height: 48,
    borderRadius: 18,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 13,
    backgroundColor: '#263125',
    borderWidth: 2,
    borderColor: '#98d96f',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-4deg' }],
  },
  eyes: { flexDirection: 'row', gap: 8, marginTop: 4 },
  eye: { width: 7, height: 9, borderRadius: 4, backgroundColor: '#dfffaa' },
  scrap: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(255,255,255,0.55)' },
  scrapPaper: {
    width: 13,
    height: 10,
    top: -4,
    left: 5,
    backgroundColor: '#d5c891',
    transform: [{ rotate: '-20deg' }],
  },
  scrapPlastic: {
    width: 9,
    height: 16,
    top: 1,
    right: 3,
    borderRadius: 4,
    backgroundColor: '#75c6d8',
    transform: [{ rotate: '22deg' }],
  },
  scrapGlass: {
    width: 10,
    height: 12,
    bottom: 3,
    left: -3,
    backgroundColor: '#7db999',
    transform: [{ rotate: '38deg' }],
  },
  shadow: {
    width: 40,
    height: 7,
    marginTop: 3,
    borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.38)',
  },
});
