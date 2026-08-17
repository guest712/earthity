import { StyleSheet, Text, View } from 'react-native';

import {
  ROOM_CANVAS_H,
  ROOM_CANVAS_W,
  ROOM_GRID_D,
  ROOM_GRID_W,
  ROOM_ITEM_EMOJI,
} from '../../features/homeRoom/homeRoom.constants';
import {
  floorDiamondPath,
  gridToScreen,
  type RoomCameraState,
} from '../../features/homeRoom/homeRoom.logic';
import { getRoomTileColor } from '../../features/homeRoom/homeRoomTiles.web';
import type { HomeRoomSave, RoomGhostPreview } from '../../features/homeRoom/homeRoom.types';

type Props = {
  room: HomeRoomSave;
  highlightCell?: { gridX: number; gridY: number } | null;
  selectedPlacedId?: string | null;
  /** Item held in hand while moving: drawn as the ghost instead of in place. */
  hiddenPlacedId?: string | null;
  ghost?: RoomGhostPreview | null;
  /** The web preview is a fixed isometric fallback and ignores the orbit. */
  camera?: RoomCameraState;
  width?: number;
  height?: number;
  grid?: unknown;
  variant?: 'room' | 'yard';
};

export default function DomMiniRoomCanvas({
  room,
  highlightCell,
  ghost,
  width = ROOM_CANVAS_W,
  height = ROOM_CANVAS_H,
}: Props) {
  const floorColor = getRoomTileColor('floor', room.floorStyle);
  const wallColor = getRoomTileColor('wall', room.wallStyle);
  const highlightCells = ghost?.cells ?? (highlightCell ? [highlightCell] : []);
  const highlightSet = new Set(highlightCells.map((cell) => `${cell.gridX}:${cell.gridY}`));
  const ghostScreen = ghost ? gridToScreen(ghost.gridX, ghost.gridY) : null;
  const sx = width / ROOM_CANVAS_W;
  const sy = height / ROOM_CANVAS_H;

  return (
    <View
      style={[
        styles.canvas,
        { width, height, backgroundColor: '#1a241a' },
      ]}
    >
      {room.shell !== 'open' ? (
        <>
          <View
            style={[
              styles.backWall,
              {
                backgroundColor: wallColor,
                opacity: room.shell === 'ruin' ? 0.72 : 1,
                left: 28 * sx,
                top: 18 * sy,
                width: 244 * sx,
                height: 58 * sy,
              },
            ]}
          />
          <View
            style={[
              styles.leftWall,
              {
                backgroundColor: wallColor,
                opacity: room.shell === 'ruin' ? 0.66 : 0.92,
                left: 18 * sx,
                top: 36 * sy,
                width: 48 * sx,
                height: 120 * sy,
              },
            ]}
          />
        </>
      ) : null}
      {Array.from({ length: ROOM_GRID_D }).map((_, gy) =>
        Array.from({ length: ROOM_GRID_W }).map((__, gx) => {
          const pts = floorDiamondPath(gx, gy);
          const left = Math.min(pts[0].x, pts[3].x) * sx;
          const top = Math.min(pts[0].y, pts[1].y) * sy;
          const w = (Math.max(pts[1].x, pts[2].x) - Math.min(pts[0].x, pts[3].x)) * sx;
          const h = (Math.max(pts[2].y, pts[3].y) - Math.min(pts[0].y, pts[1].y)) * sy;
          const highlighted = highlightSet.has(`${gx}:${gy}`);
          return (
            <View
              key={`${gx}-${gy}`}
              style={[
                styles.floorTile,
                {
                  left,
                  top,
                  width: w,
                  height: h,
                  backgroundColor: floorColor,
                  borderColor: highlighted
                    ? ghost && !ghost.valid
                      ? '#c9695e'
                      : '#78dc96'
                    : 'rgba(0,0,0,0.12)',
                  borderWidth: highlighted ? 2 : 1,
                },
              ]}
            />
          );
        })
      )}
      {ghost && ghostScreen ? (
        <Text
          style={[
            styles.ghostEmoji,
            {
              left: ghostScreen.x * sx - 14,
              top: ghostScreen.y * sy - 36,
              opacity: ghost.valid ? 0.72 : 0.4,
            },
          ]}
        >
          {ROOM_ITEM_EMOJI[ghost.itemId]}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  backWall: {
    position: 'absolute',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  leftWall: {
    position: 'absolute',
    borderTopLeftRadius: 4,
  },
  floorTile: {
    position: 'absolute',
  },
  ghostEmoji: {
    position: 'absolute',
    fontSize: 28,
  },
});
