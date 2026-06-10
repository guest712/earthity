import Constants, { ExecutionEnvironment } from 'expo-constants';

/** True when running inside the Expo Go store client (not a custom dev build). */
export const IS_EXPO_GO =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/** Map GLB overlay on `react-native-maps` — only in custom dev / native builds. */
export const MAP_3D_OVERLAY_ENABLED = __DEV__ && !IS_EXPO_GO;
