import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

type Props = {
  level: string;
  streak: number;
  dobri: number;
  deeds: number;
  xp: number;
  nextXp: number;
  xpProgress: number;
  dobrikiLabel: string;
  deedsLabel: string;
  energyLabel: string;
  energySoonLabel: string;
  energy: number;
  maxEnergy: number;
  flag: string;
  changeLanguageLabel: string;
  onPressLanguage: () => void;
  rewardAnimStyle: any;
  showDobri?: boolean;
  showXp?: boolean;
  showDeeds?: boolean;
  showEnergy?: boolean;
};

export default function HomeHeader({
  level,
  streak,
  dobri,
  deeds,
  xp,
  nextXp,
  xpProgress,
  dobrikiLabel,
  deedsLabel,
  energyLabel,
  energySoonLabel,
  energy,
  maxEnergy,
  flag,
  changeLanguageLabel,
  onPressLanguage,
  rewardAnimStyle,
  showDobri = true,
  showXp = true,
  showDeeds = true,
  showEnergy = true,
}: Props) {
  return (
    <View style={styles.shell} pointerEvents="box-none">
      <View style={styles.header}>
        <View style={styles.identity}>
          <Text style={styles.brand}>
            Earth<Text style={styles.brandGreen}>ity</Text>
          </Text>
          {showXp ? <Text style={styles.level}>{level}</Text> : null}
        </View>

        <View style={styles.stats}>
          {showDobri ? <View style={styles.statPill}>
            <Animated.View style={rewardAnimStyle}>
              <Text style={styles.statNum}>◈ {dobri}</Text>
              <Text style={styles.statLabel} numberOfLines={1}>{dobrikiLabel}</Text>
            </Animated.View>
          </View> : null}

          {showDeeds ? <View style={styles.statPill}>
            <Text style={styles.statNumGreen}>✓ {deeds}</Text>
            <Text style={styles.statLabel} numberOfLines={1}>{deedsLabel}</Text>
          </View> : null}

          {showEnergy ? <View
            style={[styles.statPill, styles.energyPill]}
            accessibilityLabel={`${energyLabel}: ${energy}/${maxEnergy}`}
            accessibilityHint={energy < maxEnergy ? energySoonLabel : undefined}
          >
            <View style={styles.energyValueRow}>
              <View style={styles.energyIcon}>
                <Text style={styles.energyBolt}>ϟ</Text>
              </View>
              <Text style={styles.energyValue}>{energy}/{maxEnergy}</Text>
            </View>
            <Text style={styles.statLabel} numberOfLines={1}>{energyLabel}</Text>
          </View> : null}

          <TouchableOpacity
            onPress={onPressLanguage}
            style={styles.languageButton}
            accessibilityRole="button"
            accessibilityLabel={changeLanguageLabel}
          >
            <Text style={styles.languageFlag}>{flag}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {showXp ? <View style={styles.progressRow}>
        {streak > 0 ? <Text style={styles.streak}>🔥 {streak}</Text> : null}
        <View style={styles.xpBarBg}>
          <View style={[styles.xpBarFill, { width: `${xpProgress}%` }]} />
          <Text style={styles.xpLabel}>
            {xp} / {nextXp} XP
          </Text>
        </View>
      </View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 8,
    zIndex: 30,
    borderRadius: 18,
    paddingHorizontal: 10,
    paddingTop: 7,
    paddingBottom: 7,
    backgroundColor: 'rgba(12,18,12,0.86)',
    borderWidth: 1,
    borderColor: 'rgba(80,116,86,0.7)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  identity: {
    minWidth: 68,
  },
  brand: {
    fontSize: 17,
    fontWeight: '500',
    color: '#e8f5ea',
    letterSpacing: 0.4,
  },
  brandGreen: {
    color: '#5aad6a',
  },
  level: {
    fontSize: 9,
    color: 'rgba(232,245,234,0.55)',
    marginTop: 1,
    letterSpacing: 0.5,
  },
  streak: {
    fontSize: 10,
    color: '#e8c97a',
    minWidth: 30,
    textAlign: 'center',
  },
  stats: {
    flexDirection: 'row',
    flex: 1,
    justifyContent: 'flex-end',
    gap: 5,
    alignItems: 'center',
  },
  statPill: {
    minWidth: 43,
    minHeight: 36,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.055)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statNum: {
    fontSize: 12,
    fontWeight: '700',
    color: '#e8c97a',
    textAlign: 'center',
  },
  statNumGreen: {
    fontSize: 12,
    fontWeight: '700',
    color: '#5aad6a',
  },
  statLabel: {
    fontSize: 7,
    color: 'rgba(255,255,255,0.46)',
    letterSpacing: 0.25,
    textAlign: 'center',
  },
  energyPill: {
    borderColor: 'rgba(111,191,137,0.3)',
  },
  energyValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  energyIcon: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(90,173,106,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(120,220,150,0.55)',
  },
  energyBolt: {
    color: '#b8f0a8',
    fontSize: 12,
    lineHeight: 13,
    fontWeight: '900',
  },
  energyValue: {
    color: '#b8f0a8',
    fontSize: 12,
    fontWeight: '700',
  },
  languageButton: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.055)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  languageFlag: {
    fontSize: 18,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },
  xpBarBg: {
    flex: 1,
    height: 12,
    backgroundColor: 'rgba(4,10,5,0.7)',
    borderRadius: 6,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  xpBarFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: '#3d8b52',
    borderRadius: 9,
  },
  xpLabel: {
    fontSize: 8,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
});
