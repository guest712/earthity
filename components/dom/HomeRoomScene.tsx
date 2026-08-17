import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from 'react';
import { useRouter, type Href } from 'expo-router';
import {
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Alert, appConfirm, appToast } from '../../lib/ui/appAlert';

import { useInventory } from '../../features/inventory/inventory.context';
import { ROOM_SURFACE_STYLES } from '../../features/homeRoom/homeRoom.constants';
import { useHomeRoomState } from '../../features/homeRoom/homeRoom.context';
import { useHomeGardenState } from '../../features/garden/homeGarden.context';
import { GARDEN_CROP_LIST } from '../../features/garden/garden.constants';
import { findPlantAtContainer, tryPlantSeed } from '../../features/garden/garden.logic';
import { advanceGardenJourney, gardenJourneyStep } from '../../features/garden/garden.journey';
import { useEnergy } from '../../features/energy/energy.context';
import { useHomePerfumeState } from '../../features/perfume/homePerfume.context';
import {
  ROOM_ITEM_DEFS,
  canPlaceRoomItem,
  countPlacedItem,
} from '../../features/homeRoom/homeRoomItems';
import {
  moveRoomItem,
  placeRoomItem,
  previewRoomPlacement,
  removeRoomItem,
  type RoomCameraState,
} from '../../features/homeRoom/homeRoom.logic';
import type { HomeRoomSave, RoomItemRotation, RoomPlacedItem, RoomPlacedItemId, RoomSurfaceStyle } from '../../features/homeRoom/homeRoom.types';
import type { CraftedItemId, LanguageCode } from '../../lib/shared/types';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import { onHomeRoomPersistError } from '../../lib/home/useHomeRoom';
import { loadSave, updateSave } from '../../lib/storage/storage';
import { useFeatureGate } from '../../lib/tutorial/FeatureGateContext';

import DomRoomStage, {
  type RoomPointerHit,
  type RoomStageHandle,
} from './DomRoomStage';
import DomCompostStationPanel from './DomCompostStationPanel';
import DomItemAcquisitionPanel from './DomItemAcquisitionPanel';
import DomPerfumeExtractionPanel from './DomPerfumeExtractionPanel';
import DomWorkbenchCraftPanel from './DomWorkbenchCraftPanel';
import HomeSceneItemCatalog from './HomeSceneItemCatalog';
import HomeSceneSheet from './HomeSceneSheet';
import EvaContextHint from '../tutorial/EvaContextHint';

const DIGITAL_TRACE_HINT_ID = 'digital_trace_after_workbench';
const ROOM_HISTORY_LIMIT = 20;

function cloneHomeRoom(room: HomeRoomSave): HomeRoomSave {
  return JSON.parse(JSON.stringify(room)) as HomeRoomSave;
}

type SceneSheet =
  | 'catalog'
  | 'acquisition'
  | 'surfaces'
  | 'bootstrap'
  | 'recipe'
  | 'workbench'
  | 'perfume'
  | 'compost'
  | 'planter'
  | null;

type Props = {
  t: LocaleStrings;
  lang: LanguageCode;
  cameraStore: MutableRefObject<RoomCameraState | null>;
  gardenAvailable: boolean;
  onOpenGarden: () => void;
  onOpenQuests: () => void;
  onBuildModeChange?: (building: boolean) => void;
  /** The shell hides its HUD while a sheet covers the scene. */
  onSheetOpenChange?: (open: boolean) => void;
};

function surfaceLabel(t: LocaleStrings, style: RoomSurfaceStyle): string {
  if (style === 'default') return t.domMiniRoomStyleDefault;
  if (style === 'sage') return t.domMiniRoomStyleSage;
  if (style === 'clay') return t.domMiniRoomStyleClay;
  return t.domMiniRoomStyleMist;
}

export default function HomeRoomScene({
  t,
  lang,
  cameraStore,
  gardenAvailable,
  onOpenGarden,
  onOpenQuests,
  onBuildModeChange,
  onSheetOpenChange,
}: Props) {
  const window = useWindowDimensions();
  // The canvas follows the measured stage, so hit-testing and rendering share
  // one viewport across rotations and status-bar quirks.
  const [stageSize, setStageSize] = useState({
    width: window.width,
    height: window.height,
  });
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const stageRef = useRef<RoomStageHandle>(null);
  const { isFeatureUnlocked } = useFeatureGate();
  const { room, persistRoom } = useHomeRoomState();
  const { garden, persistGarden } = useHomeGardenState();
  const { restAtBed } = useEnergy();
  const { homePerfume } = useHomePerfumeState();
  const {
    crafted,
    consumeCrafted,
    addCrafted,
    workbenchCraftJobs,
    gardenSeeds,
    consumeGardenSeed,
  } = useInventory();

  const [building, setBuilding] = useState(false);
  const [selectedItem, setSelectedItem] = useState<RoomPlacedItemId | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [selectedPlacedId, setSelectedPlacedId] = useState<string | null>(null);
  const [placeRotation, setPlaceRotation] = useState<RoomItemRotation>(0);
  const [hoverCell, setHoverCell] = useState<{ gridX: number; gridY: number } | null>(null);
  const [sheet, setSheet] = useState<SceneSheet>(null);
  const [catalogRecipeId, setCatalogRecipeId] = useState<RoomPlacedItemId>('workbench');
  const [activePlanterId, setActivePlanterId] = useState<string | null>(null);
  const [showDigitalTraceHint, setShowDigitalTraceHint] = useState(false);
  const digitalTraceHintCheckStartedRef = useRef(false);
  const removeBusyRef = useRef(false);
  const undoStackRef = useRef<HomeRoomSave[]>([]);
  const redoStackRef = useRef<HomeRoomSave[]>([]);
  const [historyRev, setHistoryRev] = useState(0);
  const canUndo = historyRev >= 0 && undoStackRef.current.length > 0;
  const canRedo = historyRev >= 0 && redoStackRef.current.length > 0;

  const selectedItemRef = useRef<RoomPlacedItemId | null>(null);
  selectedItemRef.current = selectedItem;
  const movingIdRef = useRef<string | null>(null);
  movingIdRef.current = movingId;

  const movingItem = useMemo(
    () => (movingId ? room.placed.find((item) => item.id === movingId) ?? null : null),
    [movingId, room.placed]
  );
  /** Item currently held: either a fresh one from the catalog or a moved one. */
  const heldItemId: RoomPlacedItemId | null = movingItem?.itemId ?? selectedItem;
  const placing = building && heldItemId != null;

  useEffect(() => {
    onBuildModeChange?.(building);
  }, [building, onBuildModeChange]);

  useEffect(() => {
    onSheetOpenChange?.(sheet != null);
  }, [onSheetOpenChange, sheet]);

  // A failed disk write already rolled the room back — tell the player why.
  useEffect(
    () =>
      onHomeRoomPersistError(() => {
        setMovingId(null);
        setSelectedItem(null);
        setSelectedPlacedId(null);
        setHoverCell(null);
        appToast(t.homeSceneSaveFailed, { tone: 'warning' });
      }),
    [t.homeSceneSaveFailed]
  );

  // DEV reset / cloud reload can empty the room while this scene is open.
  useEffect(() => {
    if (movingId && !room.placed.some((item) => item.id === movingId)) {
      setMovingId(null);
      setHoverCell(null);
    }
    if (selectedPlacedId && !room.placed.some((item) => item.id === selectedPlacedId)) {
      setSelectedPlacedId(null);
    }
  }, [movingId, room.placed, selectedPlacedId]);

  // Leaving the app mid-move drops the ghost. The save was never touched, so
  // the item simply reappears where it stood.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') return;
      if (movingIdRef.current) {
        setMovingId(null);
        setHoverCell(null);
      }
    });
    return () => subscription.remove();
  }, []);

  const availableCatalogItems = useMemo<RoomPlacedItemId[]>(
    () => [
      'workbench',
      ...(isFeatureUnlocked('workbench')
        ? ([
            'paper_lantern',
            'papier_vase',
            'papier_mask',
            'bed',
            'kitchen_cabinet',
            'crate',
            'tape_recorder',
          ] as RoomPlacedItemId[])
        : []),
      ...(isFeatureUnlocked('garden') || gardenJourneyStep(garden) !== 'idle'
        ? (['yard_gate'] as RoomPlacedItemId[])
        : []),
      ...(isFeatureUnlocked('composter') ? (['compost_bin'] as RoomPlacedItemId[]) : []),
      ...(isFeatureUnlocked('garden')
        ? (['flowerpot'] as RoomPlacedItemId[])
        : []),
      ...(isFeatureUnlocked('perfume') ? (['perfume_table'] as RoomPlacedItemId[]) : []),
    ],
    [isFeatureUnlocked, garden]
  );

  const applyRoom = useCallback(
    (next: HomeRoomSave) => {
      undoStackRef.current = [...undoStackRef.current, cloneHomeRoom(room)].slice(
        -ROOM_HISTORY_LIMIT
      );
      redoStackRef.current = [];
      persistRoom(next);
      setHistoryRev((value) => value + 1);
    },
    [persistRoom, room]
  );

  const undoRoom = useCallback(() => {
    const previous = undoStackRef.current.pop();
    if (!previous) return;
    redoStackRef.current = [...redoStackRef.current, cloneHomeRoom(room)];
    persistRoom(previous);
    setHistoryRev((value) => value + 1);
  }, [persistRoom, room]);

  const redoRoom = useCallback(() => {
    const next = redoStackRef.current.pop();
    if (!next) return;
    undoStackRef.current = [...undoStackRef.current, cloneHomeRoom(room)].slice(
      -ROOM_HISTORY_LIMIT
    );
    persistRoom(next);
    setHistoryRev((value) => value + 1);
  }, [persistRoom, room]);

  const placementCellFromHit = useCallback(
    (selected: RoomPlacedItemId, hit: RoomPointerHit) => {
      const def = ROOM_ITEM_DEFS[selected];
      const wallOnly = def.mounts.includes('wall') && !def.mounts.includes('floor');
      if (wallOnly) {
        const slot = hit.wallSlot ?? hit.clampedCell?.gridX;
        if (slot == null) return null;
        return { gridX: slot, gridY: 0 };
      }
      return hit.clampedCell;
    },
    []
  );

  const cancelHeldItem = useCallback(() => {
    setMovingId(null);
    setSelectedItem(null);
    setHoverCell(null);
  }, []);

  const tryPlaceAt = useCallback(
    (hit: RoomPointerHit) => {
      const moving = movingIdRef.current;
      const itemId = moving
        ? room.placed.find((item) => item.id === moving)?.itemId ?? null
        : selectedItemRef.current;
      if (!itemId) return false;
      const cell = placementCellFromHit(itemId, hit);
      if (!cell) return false;
      const preview = previewRoomPlacement(
        room,
        itemId,
        cell.gridX,
        cell.gridY,
        placeRotation,
        { ignoreId: moving ?? undefined }
      );
      if (!preview.valid) {
        appToast(t.homeSceneNoRoom, { tone: 'warning' });
        return false;
      }

      if (moving) {
        const next = moveRoomItem(room, moving, preview.mount, preview.gridX, preview.gridY, {
          rotation: placeRotation,
          supportId: preview.supportId,
        });
        if (!next) {
          appToast(t.homeSceneNoRoom, { tone: 'warning' });
          return false;
        }
        applyRoom(next);
        setMovingId(null);
        setHoverCell(null);
        setSelectedPlacedId(moving);
        return true;
      }

      const placeCheck = canPlaceRoomItem(room, itemId, crafted[itemId] ?? 0, preview.mount);
      if (!placeCheck.ok) {
        appToast(
          placeCheck.reason === 'max_reached'
            ? t.domMiniRoomWorkbenchMax
            : t.domMiniRoomPlaceFailed,
          { tone: 'warning' }
        );
        return false;
      }
      const next = placeRoomItem(room, itemId, preview.mount, preview.gridX, preview.gridY, {
        supportId: preview.supportId,
        rotation: placeRotation,
      });
      if (!next || !consumeCrafted(itemId, 1)) {
        appToast(t.domMiniRoomPlaceFailed, { tone: 'warning' });
        return false;
      }
      applyRoom(next);
      if (itemId === 'yard_gate') {
        persistGarden(advanceGardenJourney(garden, 'enter_yard'));
        setBuilding(false);
        setSelectedItem(null);
        setHoverCell(null);
      }
      setSelectedPlacedId(null);
      const remaining = (crafted[itemId] ?? 0) - 1;
      if (itemId === 'workbench' && countPlacedItem(room, 'workbench') === 0) {
        setBuilding(false);
        setSelectedItem(null);
        setHoverCell(null);
      } else if (remaining < 1) {
        setSelectedItem(null);
        setHoverCell(null);
      }
      return true;
    },
    [
      applyRoom,
      consumeCrafted,
      crafted,
      placeRotation,
      placementCellFromHit,
      room,
      t.domMiniRoomPlaceFailed,
      t.domMiniRoomWorkbenchMax,
      t.homeSceneNoRoom,
      garden,
      persistGarden,
    ]
  );

  const itemIsBusy = useCallback(
    (existing: RoomPlacedItem) => {
      const planterBusy =
        (existing.itemId === 'flowerpot' || existing.itemId === 'earth_planter') &&
        garden.plants.some((plant) => plant.containerId === existing.id);
      const compostBusy =
        existing.itemId === 'compost_bin' &&
        (garden.compostJobs ?? []).some((job) => job.binId === existing.id);
      const perfumeBusy =
        existing.itemId === 'perfume_table' &&
        homePerfume.extractionJobs.some((job) => job.tableId === existing.id);
      const benchBusy = existing.itemId === 'workbench' && workbenchCraftJobs.length > 0;
      return planterBusy || compostBusy || perfumeBusy || benchBusy;
    },
    [garden.compostJobs, garden.plants, homePerfume.extractionJobs, workbenchCraftJobs.length]
  );

  const beginMove = useCallback(
    (existing: RoomPlacedItem) => {
      // Moving keeps the stable id, so a running job survives the trip.
      setBuilding(true);
      setSelectedItem(null);
      setSelectedPlacedId(null);
      setPlaceRotation(existing.rotation);
      setHoverCell({ gridX: existing.gridX, gridY: existing.gridY });
      setMovingId(existing.id);
    },
    []
  );

  const handleTapAt = useCallback(
    (hit: RoomPointerHit) => {
      const placed = hit.item;

      if (!building) {
        if (!placed) return;
        const role = ROOM_ITEM_DEFS[placed.itemId].role;
        if (role === 'workbench') setSheet('workbench');
        else if (role === 'perfume') setSheet('perfume');
        else if (role === 'compost') setSheet('compost');
        else if (role === 'planter') {
          setActivePlanterId(placed.id);
          setSheet('planter');
        } else if (role === 'gate') {
          persistGarden(advanceGardenJourney(garden, 'place_bed'));
          onOpenGarden();
        } else if (role === 'bed') {
          Alert.alert(t.homeSceneSleepTitle, t.homeSceneSleepBody, [
            { text: t.domMiniRoomDone, style: 'cancel' },
            {
              text: t.homeSceneSleepAction,
              onPress: () => {
                void restAtBed().then(() => appToast(t.homeSceneSleepStarted, { tone: 'success' }));
              },
            },
          ]);
        }
        // Decor is inert in normal mode: a stray tap must never start building.
        return;
      }

      if (!placed) {
        setSelectedPlacedId(null);
        return;
      }
      if (itemIsBusy(placed)) {
        appToast(t.domMiniRoomItemBusy, { tone: 'warning' });
        return;
      }
      beginMove(placed);
    },
    [
      beginMove,
      building,
      itemIsBusy,
      restAtBed,
      t.domMiniRoomDone,
      t.domMiniRoomItemBusy,
      t.homeSceneSleepAction,
      t.homeSceneSleepBody,
      t.homeSceneSleepStarted,
      t.homeSceneSleepTitle,
      garden,
      persistGarden,
      onOpenGarden,
    ]
  );

  const updateHoverFromHit = useCallback(
    (hit: RoomPointerHit) => {
      if (!heldItemId) return;
      const cell = placementCellFromHit(heldItemId, hit);
      if (cell) setHoverCell(cell);
    },
    [heldItemId, placementCellFromHit]
  );

  const removePlaced = useCallback(
    (existing: RoomPlacedItem) => {
      // A second tap on "remove" must not double-refund the item.
      if (removeBusyRef.current) return;
      const supportedItem = room.placed.find((item) => item.supportId === existing.id);
      if (itemIsBusy(existing) || (supportedItem != null && itemIsBusy(supportedItem))) {
        appToast(t.domMiniRoomItemBusy, { tone: 'warning' });
        return;
      }
      removeBusyRef.current = true;
      void appConfirm({
        title: t.homeSceneRemoveTitle,
        message: t.homeSceneRemoveBody,
        confirmText: t.domMiniRoomRemove,
        cancelText: t.homeSceneCancel,
        destructive: true,
      })
        .then((confirmed) => {
          if (!confirmed) return;
          // Re-read: the room may have changed while the dialog was open.
          const current = room.placed.find((item) => item.id === existing.id);
          if (!current) return;
          applyRoom(removeRoomItem(room, current.id));
          addCrafted(current.itemId, 1);
          if (supportedItem) addCrafted(supportedItem.itemId, 1);
          setSelectedPlacedId(null);
        })
        .finally(() => {
          removeBusyRef.current = false;
        });
    },
    [
      addCrafted,
      applyRoom,
      itemIsBusy,
      room,
      t.homeSceneCancel,
      t.domMiniRoomItemBusy,
      t.domMiniRoomRemove,
      t.homeSceneRemoveBody,
      t.homeSceneRemoveTitle,
    ]
  );

  const liftFromHit = useCallback(
    (hit: RoomPointerHit) => {
      if (!building || heldItemId || !hit.item) return;
      if (itemIsBusy(hit.item)) {
        appToast(t.domMiniRoomItemBusy, { tone: 'warning' });
        return;
      }
      beginMove(hit.item);
    },
    [beginMove, building, heldItemId, itemIsBusy, t.domMiniRoomItemBusy]
  );

  const hasWorkbench = countPlacedItem(room, 'workbench') > 0;
  const hasUsableShell = room.shell !== 'open';
  const hasWorkbenchInInventory = (crafted.workbench ?? 0) > 0;
  const hasYardGate = countPlacedItem(room, 'yard_gate') > 0;
  const hasYardGateInInventory = (crafted.yard_gate ?? 0) > 0;
  const gardenJourney = gardenJourneyStep(garden);
  const selectedPlaced = room.placed.find((item) => item.id === selectedPlacedId) ?? null;

  const beginPlacement = useCallback((id: RoomPlacedItemId) => {
    setMovingId(null);
    setSelectedItem(id);
    setSelectedPlacedId(null);
    setPlaceRotation(0);
    setHoverCell((current) => current ?? { gridX: 2, gridY: 2 });
  }, []);

  const pickFromCatalog = useCallback(
    (id: RoomPlacedItemId) => {
      setSheet(null);
      setBuilding(true);
      beginPlacement(id);
    },
    [beginPlacement]
  );

  const placeCraftedItem = useCallback(
    (id: CraftedItemId) => {
      if (!(id in ROOM_ITEM_DEFS)) return;
      pickFromCatalog(id as RoomPlacedItemId);
    },
    [pickFromCatalog]
  );

  const openCatalogRecipe = useCallback((id: RoomPlacedItemId) => {
    setCatalogRecipeId(id);
    setSheet(id === 'workbench' ? 'bootstrap' : 'recipe');
  }, []);

  const setSurfaceStyle = useCallback(
    (surface: 'floor' | 'wall', style: RoomSurfaceStyle) => {
      if (surface === 'floor') applyRoom({ ...room, floorStyle: style });
      else applyRoom({ ...room, wallStyle: style, shell: 'built' });
    },
    [applyRoom, room]
  );

  const plantInActivePlanter = useCallback(
    (cropId: (typeof GARDEN_CROP_LIST)[number]['id']) => {
      if (!activePlanterId) return;
      if (findPlantAtContainer(garden, 'pot', activePlanterId)) {
        appToast(t.homeScenePlanterOccupied, { tone: 'warning' });
        return;
      }
      const available = gardenSeeds[cropId] ?? 0;
      if (available < 1) {
        appToast(t.homeSceneNoSeeds, { tone: 'warning' });
        return;
      }
      const result = tryPlantSeed(garden, cropId, 'pot', activePlanterId, available);
      if (!result.ok || !consumeGardenSeed(cropId, 1)) {
        appToast(t.homeScenePlantFailed, { tone: 'warning' });
        return;
      }
      persistGarden(result.garden);
      setSheet(null);
      setActivePlanterId(null);
      appToast(t.homeScenePlanted, { tone: 'success' });
    },
    [
      activePlanterId,
      consumeGardenSeed,
      garden,
      gardenSeeds,
      persistGarden,
      t.homeSceneNoSeeds,
      t.homeScenePlantFailed,
      t.homeScenePlanted,
      t.homeScenePlanterOccupied,
    ]
  );

  useEffect(() => {
    if (!hasUsableShell || hasWorkbench || !hasWorkbenchInInventory) return;
    setBuilding(true);
    setSelectedItem('workbench');
    setSelectedPlacedId(null);
    setPlaceRotation(0);
    setHoverCell({ gridX: 2, gridY: 2 });
  }, [hasUsableShell, hasWorkbench, hasWorkbenchInInventory]);

  useEffect(() => {
    if (gardenJourney !== 'place_gate' || hasYardGate || !hasYardGateInInventory) return;
    setBuilding(true);
    setSelectedItem('yard_gate');
    setSelectedPlacedId(null);
    setPlaceRotation(0);
    setHoverCell({ gridX: 2, gridY: 0 });
  }, [gardenJourney, hasYardGate, hasYardGateInInventory]);

  useEffect(() => {
    if (room.shell !== 'open') return;
    setBuilding(true);
    setSelectedItem(null);
    setSelectedPlacedId(null);
  }, [room.shell]);

  useEffect(() => {
    if (selectedPlacedId && !selectedPlaced) setSelectedPlacedId(null);
  }, [selectedPlaced, selectedPlacedId]);

  useEffect(() => {
    if (!hasWorkbench || digitalTraceHintCheckStartedRef.current) return;
    digitalTraceHintCheckStartedRef.current = true;
    let cancelled = false;

    void loadSave()
      .then((save) => {
        if (cancelled) return;
        const completedV2 = save.completedTutorialSteps.includes('freedom');
        const alreadySeen = save.seenContextHints.includes(DIGITAL_TRACE_HINT_ID);
        const tracesAlreadyIntroduced = save.homeJourney.digitalTracesCollected >= 3;
        if (completedV2 && !alreadySeen && !tracesAlreadyIntroduced) {
          setShowDigitalTraceHint(true);
        }
      })
      .catch((error) => {
        console.warn('Digital trace hint load error', error);
      });

    return () => {
      cancelled = true;
    };
  }, [hasWorkbench]);

  const closeDigitalTraceHint = useCallback(() => {
    setShowDigitalTraceHint(false);
    void updateSave((current) => ({
      seenContextHints: current.seenContextHints.includes(DIGITAL_TRACE_HINT_ID)
        ? current.seenContextHints
        : [...current.seenContextHints, DIGITAL_TRACE_HINT_ID],
    })).catch((error) => {
      console.warn('Digital trace hint save error', error);
    });
  }, []);

  const openDigitalTracesOnMap = useCallback(() => {
    closeDigitalTraceHint();
    router.replace('/' as Href);
  }, [closeDigitalTraceHint, router]);

  const ghost = useMemo(() => {
    if (!building || !heldItemId) return null;
    const cell = hoverCell ?? { gridX: 2, gridY: 2 };
    return previewRoomPlacement(room, heldItemId, cell.gridX, cell.gridY, placeRotation, {
      ignoreId: movingId ?? undefined,
    });
  }, [building, heldItemId, hoverCell, movingId, placeRotation, room]);

  const sheetTitle = (): string => {
    if (sheet === 'catalog') return t.homeSceneItemsTitle;
    if (sheet === 'acquisition') return t.homeSceneWhereToGet;
    if (sheet === 'surfaces') return t.homeSceneSurfacesTitle;
    if (sheet === 'planter') return t.homeScenePlanterTitle;
    if (sheet === 'perfume') return t.domPerfumeExtractTitle;
    if (sheet === 'compost') return t.domGardenCompostTitle;
    return t.craftAtWorkbenchTitle;
  };

  const bottomInset = Math.max(insets.bottom, 12);

  return (
    <View
      style={styles.root}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        if (width <= 0 || height <= 0) return;
        setStageSize((current) =>
          Math.abs(current.width - width) < 1 && Math.abs(current.height - height) < 1
            ? current
            : { width, height }
        );
      }}
    >
      <DomRoomStage
        ref={stageRef}
        room={room}
        highlightCell={building ? hoverCell : null}
        selectedPlacedId={building ? selectedPlacedId : null}
        hiddenPlacedId={movingId}
        ghost={ghost}
        width={stageSize.width}
        height={stageSize.height}
        placing={placing}
        canLift={false}
        interactive={sheet == null && !showDigitalTraceHint}
        cameraStore={cameraStore}
        onHover={updateHoverFromHit}
        onPlace={tryPlaceAt}
        onTap={handleTapAt}
        onLongPress={liftFromHit}
      />

      <View
        style={[styles.guideLayer, { top: Math.max(insets.top, 10) + 52 }]}
        pointerEvents="box-none"
      >
        {room.shell === 'open' ? (
          <View style={styles.guide}>
            <Text style={styles.guideTitle}>{t.homeSceneShellOpenTitle}</Text>
            <Text style={styles.guideBody}>{t.homeSceneShellOpenBody}</Text>
            <Pressable style={styles.guideButton} onPress={() => setSheet('surfaces')}>
              <Text style={styles.guideButtonText}>{t.homeSceneSurfacesTitle}</Text>
            </Pressable>
          </View>
        ) : !hasWorkbench ? (
          <View style={styles.guide}>
            <Text style={styles.guideTitle}>
              {hasWorkbenchInInventory
                ? `2 / 2 · ${t.domMiniRoomTapToPlace}`
                : `1 / 2 · ${t.craftNeedWorkbench}`}
            </Text>
            <Text style={styles.guideBody}>
              {hasWorkbenchInInventory ? t.domMiniRoomTapToPlace : t.craftNeedWorkbenchHint}
            </Text>
            {!hasWorkbenchInInventory ? (
              <Pressable style={styles.guideButton} onPress={() => setSheet('bootstrap')}>
                <Text style={styles.guideButtonText}>{t.craftButton}</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>

      {sheet != null ? null : (
      <View style={[styles.bottomLayer, { paddingBottom: bottomInset }]} pointerEvents="box-none">
        {building && heldItemId ? (
          <View style={styles.contextRow}>
            <Text style={styles.contextHint} numberOfLines={1}>
              {t.homeSceneDropHint}
            </Text>
            <Pressable
              style={styles.contextButton}
              onPress={() =>
                setPlaceRotation((rotation) => ((rotation + 1) % 4) as RoomItemRotation)
              }
              accessibilityLabel={t.domMiniRoomRotate}
            >
              <Text style={styles.contextButtonText}>↻ 90°</Text>
            </Pressable>
            <Pressable
              style={[styles.contextButton, styles.contextButtonMuted]}
              onPress={cancelHeldItem}
            >
              <Text style={styles.contextButtonText}>{t.homeSceneCancel}</Text>
            </Pressable>
            {movingItem ? (
              <Pressable
                style={[styles.contextButton, styles.contextButtonDanger]}
                onPress={() => removePlaced(movingItem)}
              >
                <Text style={styles.contextButtonText}>{t.domMiniRoomRemove}</Text>
              </Pressable>
            ) : null}
          </View>
        ) : building ? (
          <Text style={styles.modeHint}>{t.homeSceneBuildHint}</Text>
        ) : hasWorkbench ? (
          <Text style={styles.modeHint}>{t.domMiniRoomTapWorkbench}</Text>
        ) : null}

        <View style={styles.bar}>
          {building ? (
            <>
              <Pressable style={styles.barButton} onPress={() => setSheet('catalog')}>
                <Text style={styles.barButtonText}>＋ {t.domMiniRoomItems}</Text>
              </Pressable>
              <Pressable style={styles.barButton} onPress={() => setSheet('surfaces')}>
                <Text style={styles.barButtonText}>🎨</Text>
              </Pressable>
              <Pressable
                style={[styles.barButton, !canUndo && styles.barButtonDisabled]}
                onPress={undoRoom}
                disabled={!canUndo}
                accessibilityLabel={t.homeSceneUndo}
              >
                <Text style={styles.barButtonText}>↶</Text>
              </Pressable>
              <Pressable
                style={[styles.barButton, !canRedo && styles.barButtonDisabled]}
                onPress={redoRoom}
                disabled={!canRedo}
                accessibilityLabel={t.homeSceneRedo}
              >
                <Text style={styles.barButtonText}>↷</Text>
              </Pressable>
              <Pressable
                style={styles.barButton}
                onPress={() => stageRef.current?.resetView()}
                accessibilityLabel={t.domMiniRoomResetView}
              >
                <Text style={styles.barButtonText}>⌂</Text>
              </Pressable>
              <Pressable
                style={[styles.barButton, styles.barButtonPrimary]}
                onPress={() => {
                  cancelHeldItem();
                  setSelectedPlacedId(null);
                  setBuilding(false);
                }}
              >
                <Text style={styles.barButtonText}>✓ {t.domMiniRoomDone}</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Pressable
                style={[styles.barButton, styles.barButtonPrimary]}
                onPress={() => setBuilding(true)}
              >
                <Text style={styles.barButtonText}>🔨 {t.domMiniRoomEdit}</Text>
              </Pressable>
              {gardenAvailable ? (
                <Pressable
                  style={styles.barButton}
                  onPress={onOpenGarden}
                  accessibilityLabel={t.domTabGarden}
                >
                  <Text style={styles.barButtonText}>🌿</Text>
                </Pressable>
              ) : null}
              <Pressable
                style={styles.barButton}
                onPress={onOpenQuests}
                accessibilityLabel={t.domTabQuests}
              >
                <Text style={styles.barButtonText}>📋</Text>
              </Pressable>
              <Pressable
                style={styles.barButton}
                onPress={() => stageRef.current?.resetView()}
                accessibilityLabel={t.domMiniRoomResetView}
              >
                <Text style={styles.barButtonText}>⌂</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
      )}

      <EvaContextHint
        visible={showDigitalTraceHint}
        title={t.digitalTraceHintTitle}
        body={t.digitalTraceHintBody}
        cta={t.digitalTraceHintCta}
        onClose={closeDigitalTraceHint}
        onCta={openDigitalTracesOnMap}
      />

      <HomeSceneSheet
        visible={sheet != null}
        title={sheetTitle()}
        closeLabel={t.domMiniRoomDone}
        onClose={() => setSheet(null)}
        maxHeightRatio={0.3}
        heightRatio={0.3}
      >
        {sheet === 'catalog' ? (
          <HomeSceneItemCatalog
            t={t}
            lang={lang}
            availableItemIds={availableCatalogItems}
            ownedCount={(id) => crafted[id] ?? 0}
            placedCount={(id) => countPlacedItem(room, id)}
            onPick={pickFromCatalog}
            onOpenAcquisition={() => setSheet('acquisition')}
          />
        ) : null}
        {sheet === 'acquisition' ? (
          <DomItemAcquisitionPanel
            lang={lang}
            hasWorkbench={hasWorkbench}
            ownedCount={(id) => crafted[id] ?? 0}
            placedCount={(id) => countPlacedItem(room, id)}
            onPlace={pickFromCatalog}
            onCraft={openCatalogRecipe}
            availableItemIds={availableCatalogItems}
          />
        ) : null}
        {sheet === 'surfaces' ? (
          <ScrollView showsVerticalScrollIndicator={false} nestedScrollEnabled>
            <Text style={styles.sheetLabel}>{t.domMiniRoomFloor}</Text>
            <View style={styles.styleRow}>
              {ROOM_SURFACE_STYLES.map((style) => (
                <Pressable
                  key={`floor-${style}`}
                  style={[styles.styleChip, room.floorStyle === style && styles.styleChipActive]}
                  onPress={() => setSurfaceStyle('floor', style)}
                >
                  <Text style={styles.styleChipText}>{surfaceLabel(t, style)}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.sheetLabel}>{t.domMiniRoomWall}</Text>
            <View style={styles.styleRow}>
              {ROOM_SURFACE_STYLES.map((style) => (
                <Pressable
                  key={`wall-${style}`}
                  style={[styles.styleChip, room.wallStyle === style && styles.styleChipActive]}
                  onPress={() => setSurfaceStyle('wall', style)}
                >
                  <Text style={styles.styleChipText}>{surfaceLabel(t, style)}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.sheetHint}>{t.domMiniRoomWallDecorHint}</Text>
          </ScrollView>
        ) : null}
        {sheet === 'bootstrap' ? (
          <DomWorkbenchCraftPanel
            t={t}
            lang={lang}
            recipeIds={['workbench']}
            compact
            onCrafted={placeCraftedItem}
          />
        ) : null}
        {sheet === 'recipe' ? (
          <DomWorkbenchCraftPanel
            t={t}
            lang={lang}
            recipeIds={[catalogRecipeId]}
            compact
            onCrafted={placeCraftedItem}
          />
        ) : null}
        {sheet === 'workbench' ? (
          <DomWorkbenchCraftPanel t={t} lang={lang} compact onCrafted={placeCraftedItem} />
        ) : null}
        {sheet === 'perfume' ? <DomPerfumeExtractionPanel t={t} lang={lang} /> : null}
        {sheet === 'compost' ? <DomCompostStationPanel t={t} /> : null}
        {sheet === 'planter' ? (
          <View style={styles.planterPanel}>
            {activePlanterId && findPlantAtContainer(garden, 'pot', activePlanterId) ? (
              <Text style={styles.sheetHint}>{t.homeScenePlanterOccupied}</Text>
            ) : (
              GARDEN_CROP_LIST.map((crop) => {
                const count = gardenSeeds[crop.id] ?? 0;
                return (
                  <Pressable
                    key={crop.id}
                    style={[styles.planterSeed, count < 1 && styles.planterSeedEmpty]}
                    onPress={() => plantInActivePlanter(crop.id)}
                  >
                    <Text style={styles.planterSeedEmoji}>{crop.emoji}</Text>
                    <Text style={styles.planterSeedLabel}>
                      {crop.label[lang] ?? crop.label.en}
                    </Text>
                    <Text style={styles.planterSeedCount}>×{count}</Text>
                  </Pressable>
                );
              })
            )}
          </View>
        ) : null}
      </HomeSceneSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#18221c' },
  guideLayer: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 5,
  },
  guide: {
    padding: 11,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(232, 201, 122, 0.42)',
    backgroundColor: 'rgba(14, 20, 13, 0.88)',
  },
  guideTitle: { color: '#e8c97a', fontSize: 13, fontWeight: '800', marginBottom: 3 },
  guideBody: { color: 'rgba(255,255,255,0.66)', fontSize: 11, lineHeight: 16 },
  guideButton: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#5f6f3d',
  },
  guideButtonText: { color: '#f4f1dc', fontSize: 12, fontWeight: '700' },
  bottomLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 12,
    gap: 8,
    zIndex: 5,
  },
  modeHint: {
    alignSelf: 'center',
    color: 'rgba(200, 239, 208, 0.9)',
    fontSize: 11,
    fontWeight: '600',
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowRadius: 6,
  },
  contextRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  contextHint: {
    flex: 1,
    color: 'rgba(200, 239, 208, 0.85)',
    fontSize: 10,
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowRadius: 5,
  },
  contextButton: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(90,173,106,0.5)',
    backgroundColor: 'rgba(12, 20, 13, 0.9)',
  },
  contextButtonMuted: { borderColor: 'rgba(255,255,255,0.22)' },
  contextButtonDanger: {
    borderColor: 'rgba(201,105,94,0.6)',
    backgroundColor: 'rgba(46, 18, 16, 0.9)',
  },
  contextButtonText: { color: '#e8f5ea', fontSize: 12, fontWeight: '700' },
  bar: { flexDirection: 'row', gap: 7 },
  barButton: {
    minHeight: 44,
    paddingHorizontal: 13,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(96, 180, 116, 0.4)',
    backgroundColor: 'rgba(10, 17, 11, 0.88)',
  },
  barButtonPrimary: {
    flex: 1,
    borderColor: 'rgba(120, 220, 150, 0.62)',
    backgroundColor: 'rgba(45, 106, 63, 0.9)',
  },
  barButtonDisabled: { opacity: 0.35 },
  barButtonText: { color: '#e8f5ea', fontSize: 13, fontWeight: '700' },
  sheetLabel: {
    color: 'rgba(232,245,234,0.62)',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 7,
    marginTop: 4,
  },
  sheetHint: { color: 'rgba(232,245,234,0.6)', fontSize: 12, lineHeight: 18, marginTop: 8 },
  styleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  styleChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  styleChipActive: {
    borderColor: 'rgba(120,220,150,0.75)',
    backgroundColor: 'rgba(90,173,106,0.22)',
  },
  styleChipText: { color: '#dceee0', fontSize: 12 },
  planterPanel: { flexDirection: 'row', gap: 10, paddingVertical: 8 },
  planterSeed: {
    flex: 1,
    minHeight: 92,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(90,173,106,0.48)',
    backgroundColor: 'rgba(90,173,106,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  planterSeedEmpty: { opacity: 0.42 },
  planterSeedEmoji: { fontSize: 24 },
  planterSeedLabel: { color: '#e8f5ea', fontSize: 11, marginTop: 4, textAlign: 'center' },
  planterSeedCount: { color: '#e8c97a', fontSize: 12, fontWeight: '700', marginTop: 3 },
});
