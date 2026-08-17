import {
  ClipOp,
  ImageFormat,
  PaintStyle,
  Skia,
  TileMode,
} from '@shopify/react-native-skia';
import * as FileSystem from 'expo-file-system/legacy';
import { PixelRatio } from 'react-native';

import { USER_MAP_MARKER_SHELL_DP } from '../../lib/map/mapMarker.constants';

const RING_COLORS = ['#5ee8ff', '#c084fc', '#e879f9'];
const RING_POS = [0, 0.55, 1];

function sanitizeCacheKey(key: string): string {
  return key.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'avatar';
}

/**
 * Renders avatar + gradient ring to a CPU Skia offscreen surface and writes a PNG
 * to the app cache (`file://`) for use in a fixed-size map marker `Image`.
 */
export async function buildAvatarMarkerUri(
  avatarUri: string,
  diameterDp: number,
  ringDp: number,
  cacheKey: string
): Promise<string | null> {
  try {
    const pr = PixelRatio.get();
    const faceR = Math.round((diameterDp / 2) * pr);
    const ringPx = Math.max(1, Math.round(ringDp * pr));
    /** Match MapView `Marker` style dp 1:1 so Android does not clip the bitmap. */
    const totalPx = Math.round(USER_MAP_MARKER_SHELL_DP * pr);
    const cx = totalPx / 2;
    const cy = totalPx / 2;
    const outPath = `${FileSystem.cacheDirectory}map_avatar_v3_${sanitizeCacheKey(cacheKey)}.png`;
    const cached = await FileSystem.getInfoAsync(outPath);
    if (cached.exists && (cached.size ?? 0) > 0) {
      return outPath;
    }

    const data = await Skia.Data.fromURI(avatarUri);
    if (!data) return null;
    const srcImg = Skia.Image.MakeImageFromEncoded(data);
    if (!srcImg) return null;

    const surface = Skia.Surface.Make(totalPx, totalPx);
    if (!surface) return null;
    const canvas = surface.getCanvas();
    canvas.clear(Skia.Color('transparent'));

    const clipPath = Skia.Path.Make();
    clipPath.addCircle(cx, cy, faceR);
    canvas.save();
    canvas.clipPath(clipPath, ClipOp.Intersect, true);

    const iw = srcImg.width();
    const ih = srcImg.height();
    const srcSide = Math.min(iw, ih);
    const src = Skia.XYWHRect(
      (iw - srcSide) / 2,
      (ih - srcSide) / 2,
      srcSide,
      srcSide
    );
    const dst = Skia.XYWHRect(cx - faceR, cy - faceR, faceR * 2, faceR * 2);
    const imgPaint = Skia.Paint();
    canvas.drawImageRect(srcImg, src, dst, imgPaint);
    canvas.restore();

    const ringMidR = faceR + ringPx / 2;
    const ringPaint = Skia.Paint();
    ringPaint.setStyle(PaintStyle.Stroke);
    ringPaint.setStrokeWidth(ringPx);
    ringPaint.setAntiAlias(true);

    const shader = Skia.Shader.MakeLinearGradient(
      Skia.Point(cx - ringMidR, cy),
      Skia.Point(cx + ringMidR, cy),
      RING_COLORS.map((c) => Skia.Color(c)),
      RING_POS,
      TileMode.Clamp
    );
    ringPaint.setShader(shader);
    canvas.drawCircle(cx, cy, ringMidR, ringPaint);

    const snapshot = surface.makeImageSnapshot();
    const base64 = snapshot.encodeToBase64(ImageFormat.PNG, 100);
    await FileSystem.writeAsStringAsync(outPath, base64, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return outPath;
  } catch (e) {
    console.warn('buildAvatarMarkerUri failed', e);
    return null;
  }
}
