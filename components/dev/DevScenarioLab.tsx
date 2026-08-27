import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  DevSettings,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '../../lib/auth/AuthContext';
import {
  DEV_SCENARIO_DEFINITIONS,
  getDevScenarioDefinition,
  observeDevScenarioSave,
  type DevScenarioCheck,
  type DevScenarioGroup,
  type DevScenarioId,
} from '../../lib/dev/devScenarioDefinitions';
import {
  clearDevScenarioSession,
  loadDevScenarioRuntimeState,
  prepareDevScenario,
  restoreDevScenarioBackup,
  type DevScenarioRuntimeState,
} from '../../lib/dev/devScenarioStorage';

type Props = {
  visible: boolean;
  onClose: () => void;
};

const GROUPS: readonly DevScenarioGroup[] = [
  'Tutorial',
  'Energy & Home',
  'Achievements',
  'Story',
];

function CheckList({ checks }: { checks: readonly DevScenarioCheck[] }) {
  return (
    <View style={styles.checkList}>
      {checks.map((item) => (
        <View key={item.id} style={styles.checkRow}>
          <Text style={[styles.checkIcon, item.pass ? styles.pass : styles.fail]}>
            {item.pass ? '✓' : '×'}
          </Text>
          <View style={styles.checkCopy}>
            <Text style={styles.checkLabel}>{item.label}</Text>
            <Text style={styles.checkActual}>{item.actual}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function reloadApp(): void {
  setTimeout(() => DevSettings.reload(), 80);
}

export default function DevScenarioLab({ visible, onClose }: Props) {
  const { accessToken } = useAuth();
  const [runtime, setRuntime] = useState<DevScenarioRuntimeState | null>(null);
  const [outcome, setOutcome] = useState<DevScenarioCheck[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRuntime(await loadDevScenarioRuntimeState());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!visible) return;
    setOutcome(null);
    void refresh();
  }, [refresh, visible]);

  const activeDefinition = useMemo(
    () =>
      runtime?.session
        ? getDevScenarioDefinition(runtime.session.scenarioId)
        : null,
    [runtime?.session]
  );

  const runAction = useCallback(
    async (action: () => Promise<unknown>, shouldReload = false) => {
      setLoading(true);
      setError(null);
      setOutcome(null);
      try {
        await action();
        if (shouldReload) {
          reloadApp();
          return;
        }
        setRuntime(await loadDevScenarioRuntimeState());
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : String(cause));
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const prepare = useCallback(
    (scenarioId: DevScenarioId, repeat = false) => {
      void runAction(
        () => prepareDevScenario(scenarioId, { accessToken, repeat }),
        true
      );
    },
    [accessToken, runAction]
  );

  const checkOutcome = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const latest = await loadDevScenarioRuntimeState();
      setRuntime(latest);
      if (!latest.session) {
        setOutcome(null);
        return;
      }
      const definition = getDevScenarioDefinition(latest.session.scenarioId);
      setOutcome(definition.outcome(latest.save, latest.session.baseline));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  const observation = runtime ? observeDevScenarioSave(runtime.save) : null;
  const isLocked = accessToken != null;
  const sessionActive = runtime?.session != null;

  return (
    <Modal
      animationType="slide"
      onRequestClose={onClose}
      presentationStyle="fullScreen"
      visible={visible}
    >
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>EARTHITY DEV</Text>
            <Text style={styles.title}>Scenario Lab</Text>
            <Text style={styles.subtitle}>Scene checkpoints + event assertions</Text>
          </View>
          <TouchableOpacity accessibilityRole="button" style={styles.close} onPress={onClose}>
            <Text style={styles.closeText}>×</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingBar}>
            <ActivityIndicator color="#83f6a4" size="small" />
            <Text style={styles.loadingText}>Updating local test state…</Text>
          </View>
        ) : null}

        <ScrollView contentContainerStyle={styles.content}>
          {isLocked ? (
            <View style={styles.lockedCard}>
              <Text style={styles.lockedTitle}>Cloud account connected</Text>
              <Text style={styles.body}>
                Scenario Lab will not mutate a live Supabase save. Sign out and enter DEV offline
                play first.
              </Text>
            </View>
          ) : null}

          {error ? (
            <View style={styles.errorCard}>
              <Text style={styles.errorTitle}>Scenario Lab error</Text>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {runtime?.session && activeDefinition ? (
            <View style={styles.activeCard}>
              <View style={styles.activeHeading}>
                <View style={styles.activeDot} />
                <Text style={styles.activeTitle}>ACTIVE · {activeDefinition.title}</Text>
              </View>
              <Text style={styles.actionLabel}>DO THIS IN THE NORMAL GAME</Text>
              <Text style={styles.actionText}>{activeDefinition.action}</Text>

              <Text style={styles.sectionLabel}>Checkpoint readiness</Text>
              <CheckList checks={activeDefinition.readiness(runtime.save)} />

              {outcome ? (
                <>
                  <Text style={styles.sectionLabel}>Observed result</Text>
                  <CheckList checks={outcome} />
                </>
              ) : null}

              <View style={styles.actionGrid}>
                <TouchableOpacity style={styles.primaryButton} onPress={() => void checkOutcome()}>
                  <Text style={styles.primaryButtonText}>Check result</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={() => prepare(activeDefinition.id, true)}
                >
                  <Text style={styles.secondaryButtonText}>Repeat setup</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.restoreButton}
                  onPress={() =>
                    void runAction(() => restoreDevScenarioBackup({ accessToken }), true)
                  }
                >
                  <Text style={styles.restoreButtonText}>Restore original save</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.ghostButton}
                  onPress={() =>
                    void runAction(() =>
                      clearDevScenarioSession({ accessToken, keepBackup: true })
                    )
                  }
                >
                  <Text style={styles.ghostButtonText}>End tracking only</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.sectionLabel}>Event log</Text>
              <View style={styles.logBox}>
                {[...runtime.session.logs].reverse().map((entry, index) => (
                  <View key={`${entry.at}-${index}`} style={styles.logRow}>
                    <Text style={styles.logTime}>
                      {new Date(entry.at).toLocaleTimeString()}
                    </Text>
                    <Text style={styles.logText}>{entry.message}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {!sessionActive && runtime?.hasBackup ? (
            <View style={styles.backupCard}>
              <Text style={styles.backupTitle}>Original save is still backed up</Text>
              <Text style={styles.body}>
                Tracking ended, but the pre-test save remains recoverable.
              </Text>
              <TouchableOpacity
                style={styles.restoreButton}
                onPress={() =>
                  void runAction(() => restoreDevScenarioBackup({ accessToken }), true)
                }
              >
                <Text style={styles.restoreButtonText}>Restore original save</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <View style={styles.explainer}>
            <Text style={styles.explainerTitle}>How it works</Text>
            <Text style={styles.body}>
              Prepare loads the exact state before an event. Perform one normal game action, then
              return here and check its outcome. Repeat setup restores the same checkpoint without
              replaying the full loop.
            </Text>
          </View>

          {GROUPS.map((group) => (
            <View key={group} style={styles.group}>
              <Text style={styles.groupTitle}>{group}</Text>
              {DEV_SCENARIO_DEFINITIONS.filter((item) => item.group === group).map(
                (definition) => {
                  const isActive = runtime?.session?.scenarioId === definition.id;
                  return (
                    <View key={definition.id} style={[styles.card, isActive && styles.cardActive]}>
                      <Text style={styles.cardTitle}>{definition.title}</Text>
                      <Text style={styles.body}>{definition.description}</Text>
                      <Text style={styles.cardAction}>Next: {definition.action}</Text>
                      <TouchableOpacity
                        disabled={isLocked || loading || sessionActive}
                        style={[
                          styles.prepareButton,
                          (isLocked || loading || sessionActive) && styles.buttonDisabled,
                        ]}
                        onPress={() => prepare(definition.id)}
                      >
                        <Text style={styles.prepareButtonText}>
                          {isActive ? 'Active checkpoint' : sessionActive ? 'Restore or end active test' : 'Prepare scene'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  );
                }
              )}
            </View>
          ))}

          {observation ? (
            <View style={styles.stateCard}>
              <Text style={styles.groupTitle}>Current test digest</Text>
              <Text style={styles.mono}>
                {JSON.stringify(observation, null, 2)}
              </Text>
            </View>
          ) : null}

          <TouchableOpacity style={styles.refreshButton} onPress={() => void refresh()}>
            <Text style={styles.refreshButtonText}>Refresh state and log</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#07110c' },
  header: {
    alignItems: 'center',
    borderBottomColor: '#1d3d2a',
    borderBottomWidth: 1,
    flexDirection: 'row',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  headerCopy: { flex: 1 },
  eyebrow: { color: '#66d889', fontSize: 10, fontWeight: '900', letterSpacing: 2 },
  title: { color: '#f1fff5', fontSize: 28, fontWeight: '900' },
  subtitle: { color: '#8aab96', fontSize: 12, marginTop: 2 },
  close: {
    alignItems: 'center',
    backgroundColor: '#14251b',
    borderColor: '#315d40',
    borderRadius: 22,
    borderWidth: 1,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  closeText: { color: '#eaffef', fontSize: 30, lineHeight: 32 },
  loadingBar: {
    alignItems: 'center',
    backgroundColor: '#102319',
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 9,
  },
  loadingText: { color: '#a8c9b3', fontSize: 12 },
  content: { gap: 14, padding: 16, paddingBottom: 48 },
  lockedCard: { backgroundColor: '#392411', borderRadius: 18, padding: 16 },
  lockedTitle: { color: '#ffd28a', fontSize: 16, fontWeight: '800', marginBottom: 6 },
  errorCard: { backgroundColor: '#3d161b', borderRadius: 18, padding: 16 },
  errorTitle: { color: '#ff9ca9', fontSize: 16, fontWeight: '800', marginBottom: 6 },
  errorText: { color: '#ffd6dc', fontSize: 13, lineHeight: 19 },
  activeCard: {
    backgroundColor: '#0e2518',
    borderColor: '#55e780',
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  activeHeading: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  activeDot: { backgroundColor: '#72f696', borderRadius: 5, height: 10, width: 10 },
  activeTitle: { color: '#a5ffbd', flex: 1, fontSize: 15, fontWeight: '900' },
  actionLabel: { color: '#6fa881', fontSize: 10, fontWeight: '900', letterSpacing: 1.4, marginTop: 16 },
  actionText: { color: '#f3fff6', fontSize: 18, fontWeight: '700', lineHeight: 25, marginTop: 4 },
  sectionLabel: { color: '#8cc89d', fontSize: 11, fontWeight: '800', letterSpacing: 1, marginTop: 18, textTransform: 'uppercase' },
  checkList: { gap: 8, marginTop: 9 },
  checkRow: { alignItems: 'flex-start', flexDirection: 'row', gap: 9 },
  checkIcon: { fontSize: 18, fontWeight: '900', width: 20 },
  pass: { color: '#73ef93' },
  fail: { color: '#ff7d8a' },
  checkCopy: { flex: 1 },
  checkLabel: { color: '#e6f5ea', fontSize: 13, fontWeight: '700' },
  checkActual: { color: '#789a83', fontSize: 11, marginTop: 1 },
  actionGrid: { gap: 9, marginTop: 18 },
  primaryButton: { alignItems: 'center', backgroundColor: '#67e88a', borderRadius: 14, padding: 13 },
  primaryButtonText: { color: '#06230e', fontSize: 14, fontWeight: '900' },
  secondaryButton: { alignItems: 'center', backgroundColor: '#173d26', borderRadius: 14, padding: 13 },
  secondaryButtonText: { color: '#baffca', fontSize: 14, fontWeight: '800' },
  restoreButton: { alignItems: 'center', backgroundColor: '#53351a', borderRadius: 14, marginTop: 9, padding: 13 },
  restoreButtonText: { color: '#ffdc9a', fontSize: 14, fontWeight: '800' },
  ghostButton: { alignItems: 'center', borderColor: '#315641', borderRadius: 14, borderWidth: 1, padding: 12 },
  ghostButtonText: { color: '#9bc5a7', fontSize: 13, fontWeight: '700' },
  logBox: { backgroundColor: '#07140c', borderRadius: 12, gap: 8, marginTop: 8, padding: 10 },
  logRow: { alignItems: 'flex-start', flexDirection: 'row', gap: 8 },
  logTime: { color: '#547661', fontSize: 10, width: 68 },
  logText: { color: '#bad3c0', flex: 1, fontSize: 11, lineHeight: 16 },
  backupCard: { backgroundColor: '#2a2112', borderColor: '#735b2e', borderRadius: 18, borderWidth: 1, padding: 16 },
  backupTitle: { color: '#ffe0a0', fontSize: 16, fontWeight: '800', marginBottom: 5 },
  explainer: { backgroundColor: '#101c15', borderRadius: 18, padding: 16 },
  explainerTitle: { color: '#e9fff0', fontSize: 16, fontWeight: '800', marginBottom: 5 },
  body: { color: '#9db3a4', fontSize: 13, lineHeight: 19 },
  group: { gap: 10 },
  groupTitle: { color: '#dffff0', fontSize: 18, fontWeight: '900', marginTop: 4 },
  card: { backgroundColor: '#101a14', borderColor: '#263c2e', borderRadius: 18, borderWidth: 1, padding: 15 },
  cardActive: { borderColor: '#5aea7f' },
  cardTitle: { color: '#ecfff1', fontSize: 16, fontWeight: '800' },
  cardAction: { color: '#8ed5a1', fontSize: 12, lineHeight: 17, marginTop: 9 },
  prepareButton: { alignItems: 'center', backgroundColor: '#245f38', borderRadius: 13, marginTop: 13, padding: 12 },
  prepareButtonText: { color: '#dffff0', fontSize: 13, fontWeight: '900', textAlign: 'center' },
  buttonDisabled: { opacity: 0.38 },
  stateCard: { backgroundColor: '#0b150f', borderRadius: 18, padding: 15 },
  mono: { color: '#83aa8e', fontFamily: 'monospace', fontSize: 10, lineHeight: 15, marginTop: 8 },
  refreshButton: { alignItems: 'center', borderColor: '#365942', borderRadius: 14, borderWidth: 1, padding: 13 },
  refreshButtonText: { color: '#a9ccb3', fontSize: 13, fontWeight: '700' },
});
