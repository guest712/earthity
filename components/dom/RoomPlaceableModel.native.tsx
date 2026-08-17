import { Canvas, Circle, Path, Skia } from '@shopify/react-native-skia';
import { Text } from 'react-native';

import {
  ROOM_ITEM_EMOJI,
  ROOM_ITEM_MODEL_H,
  ROOM_ITEM_MODEL_W,
} from '../../features/homeRoom/homeRoom.constants';
import type {
  RoomItemRotation,
  RoomPlacedItemId,
} from '../../features/homeRoom/homeRoom.types';

type Props = {
  itemId: RoomPlacedItemId;
  rotation?: RoomItemRotation;
};

type Point = { x: number; y: number };

const AXIS_X: Point = { x: 17, y: -8.5 };
const AXIS_Y: Point = { x: -17, y: -8.5 };

function add(...points: Point[]): Point {
  return points.reduce(
    (sum, point) => ({ x: sum.x + point.x, y: sum.y + point.y }),
    { x: 0, y: 0 }
  );
}

function scale(point: Point, amount: number): Point {
  return { x: point.x * amount, y: point.y * amount };
}

function axesForRotation(rotation: RoomItemRotation): {
  long: Point;
  depth: Point;
} {
  if (rotation === 1) return { long: AXIS_Y, depth: scale(AXIS_X, -1) };
  if (rotation === 2) {
    return { long: scale(AXIS_X, -1), depth: scale(AXIS_Y, -1) };
  }
  if (rotation === 3) return { long: scale(AXIS_Y, -1), depth: AXIS_X };
  return { long: AXIS_X, depth: AXIS_Y };
}

function pathFromPoints(points: Point[]) {
  const path = Skia.Path.Make();
  path.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length; index += 1) {
    path.lineTo(points[index].x, points[index].y);
  }
  path.close();
  return path;
}

function linePath(from: Point, to: Point) {
  const path = Skia.Path.Make();
  path.moveTo(from.x, from.y);
  path.lineTo(to.x, to.y);
  return path;
}

function Polygon({
  points,
  color,
  stroke = '#352719',
}: {
  points: Point[];
  color: string;
  stroke?: string;
}) {
  const path = pathFromPoints(points);
  return (
    <>
      <Path path={path} color={color} />
      <Path path={path} color={stroke} style="stroke" strokeWidth={1} />
    </>
  );
}

function WorkbenchModel({ rotation }: { rotation: RoomItemRotation }) {
  const axes = axesForRotation(rotation);
  const long = scale(axes.long, 0.72);
  const depth = scale(axes.depth, 0.4);
  const center = { x: 29, y: 27 };
  const backLeft = add(center, scale(long, -1), scale(depth, -1));
  const backRight = add(center, long, scale(depth, -1));
  const frontRight = add(center, long, depth);
  const frontLeft = add(center, scale(long, -1), depth);
  const boardLift = { x: 0, y: -14 };
  const legDrop = { x: 0, y: 22 };
  const boardLeftTop = add(backLeft, boardLift);
  const boardRightTop = add(backRight, boardLift);
  const toolStart = add(
    boardLeftTop,
    scale(add(boardRightTop, scale(boardLeftTop, -1)), 0.35),
    { x: 0, y: 3 }
  );
  const toolEnd = add(toolStart, { x: rotation % 2 === 0 ? 4 : -4, y: 8 });

  return (
    <Canvas style={{ width: ROOM_ITEM_MODEL_W, height: ROOM_ITEM_MODEL_H }}>
      <Path
        path={linePath(backLeft, add(backLeft, legDrop))}
        color="#55371f"
        style="stroke"
        strokeWidth={4}
      />
      <Path
        path={linePath(backRight, add(backRight, legDrop))}
        color="#55371f"
        style="stroke"
        strokeWidth={4}
      />
      <Polygon
        points={[boardLeftTop, boardRightTop, backRight, backLeft]}
        color="#6e4829"
      />
      <Path
        path={linePath(toolStart, toolEnd)}
        color="#d4ddd8"
        style="stroke"
        strokeWidth={2.4}
      />
      <Polygon
        points={[
          frontLeft,
          frontRight,
          add(frontRight, { x: 0, y: 4 }),
          add(frontLeft, { x: 0, y: 4 }),
        ]}
        color="#704725"
      />
      <Polygon
        points={[backLeft, backRight, frontRight, frontLeft]}
        color="#ad7541"
      />
      <Path
        path={linePath(frontLeft, add(frontLeft, legDrop))}
        color="#654126"
        style="stroke"
        strokeWidth={5}
      />
      <Path
        path={linePath(frontRight, add(frontRight, legDrop))}
        color="#4d311d"
        style="stroke"
        strokeWidth={5}
      />
    </Canvas>
  );
}

function CompostModel({ rotation }: { rotation: RoomItemRotation }) {
  const axes = axesForRotation(rotation);
  const long = scale(axes.long, 0.52);
  const depth = scale(axes.depth, 0.52);
  const center = { x: 29, y: 22 };
  const backLeft = add(center, scale(long, -1), scale(depth, -1));
  const backRight = add(center, long, scale(depth, -1));
  const frontRight = add(center, long, depth);
  const frontLeft = add(center, scale(long, -1), depth);
  const drop = { x: 0, y: 25 };
  const frontMid = scale(add(frontLeft, frontRight), 0.5);

  return (
    <Canvas style={{ width: ROOM_ITEM_MODEL_W, height: ROOM_ITEM_MODEL_H }}>
      <Polygon
        points={[
          backRight,
          frontRight,
          add(frontRight, drop),
          add(backRight, drop),
        ]}
        color="#3f6338"
        stroke="#263d22"
      />
      <Polygon
        points={[
          frontLeft,
          frontRight,
          add(frontRight, drop),
          add(frontLeft, drop),
        ]}
        color="#527a47"
        stroke="#263d22"
      />
      <Polygon
        points={[backLeft, backRight, frontRight, frontLeft]}
        color="#7fa35e"
        stroke="#2f4728"
      />
      <Path
        path={linePath(
          add(frontMid, { x: -4, y: 2 }),
          add(frontMid, { x: 4, y: 2 })
        )}
        color="#d9e9c9"
        style="stroke"
        strokeWidth={2.5}
      />
    </Canvas>
  );
}

function PerfumeTableModel({ rotation }: { rotation: RoomItemRotation }) {
  const axes = axesForRotation(rotation);
  const long = scale(axes.long, 0.68);
  const depth = scale(axes.depth, 0.38);
  const center = { x: 29, y: 29 };
  const backLeft = add(center, scale(long, -1), scale(depth, -1));
  const backRight = add(center, long, scale(depth, -1));
  const frontRight = add(center, long, depth);
  const frontLeft = add(center, scale(long, -1), depth);
  const legDrop = { x: 0, y: 21 };
  const bottleAnchor = add(center, scale(long, -0.28), { x: 0, y: -8 });
  const flaskAnchor = add(center, scale(long, 0.28), { x: 0, y: -5 });

  return (
    <Canvas style={{ width: ROOM_ITEM_MODEL_W, height: ROOM_ITEM_MODEL_H }}>
      <Path
        path={linePath(backLeft, add(backLeft, legDrop))}
        color="#4d3349"
        style="stroke"
        strokeWidth={4}
      />
      <Path
        path={linePath(backRight, add(backRight, legDrop))}
        color="#4d3349"
        style="stroke"
        strokeWidth={4}
      />
      <Polygon
        points={[backLeft, backRight, frontRight, frontLeft]}
        color="#86647f"
        stroke="#3c2938"
      />
      <Circle
        cx={bottleAnchor.x}
        cy={bottleAnchor.y}
        r={4.5}
        color="#c7a0d2"
      />
      <Path
        path={linePath(
          add(bottleAnchor, { x: 0, y: -7 }),
          add(bottleAnchor, { x: 0, y: -3 })
        )}
        color="#d7e9e2"
        style="stroke"
        strokeWidth={3}
      />
      <Circle cx={flaskAnchor.x} cy={flaskAnchor.y} r={5.5} color="#8fc7b7" />
      <Path
        path={linePath(frontLeft, add(frontLeft, legDrop))}
        color="#5f3f59"
        style="stroke"
        strokeWidth={5}
      />
      <Path
        path={linePath(frontRight, add(frontRight, legDrop))}
        color="#493044"
        style="stroke"
        strokeWidth={5}
      />
    </Canvas>
  );
}

export default function RoomPlaceableModel({
  itemId,
  rotation = 0,
}: Props) {
  if (itemId === 'workbench') return <WorkbenchModel rotation={rotation} />;
  if (itemId === 'compost_bin') return <CompostModel rotation={rotation} />;
  if (itemId === 'perfume_table') {
    return <PerfumeTableModel rotation={rotation} />;
  }

  return (
    <Text
      style={{
        width: ROOM_ITEM_MODEL_W,
        height: ROOM_ITEM_MODEL_H,
        fontSize: 27,
        textAlign: 'center',
        textAlignVertical: 'bottom',
      }}
    >
      {ROOM_ITEM_EMOJI[itemId]}
    </Text>
  );
}
