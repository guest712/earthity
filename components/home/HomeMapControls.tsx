import React, { useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';

import { homeScreenStyles as styles } from './homeScreen.styles';

type Props = {
  mapTileStyle: 'standard' | 'satellite';
  mapMode: '2D' | '3D_Tilt';
  isAutoCompassCurrentModeEnabled: boolean;
  autoCompass2DEnabled: boolean;
  autoCompass3DEnabled: boolean;
  hasLocation: boolean;
  onSelectStandardMap: () => void;
  onSelectSatelliteMap: () => void;
  onToggle2D3D: () => void;
  onToggleAutoCompass: () => void;
  onRecenter: () => void;
};

export default function HomeMapControls({
  mapTileStyle,
  mapMode,
  isAutoCompassCurrentModeEnabled,
  autoCompass2DEnabled,
  autoCompass3DEnabled,
  hasLocation,
  onSelectStandardMap,
  onSelectSatelliteMap,
  onToggle2D3D,
  onToggleAutoCompass,
  onRecenter,
}: Props) {
  const [expanded, setExpanded] = useState(false);

  const toggleExpanded = () => setExpanded((v) => !v);

  const compassLabel =
    mapMode === '3D_Tilt'
      ? `🧭${autoCompass3DEnabled ? '✓' : '✕'}`
      : `N${autoCompass2DEnabled ? '✓' : '✕'}`;

  return (
    <View style={styles.mapControlsRow}>
      <TouchableOpacity
        style={[styles.mapBtn, styles.mapControlsTrigger, expanded && styles.mapBtnActive]}
        onPress={toggleExpanded}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={expanded ? 'Close map controls' : 'Open map controls'}
      >
        <Text style={styles.mapBtnText}>{expanded ? '✕' : '⚙️'}</Text>
      </TouchableOpacity>

      {expanded ? (
        <View style={styles.mapControlsBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.mapControlsBarContent}
            keyboardShouldPersistTaps="handled"
          >
            <TouchableOpacity
              style={[styles.mapBtnCompact, mapTileStyle === 'standard' && styles.mapBtnActive]}
              onPress={onSelectStandardMap}
            >
              <Text style={styles.mapBtnText}>🗺️</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.mapBtnCompact, mapTileStyle === 'satellite' && styles.mapBtnActive]}
              onPress={onSelectSatelliteMap}
            >
              <Text style={styles.mapBtnText}>🛰️</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.mapBtnCompact, mapMode === '3D_Tilt' && styles.mapBtnActive3D]}
              onPress={onToggle2D3D}
            >
              <Text style={styles.mapBtnText}>{mapMode === '3D_Tilt' ? '🧭' : '2D'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.mapBtnCompact,
                isAutoCompassCurrentModeEnabled && styles.mapBtnActive3D,
              ]}
              onPress={onToggleAutoCompass}
            >
              <Text style={styles.mapBtnText}>{compassLabel}</Text>
            </TouchableOpacity>
            {hasLocation ? (
              <TouchableOpacity style={styles.mapBtnCompact} onPress={onRecenter}>
                <Text style={styles.mapBtnText}>📍</Text>
              </TouchableOpacity>
            ) : null}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}
