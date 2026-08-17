import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { EarthityMapLibreProps } from './earthityMapLibreProps';

export default function EarthityMapLibreWorldMap(_props: EarthityMapLibreProps) {
  return (
    <View style={styles.fallback}>
      <Text style={styles.text}>MapLibre доступен в native development build.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#10271f' },
  text: { color: '#eefde6', textAlign: 'center' },
});
