import AsyncStorage from '@react-native-async-storage/async-storage';

import type { EarthitySave } from '../shared/types';
import { loadSave, updateSave } from '../storage/storage';
import {
  describeDevScenarioObservationChanges,
  getDevScenarioDefinition,
  observeDevScenarioSave,
  type DevScenarioId,
  type DevScenarioObservation,
} from './devScenarioDefinitions';

const DEV_SCENARIO_BACKUP_KEY = 'earthity_dev_scenario_backup_v1';
const DEV_SCENARIO_SESSION_KEY = 'earthity_dev_scenario_session_v1';
const MAX_LOG_ENTRIES = 80;

export type DevScenarioLogEntry = {
  at: number;
  message: string;
};

export type DevScenarioSession = {
  scenarioId: DevScenarioId;
  preparedAt: number;
  baseline: DevScenarioObservation;
  lastObservation: DevScenarioObservation;
  logs: DevScenarioLogEntry[];
};

export type DevScenarioRuntimeState = {
  save: EarthitySave;
  session: DevScenarioSession | null;
  hasBackup: boolean;
};

let sessionWriteQueue: Promise<void> = Promise.resolve();

function enqueueSessionWrite<T>(task: () => Promise<T>): Promise<T> {
  const result = sessionWriteQueue.then(task, task);
  sessionWriteQueue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

function assertSandbox(accessToken: string | null): void {
  if (!__DEV__) throw new Error('Scenario Lab is available only in development builds.');
  if (accessToken) {
    throw new Error('Scenario Lab is locked while a Supabase account is connected. Sign out and enter DEV offline play.');
  }
}

function parseSession(raw: string | null): DevScenarioSession | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<DevScenarioSession>;
    if (
      typeof parsed.scenarioId !== 'string' ||
      typeof parsed.preparedAt !== 'number' ||
      !parsed.baseline ||
      !parsed.lastObservation ||
      !Array.isArray(parsed.logs)
    ) {
      return null;
    }
    getDevScenarioDefinition(parsed.scenarioId as DevScenarioId);
    return parsed as DevScenarioSession;
  } catch {
    return null;
  }
}

async function readSession(): Promise<DevScenarioSession | null> {
  return parseSession(await AsyncStorage.getItem(DEV_SCENARIO_SESSION_KEY));
}

async function writeSession(session: DevScenarioSession): Promise<void> {
  await AsyncStorage.setItem(DEV_SCENARIO_SESSION_KEY, JSON.stringify(session));
}

function logEntry(message: string, at = Date.now()): DevScenarioLogEntry {
  return { at, message };
}

export async function loadDevScenarioRuntimeState(): Promise<DevScenarioRuntimeState> {
  const [save, session, backup] = await Promise.all([
    loadSave(),
    readSession(),
    AsyncStorage.getItem(DEV_SCENARIO_BACKUP_KEY),
  ]);
  return { save, session, hasBackup: backup != null };
}

export async function prepareDevScenario(
  scenarioId: DevScenarioId,
  options: { accessToken: string | null; repeat?: boolean }
): Promise<DevScenarioRuntimeState> {
  assertSandbox(options.accessToken);
  return enqueueSessionWrite(async () => {
    const definition = getDevScenarioDefinition(scenarioId);
    const current = await loadSave();

    if (!options.repeat) {
      const existingBackup = await AsyncStorage.getItem(DEV_SCENARIO_BACKUP_KEY);
      if (existingBackup == null) {
        await AsyncStorage.setItem(DEV_SCENARIO_BACKUP_KEY, JSON.stringify(current));
      }
    }

    const now = Date.now();
    const next = await updateSave((latest) => definition.prepare(latest, now));
    const observation = observeDevScenarioSave(next);
    const session: DevScenarioSession = {
      scenarioId,
      preparedAt: now,
      baseline: observation,
      lastObservation: observation,
      logs: [
        logEntry(
          options.repeat
            ? `Scenario re-prepared: ${definition.title}`
            : `Scenario prepared: ${definition.title}`,
          now
        ),
        logEntry(`Next action: ${definition.action}`, now),
      ],
    };
    await writeSession(session);
    return { save: next, session, hasBackup: true };
  });
}

export async function restoreDevScenarioBackup(options: {
  accessToken: string | null;
}): Promise<EarthitySave> {
  assertSandbox(options.accessToken);
  return enqueueSessionWrite(async () => {
    const raw = await AsyncStorage.getItem(DEV_SCENARIO_BACKUP_KEY);
    if (!raw) throw new Error('No Scenario Lab backup is available.');
    let backup: EarthitySave;
    try {
      backup = JSON.parse(raw) as EarthitySave;
    } catch {
      throw new Error('Scenario Lab backup is unreadable.');
    }
    await updateSave(() => backup);
    await AsyncStorage.multiRemove([DEV_SCENARIO_SESSION_KEY, DEV_SCENARIO_BACKUP_KEY]);
    return loadSave();
  });
}

export async function clearDevScenarioSession(options: {
  accessToken: string | null;
  keepBackup?: boolean;
}): Promise<void> {
  assertSandbox(options.accessToken);
  return enqueueSessionWrite(async () => {
    if (options.keepBackup) {
      await AsyncStorage.removeItem(DEV_SCENARIO_SESSION_KEY);
      return;
    }
    await AsyncStorage.multiRemove([DEV_SCENARIO_SESSION_KEY, DEV_SCENARIO_BACKUP_KEY]);
  });
}

/**
 * Global DEV tracker. It observes only a privacy-safe state digest and never
 * records coordinates, names, photos, auth data, or the full save.
 */
export function recordDevScenarioSaveSnapshot(save: EarthitySave): Promise<void> {
  if (!__DEV__) return Promise.resolve();
  return enqueueSessionWrite(async () => {
    const session = await readSession();
    if (!session) return;
    const nextObservation = observeDevScenarioSave(save);
    const changes = describeDevScenarioObservationChanges(
      session.lastObservation,
      nextObservation
    );
    if (changes.length === 0) return;
    const now = Date.now();
    const logs = [
      ...session.logs,
      ...changes.map((message) => logEntry(message, now)),
    ].slice(-MAX_LOG_ENTRIES);
    await writeSession({
      ...session,
      lastObservation: nextObservation,
      logs,
    });
  }).catch((error) => {
    console.warn('DEV Scenario Lab tracker error', error);
  });
}
