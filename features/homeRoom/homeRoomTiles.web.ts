import type { RoomSurfaceStyle } from './homeRoom.types';

/** Web fallback — flat colors only (no Skia tile generator). */
export function getRoomTileColor(surface: 'floor' | 'wall', style: RoomSurfaceStyle): string {
  const floor: Record<RoomSurfaceStyle, string> = {
    default: '#c9a66b',
    sage: '#7fa87a',
    clay: '#c97858',
    mist: '#8aa8bc',
  };
  const wall: Record<RoomSurfaceStyle, string> = {
    default: '#ebe3d6',
    sage: '#a8c4a4',
    clay: '#e8c8a8',
    mist: '#c8b8d8',
  };
  return surface === 'floor' ? floor[style] : wall[style];
}
