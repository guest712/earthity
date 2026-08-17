import { StyleSheet, Text, View } from 'react-native';

import { ROOM_ITEM_EMOJI } from '../../features/homeRoom/homeRoom.constants';
import type {
  RoomItemRotation,
  RoomPlacedItemId,
} from '../../features/homeRoom/homeRoom.types';

type Props = {
  itemId: RoomPlacedItemId;
  rotation?: RoomItemRotation;
};

function WorkbenchModel() {
  return (
    <View style={styles.stationModel}>
      <View style={styles.workbenchBack}>
        <View style={styles.workbenchToolShort} />
        <View style={styles.workbenchToolLong} />
      </View>
      <View style={styles.workbenchTop} />
      <View style={[styles.tableLeg, styles.tableLegLeft]} />
      <View style={[styles.tableLeg, styles.tableLegRight]} />
    </View>
  );
}

function CompostModel() {
  return (
    <View style={styles.stationModel}>
      <View style={styles.compostLid} />
      <View style={styles.compostBody}>
        <Text style={styles.compostSymbol}>↻</Text>
      </View>
      <View style={styles.compostBase} />
    </View>
  );
}

function PerfumeTableModel() {
  return (
    <View style={styles.stationModel}>
      <View style={styles.perfumeBottleTall}>
        <View style={styles.perfumeBottleNeck} />
      </View>
      <View style={styles.perfumeBottleRound} />
      <View style={styles.perfumeTableTop} />
      <View style={[styles.tableLeg, styles.tableLegLeft]} />
      <View style={[styles.tableLeg, styles.tableLegRight]} />
    </View>
  );
}

export default function RoomPlaceableModel({ itemId, rotation = 0 }: Props) {
  const orientationStyle =
    rotation === 1 || rotation === 3
      ? styles.stationTurned
      : rotation === 2
        ? styles.stationReversed
        : null;
  if (itemId === 'workbench') {
    return (
      <View style={orientationStyle}>
        <WorkbenchModel />
      </View>
    );
  }
  if (itemId === 'compost_bin') {
    return (
      <View style={orientationStyle}>
        <CompostModel />
      </View>
    );
  }
  if (itemId === 'perfume_table') {
    return (
      <View style={orientationStyle}>
        <PerfumeTableModel />
      </View>
    );
  }

  return <Text style={styles.fallbackEmoji}>{ROOM_ITEM_EMOJI[itemId]}</Text>;
}

const styles = StyleSheet.create({
  stationModel: {
    width: 46,
    height: 44,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  stationTurned: {
    transform: [{ scaleX: -1 }],
  },
  stationReversed: {
    transform: [{ scaleX: -1 }, { scaleY: 0.96 }],
  },
  fallbackEmoji: {
    fontSize: 26,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  workbenchBack: {
    position: 'absolute',
    top: 5,
    width: 34,
    height: 17,
    borderRadius: 3,
    backgroundColor: '#6f4c2f',
    borderWidth: 1,
    borderColor: '#3e2b1d',
  },
  workbenchToolShort: {
    position: 'absolute',
    left: 8,
    top: 3,
    width: 3,
    height: 10,
    borderRadius: 2,
    backgroundColor: '#c4d0cc',
    transform: [{ rotate: '28deg' }],
  },
  workbenchToolLong: {
    position: 'absolute',
    right: 8,
    top: 3,
    width: 10,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#d49a55',
    transform: [{ rotate: '-18deg' }],
  },
  workbenchTop: {
    width: 42,
    height: 9,
    borderRadius: 3,
    backgroundColor: '#a97243',
    borderWidth: 1,
    borderColor: '#4d321f',
  },
  tableLeg: {
    position: 'absolute',
    bottom: 0,
    width: 6,
    height: 17,
    borderRadius: 2,
    backgroundColor: '#65432a',
  },
  tableLegLeft: { left: 8 },
  tableLegRight: { right: 8 },
  compostLid: {
    width: 36,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#759b58',
    borderWidth: 1,
    borderColor: '#344b2a',
  },
  compostBody: {
    width: 32,
    height: 30,
    borderBottomLeftRadius: 5,
    borderBottomRightRadius: 5,
    backgroundColor: '#4f733f',
    borderWidth: 1,
    borderColor: '#2d4326',
    alignItems: 'center',
    justifyContent: 'center',
  },
  compostSymbol: {
    color: '#d8e9c8',
    fontSize: 19,
    fontWeight: '800',
  },
  compostBase: {
    width: 28,
    height: 3,
    backgroundColor: '#2d4326',
  },
  perfumeTableTop: {
    width: 42,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#6e4b67',
    borderWidth: 1,
    borderColor: '#3b2938',
  },
  perfumeBottleTall: {
    position: 'absolute',
    left: 10,
    top: 4,
    width: 10,
    height: 18,
    borderRadius: 4,
    backgroundColor: '#c99fd0',
    borderWidth: 1,
    borderColor: '#654c6a',
  },
  perfumeBottleNeck: {
    position: 'absolute',
    left: 2,
    top: -5,
    width: 4,
    height: 6,
    borderRadius: 2,
    backgroundColor: '#b9d8d0',
  },
  perfumeBottleRound: {
    position: 'absolute',
    right: 9,
    top: 9,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: '#92c6b7',
    borderWidth: 1,
    borderColor: '#42685f',
  },
});
