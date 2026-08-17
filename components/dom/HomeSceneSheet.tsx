import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = {
  visible: boolean;
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
  /** Share of the viewport the sheet may cover. Keeps the room visible above. */
  maxHeightRatio?: number;
  /** When set, the sheet always occupies this share of the screen from the bottom. */
  heightRatio?: number;
};

/**
 * A sheet drawn inside the home overlay instead of a nested native Modal, so
 * opening a station never unmounts or re-creates the room canvas behind it.
 */
export default function HomeSceneSheet({
  visible,
  title,
  closeLabel,
  onClose,
  children,
  maxHeightRatio = 0.62,
  heightRatio,
}: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  if (!visible) return null;

  const sheetHeight = heightRatio != null ? Math.round(height * heightRatio) : undefined;

  return (
    <View style={[StyleSheet.absoluteFill, styles.layer]} pointerEvents="box-none">
      <Animated.View entering={FadeIn.duration(140)} exiting={FadeOut.duration(120)} style={styles.backdropWrap}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          onPress={onClose}
        />
      </Animated.View>
      <Animated.View
        entering={SlideInDown.duration(200)}
        exiting={SlideOutDown.duration(160)}
        style={[
          styles.sheet,
          {
            height: sheetHeight,
            maxHeight: Math.round(height * maxHeightRatio),
            paddingBottom: Math.max(insets.bottom, 12) + 6,
          },
        ]}
      >
        <View style={styles.grabber} />
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Pressable onPress={onClose} hitSlop={14} accessibilityRole="button">
            <Text style={styles.close}>{closeLabel}</Text>
          </Pressable>
        </View>
        <View style={styles.body}>{children}</View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    zIndex: 24,
    elevation: 24,
  },
  backdropWrap: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(4, 10, 5, 0.55)',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 8,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: 'rgba(96, 180, 116, 0.42)',
    backgroundColor: '#0b110b',
  },
  grabber: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 999,
    marginBottom: 8,
    backgroundColor: 'rgba(160, 210, 170, 0.32)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 10,
  },
  title: { flex: 1, color: '#e8f5ea', fontSize: 16, fontWeight: '700' },
  close: { color: '#9be0a8', fontSize: 13, fontWeight: '700' },
  body: { flex: 1, flexShrink: 1, minHeight: 0 },
});
