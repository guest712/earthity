import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import DevScenarioLab from '../dev/DevScenarioLab';
import { IS_EXPO_GO } from '../../lib/dev/map3dRuntime';
import type { WeatherPreviewMode } from '../../lib/world/regionalWeather';
import type { SolarPreviewMode } from '../../lib/world/solarCycle';
import { homeScreenStyles as styles } from './homeScreen.styles';

export type HomeScreenDevToolsProps = {
  isLocationFallback: boolean;
  showDevPanel: boolean;
  onToggleDevPanel: () => void;
  devIgnoreInteractionDistance: boolean;
  onToggleIgnoreDistance: () => void;
  autoCompass2DEnabled: boolean;
  onToggleAutoCompass2D: () => void;
  autoCompass3DEnabled: boolean;
  onToggleAutoCompass3D: () => void;
  onOpenThreeTest: () => void;
  mapEngine: 'google' | 'maplibre';
  onToggleMapEngine: () => void;
  solarPreviewMode?: SolarPreviewMode;
  onCycleSolarPreview?: () => void;
  weatherPreviewMode?: WeatherPreviewMode;
  onCycleWeatherPreview?: () => void;
  onDevAddAllConsumables10: () => void;
  onDevAddDobri1000: () => void;
  onDevAddXp1000: () => void;
  onDevSpawnFox?: () => void;
  onDevSpawnWhiteFox?: () => void;
  onDevSpawnBumblebee?: () => void;
  onDevSpawnAnimon?: () => void;
  onDevSpawnOiledCrow?: () => void;
  onDevSpawnFirstAnomaly?: () => void;
  onResetSave: () => Promise<void>;
  onResetHome: () => Promise<void>;
  onDevResetTutorial?: () => void;
  /** Player AR (3D-model on map). Drives both the WorldMap marker visibility and `MapARScene` player object. */
  playerArEnabled?: boolean;
  onTogglePlayerAr?: () => void;
};

export default function HomeScreenDevTools(props: HomeScreenDevToolsProps) {
  const insets = useSafeAreaInsets();
  const [consumablesExpanded, setConsumablesExpanded] = useState(false);
  const [spawnsExpanded, setSpawnsExpanded] = useState(false);
  const [scenarioLabVisible, setScenarioLabVisible] = useState(false);

  if (!__DEV__) {
    return null;
  }

  const {
    isLocationFallback,
    showDevPanel,
    onToggleDevPanel,
    devIgnoreInteractionDistance,
    onToggleIgnoreDistance,
    autoCompass2DEnabled,
    onToggleAutoCompass2D,
    autoCompass3DEnabled,
    onToggleAutoCompass3D,
    onOpenThreeTest,
    mapEngine,
    onToggleMapEngine,
    solarPreviewMode,
    onCycleSolarPreview,
    weatherPreviewMode,
    onCycleWeatherPreview,
    onDevAddAllConsumables10,
    onDevAddDobri1000,
    onDevAddXp1000,
    onDevSpawnFox,
    onDevSpawnWhiteFox,
    onDevSpawnBumblebee,
    onDevSpawnAnimon,
    onDevSpawnOiledCrow,
    onDevSpawnFirstAnomaly,
    onResetSave,
    onResetHome,
    onDevResetTutorial,
    playerArEnabled,
    onTogglePlayerAr,
  } = props;

  const hasSpawnActions =
    onDevSpawnFox != null ||
    onDevSpawnWhiteFox != null ||
    onDevSpawnBumblebee != null ||
    onDevSpawnAnimon != null ||
    onDevSpawnOiledCrow != null ||
    onDevSpawnFirstAnomaly != null;
  const devDockBottom = Math.max(78, insets.bottom + 74);

  return (
    <>
      {IS_EXPO_GO && (
        <View style={styles.devGeoHint}>
          <Text style={styles.devGeoHintText}>
            DEV: 3D на карте недоступен в Expo Go — `npx expo run:android` (dev build)
          </Text>
        </View>
      )}
      {isLocationFallback && (
        <View style={styles.devGeoHint}>
          <Text style={styles.devGeoHintText}>DEV GEO: fallback location active</Text>
        </View>
      )}
      <View style={[styles.devDock, { bottom: devDockBottom }]}>
        <TouchableOpacity style={styles.devBtn} onPress={onToggleDevPanel}>
          <Text style={styles.devBtnText}>DEV</Text>
        </TouchableOpacity>
      </View>
      {showDevPanel && (
        <View style={[styles.devPanel, { bottom: devDockBottom + 44 }]}>
          <TouchableOpacity
            style={[styles.devPanelBtn, styles.devPanelBtnActive]}
            onPress={() => setScenarioLabVisible(true)}
          >
            <Text style={styles.devPanelBtnText}>Scenario Lab</Text>
          </TouchableOpacity>
          {onTogglePlayerAr != null && playerArEnabled != null ? (
            <TouchableOpacity
              style={[styles.devPanelBtn, playerArEnabled && styles.devPanelBtnActive]}
              onPress={onTogglePlayerAr}
            >
              <Text style={styles.devPanelBtnText}>
                3D (наклон): {playerArEnabled ? 'ON' : 'OFF'}
              </Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            style={[styles.devPanelBtn, devIgnoreInteractionDistance && styles.devPanelBtnActive]}
            onPress={onToggleIgnoreDistance}
          >
            <Text style={styles.devPanelBtnText}>
              ignore all distance: {devIgnoreInteractionDistance ? 'ON' : 'OFF'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.devPanelBtn, autoCompass2DEnabled && styles.devPanelBtnActive]}
            onPress={onToggleAutoCompass2D}
          >
            <Text style={styles.devPanelBtnText}>
              auto-compass 2D: {autoCompass2DEnabled ? 'ON' : 'OFF'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.devPanelBtn, autoCompass3DEnabled && styles.devPanelBtnActive]}
            onPress={onToggleAutoCompass3D}
          >
            <Text style={styles.devPanelBtnText}>
              auto-compass 3D: {autoCompass3DEnabled ? 'ON' : 'OFF'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.devPanelBtn} onPress={onOpenThreeTest}>
            <Text style={styles.devPanelBtnText}>open 3D test</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.devPanelBtn, mapEngine === 'maplibre' && styles.devPanelBtnActive]}
            onPress={onToggleMapEngine}
          >
            <Text style={styles.devPanelBtnText}>
              map engine: {mapEngine === 'google' ? 'Google → MapLibre' : 'MapLibre → Google'}
            </Text>
          </TouchableOpacity>
          {solarPreviewMode && onCycleSolarPreview ? (
            <TouchableOpacity
              style={[
                styles.devPanelBtn,
                solarPreviewMode !== 'real' && styles.devPanelBtnActive,
              ]}
              onPress={onCycleSolarPreview}
            >
              <Text style={styles.devPanelBtnText}>
                visual time: {solarPreviewMode.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ) : null}
          {weatherPreviewMode && onCycleWeatherPreview ? (
            <TouchableOpacity
              style={[
                styles.devPanelBtn,
                weatherPreviewMode !== 'real' && styles.devPanelBtnActive,
              ]}
              onPress={onCycleWeatherPreview}
            >
              <Text style={styles.devPanelBtnText}>
                weather: {weatherPreviewMode.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ) : null}
          {hasSpawnActions ? (
            <View style={styles.devPanelGroup}>
              <TouchableOpacity
                style={styles.devPanelGroupHeader}
                onPress={() => setSpawnsExpanded((open) => !open)}
              >
                <Text style={styles.devPanelGroupHeaderText}>Spawns</Text>
                <Text style={styles.devPanelGroupChevron}>{spawnsExpanded ? '▾' : '▸'}</Text>
              </TouchableOpacity>
              {spawnsExpanded ? (
                <View style={styles.devPanelSubList}>
                  {onDevSpawnFox ? (
                    <TouchableOpacity style={styles.devPanelSubBtn} onPress={onDevSpawnFox}>
                      <Text style={styles.devPanelSubBtnText}>spawn fox nearby</Text>
                    </TouchableOpacity>
                  ) : null}
                  {onDevSpawnWhiteFox ? (
                    <TouchableOpacity style={styles.devPanelSubBtn} onPress={onDevSpawnWhiteFox}>
                      <Text style={styles.devPanelSubBtnText}>spawn white fox (story)</Text>
                    </TouchableOpacity>
                  ) : null}
                  {onDevSpawnBumblebee ? (
                    <TouchableOpacity style={styles.devPanelSubBtn} onPress={onDevSpawnBumblebee}>
                      <Text style={styles.devPanelSubBtnText}>spawn bumblebee (story)</Text>
                    </TouchableOpacity>
                  ) : null}
                  {onDevSpawnAnimon ? (
                    <TouchableOpacity style={styles.devPanelSubBtn} onPress={onDevSpawnAnimon}>
                      <Text style={styles.devPanelSubBtnText}>spawn animon (story)</Text>
                    </TouchableOpacity>
                  ) : null}
                  {onDevSpawnOiledCrow ? (
                    <TouchableOpacity style={styles.devPanelSubBtn} onPress={onDevSpawnOiledCrow}>
                      <Text style={styles.devPanelSubBtnText}>spawn oiled crow (story)</Text>
                    </TouchableOpacity>
                  ) : null}
                  {onDevSpawnFirstAnomaly ? (
                    <TouchableOpacity style={styles.devPanelSubBtn} onPress={onDevSpawnFirstAnomaly}>
                      <Text style={styles.devPanelSubBtnText}>spawn trash elemental</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ) : null}
            </View>
          ) : null}

          <View style={styles.devPanelGroup}>
            <TouchableOpacity
              style={styles.devPanelGroupHeader}
              onPress={() => setConsumablesExpanded((open) => !open)}
            >
              <Text style={styles.devPanelGroupHeaderText}>consumables</Text>
              <Text style={styles.devPanelGroupChevron}>{consumablesExpanded ? '▾' : '▸'}</Text>
            </TouchableOpacity>
            {consumablesExpanded ? (
              <View style={styles.devPanelSubList}>
                <TouchableOpacity style={styles.devPanelSubBtn} onPress={onDevAddAllConsumables10}>
                  <Text style={styles.devPanelSubBtnText}>+10 all consumables</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.devPanelSubBtn} onPress={onDevAddDobri1000}>
                  <Text style={styles.devPanelSubBtnText}>+1000 dobri</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.devPanelSubBtn} onPress={onDevAddXp1000}>
                  <Text style={styles.devPanelSubBtnText}>+1000 xp</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>

          <TouchableOpacity
            style={styles.devPanelBtnDanger}
            onPress={() => {
              void onResetHome();
            }}
          >
            <Text style={styles.devPanelBtnText}>reset home</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.devPanelBtnDanger}
            onPress={() => {
              void onResetSave();
            }}
          >
            <Text style={styles.devPanelBtnText}>reset save</Text>
          </TouchableOpacity>
          {onDevResetTutorial ? (
            <TouchableOpacity style={styles.devPanelBtn} onPress={onDevResetTutorial}>
              <Text style={styles.devPanelBtnText}>reset tutorial</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}
      <DevScenarioLab
        visible={scenarioLabVisible}
        onClose={() => setScenarioLabVisible(false)}
      />
    </>
  );
}
