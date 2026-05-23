import * as FileSystem from 'expo-file-system/legacy';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { getSupabase } from './client';

const BUCKET = 'cleanup-photos';
const MAX_EDGE_PX = 1024;
const JPEG_QUALITY = 0.65;

export type CaptureCleanupPhotoResult =
  | { ok: true; uri: string }
  | { ok: false; reason: 'denied' | 'cancelled' };

export async function captureCleanupPhoto(): Promise<CaptureCleanupPhotoResult> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    return { ok: false, reason: 'denied' };
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 1,
  });

  if (result.canceled || !result.assets[0]?.uri) {
    return { ok: false, reason: 'cancelled' };
  }

  return { ok: true, uri: result.assets[0].uri };
}

export async function compressCleanupPhoto(localUri: string): Promise<string> {
  const out = await ImageManipulator.manipulateAsync(
    localUri,
    [{ resize: { width: MAX_EDGE_PX } }],
    { compress: JPEG_QUALITY, format: ImageManipulator.SaveFormat.JPEG }
  );
  return out.uri;
}

function reportStoragePath(userId: string, fileId: string): string {
  return `reports/${userId}/${fileId}.jpg`;
}

function proofStoragePath(userId: string, spotId: string): string {
  const attempt = Date.now();
  return `proofs/${userId}/${spotId}-${attempt}.jpg`;
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function readLocalImageBytes(localUri: string): Promise<ArrayBuffer | { error: string }> {
  try {
    const base64 = await FileSystem.readAsStringAsync(localUri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return base64ToArrayBuffer(base64);
  } catch (e) {
    const message = e instanceof Error ? e.message : 'read_failed';
    if (__DEV__) console.warn('[cleanupPhoto] read file failed', message);
    return { error: message };
  }
}

async function uploadJpeg(localUri: string, storagePath: string): Promise<{ path: string } | { error: string }> {
  const body = await readLocalImageBytes(localUri);
  if ('error' in body) {
    return { error: body.error };
  }

  const { error } = await getSupabase()
    .storage.from(BUCKET)
    .upload(storagePath, body, {
      contentType: 'image/jpeg',
      upsert: false,
    });

  if (error) {
    if (__DEV__) console.warn('[cleanupPhoto] upload failed', error.message);
    return { error: error.message };
  }

  return { path: storagePath };
}

export async function uploadReportPhoto(
  userId: string,
  fileId: string,
  localUri: string
): Promise<{ path: string } | { error: string }> {
  const compressed = await compressCleanupPhoto(localUri);
  return uploadJpeg(compressed, reportStoragePath(userId, fileId));
}

export async function uploadProofPhoto(
  userId: string,
  spotId: string,
  localUri: string
): Promise<{ path: string } | { error: string }> {
  const compressed = await compressCleanupPhoto(localUri);
  return uploadJpeg(compressed, proofStoragePath(userId, spotId));
}

export async function getCleanupPhotoSignedUrl(
  storagePath: string,
  expiresInSec = 3600
): Promise<string | null> {
  const { data, error } = await getSupabase()
    .storage.from(BUCKET)
    .createSignedUrl(storagePath, expiresInSec);

  if (error || !data?.signedUrl) {
    if (__DEV__) console.warn('[cleanupPhoto] signed url failed', error?.message);
    return null;
  }

  return data.signedUrl;
}
