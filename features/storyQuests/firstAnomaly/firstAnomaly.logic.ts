import type {
  FirstAnomalySpawn,
  FirstAnomalyStorySave,
} from '../../../lib/shared/storyQuest.types';
import {
  FIRST_ANOMALY_DIGITAL_PRESSURE,
  FIRST_ANOMALY_MAX_SPAWN_RADIUS_M,
  FIRST_ANOMALY_MIN_SPAWN_RADIUS_M,
  FIRST_ANOMALY_OMEN_PRESSURE,
  FIRST_ANOMALY_REAL_CLEANUP_PRESSURE,
  FIRST_ANOMALY_SPAWN_PRESSURE,
} from './firstAnomaly.constants';

export function defaultFirstAnomalyStorySave(): FirstAnomalyStorySave {
  return {
    stage: 'dormant',
    pressure: 0,
    digitalTraces: 0,
    verifiedCleanups: 0,
    spawn: null,
    cleansedCount: 0,
  };
}

function clampPressure(value: number): number {
  return Math.min(FIRST_ANOMALY_SPAWN_PRESSURE, Math.max(0, Math.floor(value)));
}

function addPressure(
  save: FirstAnomalyStorySave,
  amount: number,
  source: 'digital' | 'real'
): FirstAnomalyStorySave {
  if (save.stage === 'cleansed' || save.stage === 'manifested') return save;
  const pressure = clampPressure(save.pressure + amount);
  return {
    ...save,
    pressure,
    digitalTraces: save.digitalTraces + (source === 'digital' ? 1 : 0),
    verifiedCleanups: save.verifiedCleanups + (source === 'real' ? 1 : 0),
    stage:
      pressure >= FIRST_ANOMALY_OMEN_PRESSURE && save.stage === 'dormant'
        ? 'omen'
        : save.stage,
  };
}

export function recordFirstAnomalyDigitalTrace(
  save: FirstAnomalyStorySave
): FirstAnomalyStorySave {
  return addPressure(save, FIRST_ANOMALY_DIGITAL_PRESSURE, 'digital');
}

export function recordFirstAnomalyVerifiedCleanup(
  save: FirstAnomalyStorySave
): FirstAnomalyStorySave {
  return addPressure(save, FIRST_ANOMALY_REAL_CLEANUP_PRESSURE, 'real');
}

export function acknowledgeFirstAnomalyOmen(
  save: FirstAnomalyStorySave,
  now = Date.now()
): FirstAnomalyStorySave {
  if (save.stage !== 'omen' || save.omenSeenAt) return save;
  return { ...save, omenSeenAt: now };
}

function metersToLatitude(meters: number): number {
  return meters / 111320;
}

function metersToLongitude(meters: number, latitude: number): number {
  const latitudeScale = Math.max(0.2, Math.cos((latitude * Math.PI) / 180));
  return meters / (111320 * latitudeScale);
}

export function createFirstAnomalySpawn(params: {
  latitude: number;
  longitude: number;
  now?: number;
  angle?: number;
  radius?: number;
}): FirstAnomalySpawn {
  const now = params.now ?? Date.now();
  const angle = params.angle ?? Math.random() * Math.PI * 2;
  const radius =
    params.radius ??
    FIRST_ANOMALY_MIN_SPAWN_RADIUS_M +
      Math.random() *
        (FIRST_ANOMALY_MAX_SPAWN_RADIUS_M - FIRST_ANOMALY_MIN_SPAWN_RADIUS_M);
  const dx = Math.cos(angle) * radius;
  const dy = Math.sin(angle) * radius;
  return {
    latitude: params.latitude + metersToLatitude(dy),
    longitude: params.longitude + metersToLongitude(dx, params.latitude),
    spawnedAt: now,
  };
}

export function manifestFirstAnomaly(params: {
  save: FirstAnomalyStorySave;
  latitude: number;
  longitude: number;
  tutorialCompleted: boolean;
  workbenchPlaced: boolean;
  now?: number;
}): FirstAnomalyStorySave {
  const { save } = params;
  if (!params.tutorialCompleted || !params.workbenchPlaced) return save;
  if (!save.omenSeenAt) return save;
  if (save.stage === 'manifested' || save.stage === 'cleansed') return save;
  if (save.pressure < FIRST_ANOMALY_SPAWN_PRESSURE) return save;
  return {
    ...save,
    stage: 'manifested',
    spawn: createFirstAnomalySpawn({
      latitude: params.latitude,
      longitude: params.longitude,
      now: params.now,
    }),
  };
}

export function completeFirstAnomalyCleanse(
  save: FirstAnomalyStorySave,
  now = Date.now()
): FirstAnomalyStorySave {
  if (save.stage !== 'manifested') return save;
  return {
    ...save,
    stage: 'cleansed',
    spawn: null,
    cleansedCount: save.cleansedCount + 1,
    firstCleansedAt: save.firstCleansedAt ?? now,
  };
}
