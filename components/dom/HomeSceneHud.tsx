import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = {
  title: string;
  /** Left button: closes the home overlay, or returns from the garden. */
  backLabel: string;
  onBack: () => void;
  energyCurrent: number;
  energyMax: number;
  resourcesLabel: string;
  onOpenResources: () => void;
  /** Compost / perfume / workbench jobs currently running or ready. */
  activeJobs: number;
  jobsLabel: string;
  resting: boolean;
  restingLabel: string;
};

/**
 * A compact strip over the 3D scene. It only ever occupies the top safe-area
 * band so the middle of the room stays free for building.
 */
export default function HomeSceneHud({
  title,
  backLabel,
  onBack,
  energyCurrent,
  energyMax,
  resourcesLabel,
  onOpenResources,
  activeJobs,
  jobsLabel,
  resting,
  restingLabel,
}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[styles.root, { paddingTop: Math.max(insets.top, 10) + 4 }]}
      pointerEvents="box-none"
    >
      <View style={styles.row} pointerEvents="box-none">
        <Pressable
          style={styles.iconButton}
          onPress={onBack}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={backLabel}
        >
          <Text style={styles.iconText}>‹</Text>
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.spacer} />
        <View style={styles.chip}>
          <Text style={styles.chipText}>
            ϟ {energyCurrent}/{energyMax}
          </Text>
        </View>
        <Pressable
          style={styles.chipButton}
          onPress={onOpenResources}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={resourcesLabel}
        >
          <Text style={styles.chipText}>🎒</Text>
        </Pressable>
      </View>

      {activeJobs > 0 || resting ? (
        <View style={styles.statusRow} pointerEvents="none">
          {activeJobs > 0 ? (
            <View style={styles.statusChip}>
              <Text style={styles.statusText}>
                ⏳ {jobsLabel} ×{activeJobs}
              </Text>
            </View>
          ) : null}
          {resting ? (
            <View style={styles.statusChip}>
              <Text style={styles.statusText}>🛏️ {restingLabel}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    paddingHorizontal: 12,
    zIndex: 6,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  spacer: { flex: 1 },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(96, 180, 116, 0.42)',
    backgroundColor: 'rgba(10, 17, 11, 0.82)',
  },
  iconText: { color: '#dce8dd', fontSize: 24, lineHeight: 26, marginTop: -3 },
  title: {
    color: '#e8f5ea',
    fontSize: 15,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 6,
  },
  chip: {
    paddingHorizontal: 10,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(232, 201, 122, 0.4)',
    backgroundColor: 'rgba(10, 17, 11, 0.82)',
  },
  chipButton: {
    width: 36,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(96, 180, 116, 0.42)',
    backgroundColor: 'rgba(10, 17, 11, 0.82)',
  },
  chipText: { color: '#e8f5ea', fontSize: 12, fontWeight: '700' },
  statusRow: { flexDirection: 'row', gap: 6, marginTop: 6, paddingLeft: 44 },
  statusChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(10, 17, 11, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(96, 180, 116, 0.3)',
  },
  statusText: { color: 'rgba(232,245,234,0.82)', fontSize: 10, fontWeight: '700' },
});
