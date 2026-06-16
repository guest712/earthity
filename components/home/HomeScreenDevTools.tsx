import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { IS_EXPO_GO } from '../../lib/dev/map3dRuntime';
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
  onDevAddWater3: () => void;
  onDevAddFeed10: () => void;
  onDevAddAllTrash10: () => void;
  onDevAddDobri1000: () => void;
  onDevAddXp1000: () => void;
  onDevSpawnFox?: () => void;
  onDevSpawnWhiteFox?: () => void;
  onDevSpawnBumblebee?: () => void;
  onDevSpawnAnimon?: () => void;
  onResetSave: () => Promise<void>;
  onDevResetTutorial?: () => void;
  /** Player AR (3D-model on map). Drives both the WorldMap marker visibility and `MapARScene` player object. */
  playerArEnabled?: boolean;
  onTogglePlayerAr?: () => void;
};

export default function HomeScreenDevTools(props: HomeScreenDevToolsProps) {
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
    onDevAddWater3,
    onDevAddFeed10,
    onDevAddAllTrash10,
    onDevAddDobri1000,
    onDevAddXp1000,
  onDevSpawnFox,
  onDevSpawnWhiteFox,
  onDevSpawnBumblebee,
  onDevSpawnAnimon,
  onResetSave,
  onDevResetTutorial,
  playerArEnabled,
    onTogglePlayerAr,
  } = props;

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
      <View style={styles.devDock}>
        <TouchableOpacity style={styles.devBtn} onPress={onToggleDevPanel}>
          <Text style={styles.devBtnText}>DEV</Text>
        </TouchableOpacity>
      </View>
      {showDevPanel && (
        <View style={styles.devPanel}>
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
          {onDevSpawnFox ? (
            <TouchableOpacity style={styles.devPanelBtn} onPress={onDevSpawnFox}>
              <Text style={styles.devPanelBtnText}>spawn fox nearby</Text>
            </TouchableOpacity>
          ) : null}
          {onDevSpawnWhiteFox ? (
            <TouchableOpacity style={styles.devPanelBtn} onPress={onDevSpawnWhiteFox}>
              <Text style={styles.devPanelBtnText}>spawn white fox (story)</Text>
            </TouchableOpacity>
          ) : null}
          {onDevSpawnBumblebee ? (
            <TouchableOpacity style={styles.devPanelBtn} onPress={onDevSpawnBumblebee}>
              <Text style={styles.devPanelBtnText}>spawn bumblebee (story)</Text>
            </TouchableOpacity>
          ) : null}
          {onDevSpawnAnimon ? (
            <TouchableOpacity style={styles.devPanelBtn} onPress={onDevSpawnAnimon}>
              <Text style={styles.devPanelBtnText}>spawn animon (story)</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity style={styles.devPanelBtn} onPress={onDevAddWater3}>
            <Text style={styles.devPanelBtnText}>+3 water</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.devPanelBtn} onPress={onDevAddFeed10}>
            <Text style={styles.devPanelBtnText}>+10 feed</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.devPanelBtn} onPress={onDevAddAllTrash10}>
            <Text style={styles.devPanelBtnText}>+10 all trash</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.devPanelBtn} onPress={onDevAddDobri1000}>
            <Text style={styles.devPanelBtnText}>+1000 dobri</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.devPanelBtn} onPress={onDevAddXp1000}>
            <Text style={styles.devPanelBtnText}>+1000 xp</Text>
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
    </>
  );
}
