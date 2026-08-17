import { PaintStyle, Skia } from '@shopify/react-native-skia';

import type { RoomSurfaceStyle } from './homeRoom.types';

const TILE_PX = 32;
const cache = new Map<string, ReturnType<typeof Skia.Image.MakeImageFromEncoded>>();

type Palette = { base: string; alt: string; accent: string };

const FLOOR_PALETTES: Record<RoomSurfaceStyle, Palette> = {
  default: { base: '#c9a66b', alt: '#b89258', accent: '#a08048' },
  sage: { base: '#7fa87a', alt: '#6f986a', accent: '#5f885a' },
  clay: { base: '#c97858', alt: '#b86848', accent: '#a85838' },
  mist: { base: '#8aa8bc', alt: '#7a98ac', accent: '#6a889c' },
};

const WALL_PALETTES: Record<RoomSurfaceStyle, Palette> = {
  default: { base: '#ebe3d6', alt: '#ddd5c8', accent: '#c8c0b4' },
  sage: { base: '#a8c4a4', alt: '#98b494', accent: '#88a484' },
  clay: { base: '#e8c8a8', alt: '#d8b898', accent: '#c8a888' },
  mist: { base: '#c8b8d8', alt: '#b8a8c8', accent: '#a898b8' },
};

function drawFloorPattern(
  canvas: ReturnType<NonNullable<ReturnType<typeof Skia.Surface.Make>>['getCanvas']>,
  style: RoomSurfaceStyle
) {
  const p = FLOOR_PALETTES[style];
  canvas.clear(Skia.Color(p.base));
  const paint = Skia.Paint();
  if (style === 'default') {
    for (let y = 0; y < TILE_PX; y += 8) {
      paint.setColor(Skia.Color(y % 16 === 0 ? p.alt : p.accent));
      canvas.drawRect(Skia.XYWHRect(0, y, TILE_PX, 4), paint);
    }
    return;
  }
  if (style === 'sage' || style === 'clay' || style === 'mist') {
    const cell = 8;
    for (let y = 0; y < TILE_PX; y += cell) {
      for (let x = 0; x < TILE_PX; x += cell) {
        const checker = ((x / cell) + (y / cell)) % 2 === 0;
        paint.setColor(Skia.Color(checker ? p.base : p.alt));
        canvas.drawRect(Skia.XYWHRect(x, y, cell, cell), paint);
      }
    }
    paint.setColor(Skia.Color(p.accent));
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(1);
    for (let i = 0; i <= TILE_PX; i += cell) {
      canvas.drawLine(i, 0, i, TILE_PX, paint);
      canvas.drawLine(0, i, TILE_PX, i, paint);
    }
  }
}

function drawWallPattern(
  canvas: ReturnType<NonNullable<ReturnType<typeof Skia.Surface.Make>>['getCanvas']>,
  style: RoomSurfaceStyle
) {
  const p = WALL_PALETTES[style];
  canvas.clear(Skia.Color(p.base));
  const paint = Skia.Paint();
  if (style === 'default') {
    for (let y = 0; y < TILE_PX; y += 6) {
      paint.setColor(Skia.Color(p.accent));
      canvas.drawRect(Skia.XYWHRect(0, y, TILE_PX, 1), paint);
    }
    for (let x = 0; x < TILE_PX; x += 16) {
      paint.setColor(Skia.Color(p.alt));
      canvas.drawRect(Skia.XYWHRect(x, 0, 1, TILE_PX), paint);
    }
    return;
  }
  for (let y = 0; y < TILE_PX; y += 8) {
    paint.setColor(Skia.Color(y % 16 === 0 ? p.alt : p.accent));
    canvas.drawRect(Skia.XYWHRect(0, y, TILE_PX, 3), paint);
  }
}

export function getRoomTileImage(surface: 'floor' | 'wall', style: RoomSurfaceStyle) {
  const key = `${surface}:${style}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const skSurface = Skia.Surface.Make(TILE_PX, TILE_PX);
  if (!skSurface) return null;
  const canvas = skSurface.getCanvas();
  if (surface === 'floor') drawFloorPattern(canvas, style);
  else drawWallPattern(canvas, style);

  const image = skSurface.makeImageSnapshot();
  cache.set(key, image);
  return image;
}
