import { Redirect } from 'expo-router';
import { SafeAreaView, StyleSheet } from 'react-native';

import { ProfileStatsPanel } from '../../../components/profile/ProfileStatsPanel';

/**
 * Hidden compatibility route for `/stats` and `earthity://stats`.
 * Canonical stats UI is `ProfileStatsPanel` on the Profile tab.
 * The panel is also rendered here so a deep link never lands on a blank screen
 * while the redirect into Profile is resolving.
 */
export default function StatsScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <Redirect href={{ pathname: '/profile', params: { profileTab: 'stats' } }} />
      <ProfileStatsPanel />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0c120c' },
});
