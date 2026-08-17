import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { StyleSheet, View } from 'react-native';

import HomeScreenDevTools, {
  type HomeScreenDevToolsProps,
} from '../../components/home/HomeScreenDevTools';

const DevToolsHostStateContext = createContext<HomeScreenDevToolsProps | null>(null);
const DevToolsHostSetterContext = createContext<
  ((host: HomeScreenDevToolsProps | null) => void) | null
>(null);

export function DevToolsHostProvider({ children }: { children: ReactNode }) {
  const [host, setHostState] = useState<HomeScreenDevToolsProps | null>(null);
  const setHost = useCallback((next: HomeScreenDevToolsProps | null) => {
    setHostState(next);
  }, []);
  const setter = useMemo(() => setHost, [setHost]);
  return (
    <DevToolsHostSetterContext.Provider value={setter}>
      <DevToolsHostStateContext.Provider value={host}>{children}</DevToolsHostStateContext.Provider>
    </DevToolsHostSetterContext.Provider>
  );
}

export function useDevToolsHostSetter(): (host: HomeScreenDevToolsProps | null) => void {
  const setHost = useContext(DevToolsHostSetterContext);
  if (!setHost) {
    throw new Error('useDevToolsHostSetter must be used within DevToolsHostProvider');
  }
  return setHost;
}

/** Floating DEV chrome. Safe to mount in every full-screen Modal. */
export function DevToolsLayer() {
  const host = useContext(DevToolsHostStateContext);
  if (!__DEV__ || !host) return null;
  return (
    <View pointerEvents="box-none" collapsable={false} style={styles.host}>
      <HomeScreenDevTools {...host} />
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 99999,
    elevation: 99999,
  },
});
