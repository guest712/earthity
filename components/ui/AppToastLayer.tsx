import { useSyncExternalStore } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  dismissAppToast,
  getAppDialogState,
  subscribeAppDialogs,
  type AppToastRequest,
} from '../../lib/ui/appAlert';
import { useToastAutoDismiss } from './useToastAutoDismiss';

const TONE_STYLE = {
  neutral: { border: 'rgba(96, 180, 116, 0.5)', text: '#e2f0e4' },
  success: { border: 'rgba(126, 217, 139, 0.72)', text: '#d8f5dd' },
  warning: { border: 'rgba(224, 170, 122, 0.66)', text: '#f4e3cf' },
} as const;

type Props = {
  /**
   * Toasts live in the plain view tree, so a native `Modal` on top would cover them.
   * Screens rendered inside a modal mount their own layer with `inModal`.
   */
  inModal?: boolean;
};

export default function AppToastLayer({ inModal = false }: Props) {
  const insets = useSafeAreaInsets();
  const toasts = useSyncExternalStore(
    subscribeAppDialogs,
    () => getAppDialogState().toasts,
    () => getAppDialogState().toasts
  );

  useToastAutoDismiss(toasts);

  // Stays mounted even when empty so the last toast can play its exit animation.
  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.layer,
        { bottom: inModal ? 18 : Math.max(insets.bottom + 16, 28) },
      ]}
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} />
      ))}
    </View>
  );
}

function ToastCard({ toast }: { toast: AppToastRequest }) {
  const tone = TONE_STYLE[toast.tone];

  return (
    <Animated.View
      entering={FadeInDown.duration(190)}
      exiting={FadeOutDown.duration(170)}
      style={[styles.toast, { borderColor: tone.border }]}
    >
      <TouchableOpacity
        style={styles.toastPressable}
        activeOpacity={0.85}
        onPress={() => dismissAppToast(toast.id)}
        accessibilityRole="button"
        accessibilityLabel={toast.text}
      >
        {toast.emoji ? <Text style={styles.emoji}>{toast.emoji}</Text> : null}
        <Text style={[styles.text, { color: tone.text }]}>{toast.text}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 9_000,
    elevation: 24,
    gap: 8,
  },
  toast: {
    alignSelf: 'center',
    maxWidth: 460,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: 'rgba(12, 20, 13, 0.96)',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 24,
  },
  toastPressable: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  emoji: {
    fontSize: 18,
  },
  text: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
  },
});
