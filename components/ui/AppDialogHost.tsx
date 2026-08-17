import { useCallback, useSyncExternalStore } from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { useTranslation } from '../../lib/i18n/useTranslation';
import {
  dismissAppDialog,
  getAppDialogState,
  subscribeAppDialogs,
  type AppDialogButton,
} from '../../lib/ui/appAlert';
import AppToastLayer from './AppToastLayer';
import { DevToolsLayer } from '../../lib/dev/DevToolsHostContext';

const TONE_ACCENT = {
  neutral: 'rgba(96, 180, 116, 0.52)',
  success: 'rgba(126, 217, 139, 0.72)',
  warning: 'rgba(224, 170, 122, 0.66)',
} as const;

export default function AppDialogHost() {
  const { t } = useTranslation();
  const dialogs = useSyncExternalStore(
    subscribeAppDialogs,
    () => getAppDialogState().dialogs,
    () => getAppDialogState().dialogs
  );
  const dialog = dialogs[0];

  const handleDismiss = useCallback(() => {
    if (!dialog || !dialog.dismissable) return;
    dismissAppDialog(dialog.id);
    dialog.onDismiss?.();
  }, [dialog]);

  const handlePress = useCallback(
    (button: AppDialogButton) => {
      if (!dialog) return;
      dismissAppDialog(dialog.id);
      button.onPress?.();
    },
    [dialog]
  );

  const buttons: AppDialogButton[] =
    dialog && dialog.buttons.length > 0 ? dialog.buttons : [{ text: t.commonOk }];
  const stacked = buttons.length > 2 || buttons.some((button) => button.text.length > 14);

  return (
    <>
      <Modal
        visible={Boolean(dialog)}
        transparent
        animationType="none"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={handleDismiss}
      >
        {dialog ? (
          <Animated.View entering={FadeIn.duration(140)} style={styles.root}>
            <Pressable
              style={styles.backdrop}
              onPress={handleDismiss}
              accessibilityRole="button"
              accessibilityLabel={t.commonClose}
            />
            <Animated.View
              entering={FadeInDown.duration(200)}
              style={[styles.card, { borderColor: TONE_ACCENT[dialog.tone] }]}
            >
              {dialog.emoji ? <Text style={styles.emoji}>{dialog.emoji}</Text> : null}
              {dialog.title ? <Text style={styles.title}>{dialog.title}</Text> : null}
              {dialog.message ? <Text style={styles.message}>{dialog.message}</Text> : null}

              <View style={[styles.actions, stacked ? styles.actionsStacked : null]}>
                {buttons.map((button, index) => {
                  const isCancel = button.style === 'cancel';
                  const isDestructive = button.style === 'destructive';
                  return (
                    <TouchableOpacity
                      key={`${button.text}-${index}`}
                      style={[
                        styles.button,
                        stacked ? styles.buttonStacked : null,
                        isCancel ? styles.buttonCancel : styles.buttonPrimary,
                        isDestructive ? styles.buttonDestructive : null,
                      ]}
                      activeOpacity={0.85}
                      onPress={() => handlePress(button)}
                      accessibilityRole="button"
                      accessibilityLabel={button.text}
                    >
                      <Text
                        style={[
                          styles.buttonText,
                          isCancel ? styles.buttonTextCancel : styles.buttonTextPrimary,
                          isDestructive ? styles.buttonTextDestructive : null,
                        ]}
                        numberOfLines={2}
                      >
                        {button.text}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </Animated.View>
            <AppToastLayer inModal />
            <DevToolsLayer />
          </Animated.View>
        ) : null}
      </Modal>
      <AppToastLayer />
    </>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 26,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(2, 8, 4, 0.68)',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 24,
    borderWidth: 1,
    backgroundColor: '#0f1a10',
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 18,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 26,
  },
  emoji: {
    fontSize: 34,
    textAlign: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    color: '#e8f5ea',
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    color: 'rgba(232, 245, 234, 0.72)',
    textAlign: 'center',
    marginTop: 10,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
  },
  actionsStacked: {
    flexDirection: 'column-reverse',
  },
  button: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  buttonStacked: {
    flex: 0,
    width: '100%',
  },
  buttonPrimary: {
    borderColor: 'rgba(126, 217, 139, 0.5)',
    backgroundColor: '#1d3a25',
  },
  buttonCancel: {
    borderColor: 'rgba(232, 245, 234, 0.16)',
    backgroundColor: 'transparent',
  },
  buttonDestructive: {
    borderColor: 'rgba(226, 138, 138, 0.5)',
    backgroundColor: '#3a1d1d',
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  buttonTextPrimary: {
    color: '#d8f5dd',
  },
  buttonTextCancel: {
    color: 'rgba(232, 245, 234, 0.6)',
  },
  buttonTextDestructive: {
    color: '#f3c9c9',
  },
});
