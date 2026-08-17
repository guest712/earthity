import React, { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { appToast } from '../../lib/ui/appAlert';
import { GARDEN_YARD_GRID } from '../../features/homeRoom/homeRoom.constants';
import { countPlacedItem } from '../../features/homeRoom/homeRoomItems';
import {
  moveRoomItem,
  placeRoomItem,
  previewRoomPlacement,
  type RoomCameraState,
} from '../../features/homeRoom/homeRoom.logic';
import type { HomeRoomSave, RoomItemRotation } from '../../features/homeRoom/homeRoom.types';
import {
  advanceGardenJourney,
  gardenJourneyStep,
} from '../../features/garden/garden.journey';
import {
  asYardRoom,
  canHarvestPlant,
  fertilizePlant,
  harvestYieldForPlant,
  removePlant,
  tryPlantSeed,
  waterPlant,
} from '../../features/garden/garden.logic';
import type { GardenCropId } from '../../features/garden/garden.types';
import { useHomeGardenState } from '../../features/garden/homeGarden.context';
import { useInventory } from '../../features/inventory/inventory.context';
import type { LanguageCode } from '../../lib/shared/types';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';

import DomRoomStage, { type RoomPointerHit, type RoomStageHandle } from './DomRoomStage';
import GardenPlanterPanel from './GardenPlanterPanel';
import HomeSceneSheet from './HomeSceneSheet';

type Props = {
  t: LocaleStrings;
  lang: LanguageCode;
  cameraStore: MutableRefObject<RoomCameraState | null>;
  onSheetOpenChange?: (open: boolean) => void;
};

export default function HomeYardScene({ t, lang, cameraStore, onSheetOpenChange }: Props) {
  const window = useWindowDimensions();
  const [stageSize, setStageSize] = useState({ width: window.width, height: window.height });
  const insets = useSafeAreaInsets();
  const stageRef = useRef<RoomStageHandle>(null);
  const { garden, persistGarden } = useHomeGardenState();
  const {
    crafted,
    consumeCrafted,
    gardenSeeds,
    consumeGardenSeed,
    addGardenHarvest,
    resources,
    consumeWater,
    consumeFertilizer,
  } = useInventory();

  const yardRoom = useMemo(() => asYardRoom(garden.yard), [garden.yard]);
  const [building, setBuilding] = useState(false);
  const [selectedItem, setSelectedItem] = useState<'earth_planter' | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [placeRotation, setPlaceRotation] = useState<RoomItemRotation>(0);
  const [hoverCell, setHoverCell] = useState<{ gridX: number; gridY: number } | null>(null);
  const [activeBedId, setActiveBedId] = useState<string | null>(null);
  const journey = gardenJourneyStep(garden);
  const ownedBeds = crafted.earth_planter ?? 0;
  const placedBeds = countPlacedItem(yardRoom, 'earth_planter');

  useEffect(() => {
    onSheetOpenChange?.(activeBedId != null);
  }, [activeBedId, onSheetOpenChange]);

  useEffect(() => {
    if (journey !== 'place_bed') return;
    if (placedBeds > 0 || ownedBeds < 1) return;
    setBuilding(true);
    setSelectedItem('earth_planter');
    setHoverCell({ gridX: 3, gridY: 3 });
  }, [journey, ownedBeds, placedBeds]);

  const persistYard = useCallback(
    (nextRoom: HomeRoomSave, nextJourney?: Parameters<typeof advanceGardenJourney>[1]) => {
      persistGarden({
        ...garden,
        yard: { placed: nextRoom.placed },
        journey: nextJourney
          ? advanceGardenJourney(garden, nextJourney).journey
          : garden.journey,
      });
    },
    [garden, persistGarden]
  );

  const ghost = useMemo(() => {
    const itemId = movingId
      ? yardRoom.placed.find((item) => item.id === movingId)?.itemId ?? null
      : selectedItem;
    if (!itemId || !hoverCell) return null;
    return previewRoomPlacement(
      yardRoom,
      itemId,
      hoverCell.gridX,
      hoverCell.gridY,
      placeRotation,
      { ignoreId: movingId ?? undefined, grid: GARDEN_YARD_GRID }
    );
  }, [hoverCell, movingId, placeRotation, selectedItem, yardRoom]);

  const tryPlaceAt = useCallback(
    (hit: RoomPointerHit) => {
      const moving = movingId;
      const itemId = moving
        ? yardRoom.placed.find((item) => item.id === moving)?.itemId ?? null
        : selectedItem;
      if (!itemId || !hit.clampedCell) return;
      const preview = previewRoomPlacement(
        yardRoom,
        itemId,
        hit.clampedCell.gridX,
        hit.clampedCell.gridY,
        placeRotation,
        { ignoreId: moving ?? undefined, grid: GARDEN_YARD_GRID }
      );
      if (!preview.valid) {
        appToast(t.homeSceneNoRoom, { tone: 'warning' });
        return;
      }
      if (moving) {
        const next = moveRoomItem(
          yardRoom,
          moving,
          preview.mount,
          preview.gridX,
          preview.gridY,
          { rotation: placeRotation, grid: GARDEN_YARD_GRID }
        );
        if (!next) return;
        persistYard(next);
        setMovingId(null);
        setHoverCell(null);
        return;
      }
      const next = placeRoomItem(
        yardRoom,
        itemId,
        preview.mount,
        preview.gridX,
        preview.gridY,
        { rotation: placeRotation, grid: GARDEN_YARD_GRID }
      );
      if (!next) {
        appToast(t.homeSceneNoRoom, { tone: 'warning' });
        return;
      }
      if (!consumeCrafted(itemId, 1)) return;
      persistYard(next, journey === 'place_bed' ? 'plant' : undefined);
      setSelectedItem(null);
      setHoverCell(null);
      setBuilding(false);
    },
    [
      consumeCrafted,
      journey,
      movingId,
      persistYard,
      placeRotation,
      selectedItem,
      t.homeSceneNoRoom,
      yardRoom,
    ]
  );

  const handleTapAt = useCallback(
    (hit: RoomPointerHit) => {
      if (building) {
        if (selectedItem || movingId) {
          tryPlaceAt(hit);
          return;
        }
        if (hit.item) setMovingId(hit.item.id);
        return;
      }
      if (hit.item?.itemId === 'earth_planter') {
        setActiveBedId(hit.item.id);
      }
    },
    [building, movingId, selectedItem, tryPlaceAt]
  );

  const plantInBed = useCallback(
    (cropId: GardenCropId) => {
      if (!activeBedId) return;
      const result = tryPlantSeed(
        garden,
        cropId,
        'bed',
        activeBedId,
        gardenSeeds[cropId] ?? 0
      );
      if (!result.ok || !consumeGardenSeed(cropId, 1)) {
        appToast(
          !result.ok && result.reason === 'no_seeds' ? t.homeSceneNoSeeds : t.homeScenePlantFailed,
          { tone: 'warning' }
        );
        return;
      }
      persistGarden(advanceGardenJourney(result.garden, 'water'));
      appToast(t.homeScenePlanted, { tone: 'success' });
    },
    [activeBedId, consumeGardenSeed, garden, gardenSeeds, persistGarden, t]
  );

  const waterBed = useCallback(() => {
    if (!activeBedId) return;
    if (resources.water < 1) {
      appToast(t.alertNoWater, { tone: 'warning' });
      return;
    }
    const plant = garden.plants.find(
      (item) => item.containerKind === 'bed' && item.containerId === activeBedId
    );
    if (!plant) return;
    const next = waterPlant(garden, plant.id);
    if (!next) {
      appToast(t.domGardenWaterWait, { tone: 'warning' });
      return;
    }
    consumeWater(1);
    persistGarden(advanceGardenJourney(next, 'done'));
  }, [activeBedId, consumeWater, garden, persistGarden, resources.water, t]);

  const harvestBed = useCallback(() => {
    if (!activeBedId) return;
    const plant = garden.plants.find(
      (item) => item.containerKind === 'bed' && item.containerId === activeBedId
    );
    if (!plant || !canHarvestPlant(plant)) return;
    addGardenHarvest(plant.cropId, harvestYieldForPlant(plant, 'bed'));
    persistGarden(removePlant(garden, plant.id));
    setActiveBedId(null);
  }, [activeBedId, addGardenHarvest, garden, persistGarden]);

  const fertilizeBed = useCallback(() => {
    if (!activeBedId) return;
    const plant = garden.plants.find(
      (item) => item.containerKind === 'bed' && item.containerId === activeBedId
    );
    if (!plant) return;
    const next = fertilizePlant(garden, plant.id);
    if (!next || !consumeFertilizer(1)) return;
    persistGarden(next);
  }, [activeBedId, consumeFertilizer, garden, persistGarden]);

  return (
    <View
      style={styles.root}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        if (width > 0 && height > 0) setStageSize({ width, height });
      }}
    >
      <DomRoomStage
        ref={stageRef}
        room={yardRoom}
        ghost={ghost}
        highlightCell={hoverCell}
        hiddenPlacedId={movingId}
        width={stageSize.width}
        height={stageSize.height}
        placing={Boolean(selectedItem || movingId)}
        canLift={building}
        interactive={activeBedId == null}
        cameraStore={cameraStore}
        grid={GARDEN_YARD_GRID}
        variant="yard"
        onHover={(hit) => {
          if ((selectedItem || movingId) && hit.clampedCell) setHoverCell(hit.clampedCell);
        }}
        onPlace={tryPlaceAt}
        onTap={handleTapAt}
        onLongPress={(hit) => {
          if (hit.item) setMovingId(hit.item.id);
        }}
      />

      {activeBedId == null ? (
        <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          {building ? (
            <Pressable
              style={[styles.button, styles.primary]}
              onPress={() => {
                setBuilding(false);
                setSelectedItem(null);
                setMovingId(null);
              }}
            >
              <Text style={styles.buttonText}>✓ {t.domMiniRoomDone}</Text>
            </Pressable>
          ) : (
            <Pressable
              style={[styles.button, styles.primary]}
              onPress={() => {
                setBuilding(true);
                if (ownedBeds > 0) setSelectedItem('earth_planter');
              }}
            >
              <Text style={styles.buttonText}>🔨 {t.domMiniRoomEdit}</Text>
            </Pressable>
          )}
        </View>
      ) : null}

      <HomeSceneSheet
        visible={activeBedId != null}
        title={t.homeScenePlanterTitle}
        closeLabel={t.domMiniRoomDone}
        onClose={() => setActiveBedId(null)}
        maxHeightRatio={0.3}
        heightRatio={0.3}
      >
        {activeBedId ? (
          <GardenPlanterPanel
            t={t}
            lang={lang}
            garden={garden}
            containerKind="bed"
            containerId={activeBedId}
            water={resources.water}
            fertilizer={resources.fertilizer}
            seedCount={(id) => gardenSeeds[id] ?? 0}
            onPlant={plantInBed}
            onHarvest={harvestBed}
            onWater={waterBed}
            onFertilize={fertilizeBed}
          />
        ) : null}
      </HomeSceneSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#142016' },
  bar: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 0,
    zIndex: 5,
  },
  button: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: 'rgba(12, 20, 13, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(90,173,106,0.5)',
  },
  primary: { backgroundColor: '#3d6b48' },
  buttonText: { color: '#f4f1dc', fontSize: 14, fontWeight: '800' },
});
