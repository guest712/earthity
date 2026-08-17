import React, { type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AppToastLayer from '../ui/AppToastLayer';
import { DevToolsLayer } from '../../lib/dev/DevToolsHostContext';

type Props = {
  visible: boolean;
  accessibilityLabel: string;
  onClose: () => void;
  children: ReactNode;
};

export default function MapShellPanelModal({
  visible,
  accessibilityLabel,
  onClose,
  children,
}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          style={styles.backdrop}
          onPress={onClose}
        />
        <View
          style={[
            styles.sheet,
            {
              paddingBottom: Math.max(insets.bottom, 10),
              marginTop: Math.max(insets.top + 54, 78),
            },
          ]}
        >
          <View style={styles.handle} />
          <TouchableOpacity
            style={styles.closeButton}
            onPress={onClose}
            activeOpacity={0.82}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
          >
            <Text style={styles.closeText}>×</Text>
          </TouchableOpacity>
          {children}
        </View>
        <AppToastLayer inModal />
        <DevToolsLayer />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(2, 8, 4, 0.6)',
  },
  sheet: {
    flex: 1,
    overflow: 'hidden',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: 'rgba(96, 180, 116, 0.52)',
    backgroundColor: '#0c120c',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: -6 },
    elevation: 18,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    marginTop: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(160, 210, 170, 0.35)',
  },
  closeButton: {
    position: 'absolute',
    top: 12,
    right: 16,
    zIndex: 2,
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(96, 180, 116, 0.48)',
    backgroundColor: '#132219',
  },
  closeText: {
    marginTop: -2,
    color: '#dce8dd',
    fontSize: 28,
    lineHeight: 30,
  },
});
