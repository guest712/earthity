import React from 'react';
import { Image, Text, View } from 'react-native';
import { Circle, Marker } from 'react-native-maps';

import { CREATURES } from '../../features/creatures/creature.constants';
import {
  BIO_SPOTS,
  BIO_PICKUP_AMOUNT,
  FEED_PICKUP_AMOUNT,
  FEED_SPOTS,
  MAX_BIO,
  MAX_FEED,
  MAX_TRASH_PER_TYPE,
  MAX_WATER,
  RESOURCE_INTERACTION_DISTANCE,
  TRASH_PICKUP_AMOUNT,
  TRASH_SPOTS,
  WATER_SPOTS,
} from '../../features/resources/resource.constants';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import { appToast } from '../../lib/ui/appAlert';
import { getCreatureInteractionRadiusMeters } from '../../lib/shared/game-engine';
import { getDistance } from '../../lib/shared/game-utils';
import { CLEANUP_SPOT_PLACE_MAX_DISTANCE_M } from '../../features/cleanupSpots/cleanupSpot.constants';
import type { CleanupSpot, CleanupSpotKind, MapLatLng } from '../../features/cleanupSpots/cleanupSpot.types';
import type { Creature, DailyQuestKind, SpawnedCreature } from '../../lib/shared/types';

import { displayRewardMultiplier } from '../../features/cleanupSpots/cleanupReward';
import {
  footprintRadiusMeters,
  type CleanupFootprint,
} from '../../features/cleanupSpots/cleanupFootprint';
import { MAP_3D_OVERLAY_ENABLED } from '../../lib/dev/map3dRuntime';
import { mapLayerVisibilityForLatitudeDelta } from '../../lib/map/mapCameraConstants';
import { MAP_LAYER_Z_INDEX } from '../../lib/map/mapMarker.constants';
import CreatureMapMarker from '../map/CreatureMapMarker';
import CleanupSpotMapMarker from './CleanupSpotMapMarker';
import TutorialTrashMapMarker from '../tutorial/TutorialTrashMapMarker';
import TutorialFeedMapMarker from '../tutorial/TutorialFeedMapMarker';
import WhiteFoxStoryMarker from '../story/WhiteFoxStoryMarker';
import StoryPartMapMarker from '../story/StoryPartMapMarker';
import TrashElementalMapMarker from '../story/TrashElementalMapMarker';

type TrashKind = 'plastic' | 'glass' | 'paper' | 'bio';

export type HomeMapLayerProps = {
  t: LocaleStrings;
  location: { latitude: number; longitude: number } | null;
  /** Current viewport scale, used only to progressively hide low-priority layers. */
  mapLatitudeDelta?: number | null;
  /** 0 = player/base map, 1 = gameplay markers, 2 = creatures/story/ambient. */
  mapRenderPhase?: 0 | 1 | 2;
  activeSpawns: SpawnedCreature[];
  selectedSpawn: SpawnedCreature | null;
  resourceDistanceBypass: boolean;
  creatureCareDistanceBypass: boolean;
  resourcesWater: number;
  feedCount: number;
  plastic: number;
  glass: number;
  paper: number;
  bio: number;
  isResourceSpotActive: (spotId: string) => boolean;
  despawnResourceSpot: (spotId: string, respawnMs?: number) => void;
  isActionCoolingDown: (kind: 'creature' | 'water' | 'feed' | 'trash' | 'bio') => boolean;
  incrementDaily: (kind: DailyQuestKind, amount?: number) => void;
  refillWaterInv: () => void;
  addFeedInv: (n: number) => void;
  addTrashInv: (kind: TrashKind, n: number) => void;
  /** Returns false when the digital activity is blocked by empty energy. */
  consumeDigitalTraceEnergy: () => boolean;
  onCreatureSpawnPress: (creature: Creature, spawn: SpawnedCreature) => void;
  cleanupSpots: CleanupSpot[];
  selectedCleanupSpotId: string | null;
  onCleanupSpotPress: (spot: CleanupSpot) => void;
  cleanupPlacementMode: boolean;
  cleanupDraftCoordinate: MapLatLng | null;
  cleanupDraftKind?: CleanupSpotKind;
  cleanupFootprints?: CleanupFootprint[];
  /** Spawn ids with GLB in `MapARScene` (3D tilt only) — hide 2D sprite, keep tap hitbox. */
  arCreatureSpawnIds?: readonly string[];
  tutorialMapHandlers?: {
    shouldAllowCreaturePress?: (spawnId: string) => boolean;
    shouldBlockNonTutorialMapInteractions: boolean;
    allowFeedSpotsOnly?: boolean;
    showTutorialTrash: boolean;
    tutorialTrashCoordinate: { latitude: number; longitude: number } | null;
    onTutorialTrashPress: () => void;
    showTutorialFeed?: boolean;
    tutorialFeedCoordinate: { latitude: number; longitude: number } | null;
    onTutorialFeedPress?: () => void;
    onCreatureMarkerPress?: (spawnId: string) => void;
  } | null;
  storyQuestLayer?: {
    storyMarkers: {
      spawn: SpawnedCreature;
      image: unknown;
      variant?: 'white_fox_glow';
      onPress: () => void;
    }[];
    partPickups: { partId: string; latitude: number; longitude: number }[];
    onStoryPartPress: (partId: string) => void;
    firstAnomaly?: {
      latitude: number;
      longitude: number;
      onPress: () => void;
    } | null;
  } | null;
};

export default function HomeMapLayer(props: HomeMapLayerProps) {
  const {
    t,
    location,
    mapLatitudeDelta,
    mapRenderPhase = 2,
    activeSpawns,
    selectedSpawn,
    resourceDistanceBypass,
    creatureCareDistanceBypass,
    resourcesWater,
    feedCount,
    plastic,
    glass,
    paper,
    bio,
    isResourceSpotActive,
    despawnResourceSpot,
    isActionCoolingDown,
    incrementDaily,
    refillWaterInv,
    addFeedInv,
    addTrashInv,
    consumeDigitalTraceEnergy,
    onCreatureSpawnPress,
    cleanupSpots,
    selectedCleanupSpotId,
    onCleanupSpotPress,
    cleanupPlacementMode,
    cleanupDraftCoordinate,
    cleanupDraftKind = 'trash',
    cleanupFootprints = [],
    arCreatureSpawnIds = [],
    tutorialMapHandlers = null,
    storyQuestLayer = null,
  } = props;

  const lat0 = location?.latitude ?? 0;
  const lng0 = location?.longitude ?? 0;
  const blockExtraMapInteractions = tutorialMapHandlers?.shouldBlockNonTutorialMapInteractions ?? false;
  const allowFeedSpotsOnly = tutorialMapHandlers?.allowFeedSpotsOnly ?? false;
  const blockNonFeedResources = blockExtraMapInteractions && !allowFeedSpotsOnly;
  const showGameplayLayers = mapRenderPhase >= 1;
  const showRichLayers = mapRenderPhase >= 2;
  const layerVisibility = mapLayerVisibilityForLatitudeDelta(mapLatitudeDelta);
  const showCreatures =
    showRichLayers &&
    (layerVisibility.creatures || selectedSpawn != null || blockExtraMapInteractions);
  const showResources =
    showGameplayLayers &&
    ((layerVisibility.resources && !cleanupPlacementMode) || allowFeedSpotsOnly);

  const dimOtherMarkers = selectedSpawn != null;

  return (
    <>
      {showGameplayLayers && cleanupPlacementMode && location ? (
        <Circle
          center={{ latitude: location.latitude, longitude: location.longitude }}
          radius={CLEANUP_SPOT_PLACE_MAX_DISTANCE_M}
          strokeWidth={2}
          strokeColor="rgba(90, 200, 120, 0.85)"
          fillColor="rgba(90, 173, 106, 0.12)"
          zIndex={MAP_LAYER_Z_INDEX.selected - 1}
        />
      ) : null}

      {showGameplayLayers ? cleanupFootprints.map((footprint) => {
        const now = Date.now();
        if (footprint.expiresAt <= now) return null;
        const ttlMs = footprint.expiresAt - now;
        const fade = Math.min(1, Math.max(0.18, ttlMs / (48 * 60 * 60 * 1000)));
        const radius = footprintRadiusMeters(footprint.rewardTier);
        const stroke =
          footprint.rewardTier === 'epic'
            ? `rgba(90, 220, 140, ${0.55 * fade})`
            : footprint.rewardTier === 'rare'
              ? `rgba(90, 200, 120, ${0.5 * fade})`
              : `rgba(90, 173, 106, ${0.45 * fade})`;
        const fill =
          footprint.rewardTier === 'epic'
            ? `rgba(90, 220, 140, ${0.16 * fade})`
            : footprint.rewardTier === 'rare'
              ? `rgba(90, 200, 120, ${0.14 * fade})`
              : `rgba(90, 173, 106, ${0.12 * fade})`;

        return (
          <Circle
            key={footprint.id}
            center={{ latitude: footprint.latitude, longitude: footprint.longitude }}
            radius={radius}
            strokeWidth={2}
            strokeColor={stroke}
            fillColor={fill}
            zIndex={MAP_LAYER_Z_INDEX.footprint}
          />
        );
      }) : null}

      {showGameplayLayers && cleanupDraftCoordinate ? (
        <CleanupSpotMapMarker
          coordinate={cleanupDraftCoordinate}
          draft
          draftKind={cleanupDraftKind}
          zIndex={MAP_LAYER_Z_INDEX.selected}
        />
      ) : null}

      {showGameplayLayers ? cleanupSpots.map((spot) => {
        if (blockNonFeedResources) return null;
        const selected = selectedCleanupSpotId === spot.id;
        const multLabel = displayRewardMultiplier(spot.rewardMultiplier);
        const epicTitle =
          spot.rewardTier === 'epic'
            ? t.cleanupSpotEpicQuest.replace('{mult}', String(multLabel))
            : undefined;

        return (
          <CleanupSpotMapMarker
            key={`cleanup-${spot.id}`}
            coordinate={{ latitude: spot.latitude, longitude: spot.longitude }}
            spot={spot}
            selected={selected}
            zIndex={
              selected
                ? MAP_LAYER_Z_INDEX.selected
                : MAP_LAYER_Z_INDEX.cleanup + (spot.rewardTier === 'epic' ? 1 : 0)
            }
            title={epicTitle}
            epicLabel={epicTitle}
            onPress={(e) => {
              if (cleanupPlacementMode) {
                e.stopPropagation?.();
                return;
              }
              onCleanupSpotPress(spot);
            }}
          />
        );
      }) : null}


      {showRichLayers ? storyQuestLayer?.storyMarkers.map((marker) => {
        const creature = CREATURES.find(
          (item) => item.id === marker.spawn.creatureId
        );
        const markerImage = creature?.markerImage ?? marker.image;
        return marker.variant === 'white_fox_glow' ? (
          <WhiteFoxStoryMarker
            key={marker.spawn.spawnId}
            coordinate={{
              latitude: marker.spawn.latitude,
              longitude: marker.spawn.longitude,
            }}
            image={markerImage as never}
            onPress={marker.onPress}
            zIndex={MAP_LAYER_Z_INDEX.story}
          />
        ) : (
          <CreatureMapMarker
            key={marker.spawn.spawnId}
            coordinate={{
              latitude: marker.spawn.latitude,
              longitude: marker.spawn.longitude,
            }}
            image={markerImage as never}
            onPress={marker.onPress}
            zIndex={MAP_LAYER_Z_INDEX.story}
          />
        );
      }) : null}

      {showRichLayers ? storyQuestLayer?.partPickups.map((part) => (
        <StoryPartMapMarker
          key={part.partId}
          coordinate={{ latitude: part.latitude, longitude: part.longitude }}
          onPress={() => storyQuestLayer.onStoryPartPress(part.partId)}
          zIndex={MAP_LAYER_Z_INDEX.story}
        />
      )) : null}

      {showRichLayers && storyQuestLayer?.firstAnomaly ? (
        <TrashElementalMapMarker
          coordinate={{
            latitude: storyQuestLayer.firstAnomaly.latitude,
            longitude: storyQuestLayer.firstAnomaly.longitude,
          }}
          onPress={storyQuestLayer.firstAnomaly.onPress}
          zIndex={MAP_LAYER_Z_INDEX.story + 1}
        />
      ) : null}

      {/* Outdoor map quests: cleanup_spots only (ghost static quests removed). */}
      {activeSpawns.map((spawn) => {
        if (!showCreatures) return null;
        const creature = CREATURES.find((c) => c.id === spawn.creatureId);
        if (!creature) return null;

        const interactRadiusM = getCreatureInteractionRadiusMeters(creature);

        const dist = location
          ? getDistance(location.latitude, location.longitude, spawn.latitude, spawn.longitude)
          : 999;

        const isClose = creatureCareDistanceBypass || dist <= interactRadiusM;

        const useArMarker =
          MAP_3D_OVERLAY_ENABLED && arCreatureSpawnIds.includes(spawn.spawnId);

        return (
          <React.Fragment key={spawn.spawnId}>
            {selectedSpawn?.spawnId === spawn.spawnId && (
              <Circle
                center={{
                  latitude: spawn.latitude,
                  longitude: spawn.longitude,
                }}
                radius={interactRadiusM}
                strokeWidth={2}
                strokeColor={
                  isClose ? 'rgba(90,200,120,0.9)' : 'rgba(90,173,106,0.5)'
                }
                fillColor={isClose ? 'rgba(90,200,120,0.25)' : 'rgba(90,173,106,0.1)'}
                zIndex={MAP_LAYER_Z_INDEX.creature - 1}
              />
            )}

            <CreatureMapMarker
              coordinate={{
                latitude: spawn.latitude,
                longitude: spawn.longitude,
              }}
              image={creature.markerImage ?? creature.image}
              hitboxOnly={useArMarker}
              dimmed={dimOtherMarkers && selectedSpawn?.spawnId !== spawn.spawnId}
              zIndex={
                selectedSpawn?.spawnId === spawn.spawnId
                  ? MAP_LAYER_Z_INDEX.selected
                  : MAP_LAYER_Z_INDEX.creature
              }
              onPress={() => onCreatureSpawnPress(creature, spawn)}
            />
          </React.Fragment>
        );
      })}

      {WATER_SPOTS.map((spot, i) => {
        if (!showResources || blockNonFeedResources || !isResourceSpotActive(spot.id)) return null;
        return (
          <Marker
            key={spot.id}
            coordinate={{
              latitude: lat0 + Math.cos(i * 2.1) * 0.005,
              longitude: lng0 + Math.sin(i * 2.1) * 0.005,
            }}
            zIndex={MAP_LAYER_Z_INDEX.resource}
            onPress={() => {
              if (isActionCoolingDown('water')) return;
              const spotLat = lat0 + Math.cos(i * 2.1) * 0.005;
              const spotLng = lng0 + Math.sin(i * 2.1) * 0.005;

              const dist = location
                ? getDistance(location.latitude, location.longitude, spotLat, spotLng)
                : 999;

              if (!resourceDistanceBypass && dist > RESOURCE_INTERACTION_DISTANCE) {
                appToast(t.alertTooFarWater);
                return;
              }

              if (resourcesWater >= MAX_WATER) {
                appToast(t.alertWaterFull);
                return;
              }

              refillWaterInv();
              despawnResourceSpot(spot.id);
              appToast(t.alertWaterRefilled);
            }}
          >
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 28 }}>💧</Text>
            </View>
          </Marker>
        );
      })}

      {FEED_SPOTS.map((spot, i) => {
        if (tutorialMapHandlers?.showTutorialFeed) return null;
        if (!showResources || blockNonFeedResources || !isResourceSpotActive(spot.id)) return null;
        return (
          <Marker
            key={spot.id}
            coordinate={{
              latitude: lat0 + Math.cos(i * 1.7) * 0.004,
              longitude: lng0 + Math.sin(i * 1.7) * 0.004,
            }}
            zIndex={MAP_LAYER_Z_INDEX.resource}
            onPress={() => {
              if (isActionCoolingDown('feed')) return;
              const spotLat = lat0 + Math.cos(i * 1.7) * 0.004;
              const spotLng = lng0 + Math.sin(i * 1.7) * 0.004;

              const dist = location
                ? getDistance(location.latitude, location.longitude, spotLat, spotLng)
                : 999;

              if (!resourceDistanceBypass && dist > RESOURCE_INTERACTION_DISTANCE) {
                appToast(t.alertTooFarFeed);
                return;
              }

              if (feedCount >= MAX_FEED) {
                appToast(t.alertFeedFull);
                return;
              }

              addFeedInv(FEED_PICKUP_AMOUNT);
              incrementDaily('collect_feed', FEED_PICKUP_AMOUNT);
              despawnResourceSpot(spot.id);
              appToast(t.alertFeedCollected);
            }}
          >
            <View style={{ alignItems: 'center' }}>
              <Image
                source={require('../../assets/images/items/feed.png')}
                style={{ width: 32, height: 32 }}
                resizeMode="contain"
              />
            </View>
          </Marker>
        );
      })}

      {TRASH_SPOTS.map((spot, i) => {
        if (!showResources || blockNonFeedResources || !isResourceSpotActive(spot.id)) return null;
        return (
          <Marker
            key={spot.id}
            coordinate={{
              latitude: lat0 + Math.cos(i * 1.3) * 0.004,
              longitude: lng0 + Math.sin(i * 1.3) * 0.004,
            }}
            zIndex={MAP_LAYER_Z_INDEX.resource}
            onPress={() => {
              if (isActionCoolingDown('trash')) return;
              const spotLat = lat0 + Math.cos(i * 1.3) * 0.004;
              const spotLng = lng0 + Math.sin(i * 1.3) * 0.004;

              const dist = location
                ? getDistance(location.latitude, location.longitude, spotLat, spotLng)
                : 999;

              if (!resourceDistanceBypass && dist > RESOURCE_INTERACTION_DISTANCE) {
                appToast(t.alertTooFarTrash);
                return;
              }

              const currentAmount =
                spot.type === 'plastic' ? plastic : spot.type === 'glass' ? glass : paper;
              if (currentAmount >= MAX_TRASH_PER_TYPE) {
                appToast(t.alertTrashFull);
                return;
              }
              if (!consumeDigitalTraceEnergy()) return;

              addTrashInv(spot.type as TrashKind, TRASH_PICKUP_AMOUNT);

              incrementDaily('collect_trash', 1);
              despawnResourceSpot(spot.id);
            }}
          >
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 21,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(84, 210, 184, 0.18)',
                borderWidth: 1,
                borderColor: 'rgba(115, 239, 216, 0.72)',
              }}
            >
              <Image
                source={
                  spot.type === 'plastic'
                    ? require('../../assets/images/items/plastictrash.png')
                    : spot.type === 'glass'
                      ? require('../../assets/images/items/glasstrash.png')
                      : spot.type === 'paper'
                        ? require('../../assets/images/items/papertrash.png')
                        : ''
                }
                style={{ width: 27, height: 27, opacity: 0.86 }}
                resizeMode="contain"
              />
            </View>
          </Marker>
        );
      })}

      {BIO_SPOTS.map((spot, i) => {
        if (!showResources || blockNonFeedResources || !isResourceSpotActive(spot.id)) return null;
        return (
          <Marker
            key={spot.id}
            coordinate={{
              latitude: lat0 + Math.cos(i * 2.6) * 0.006,
              longitude: lng0 + Math.sin(i * 2.6) * 0.006,
            }}
            zIndex={MAP_LAYER_Z_INDEX.resource}
            onPress={() => {
              if (isActionCoolingDown('bio')) return;
              const spotLat = lat0 + Math.cos(i * 2.6) * 0.006;
              const spotLng = lng0 + Math.sin(i * 2.6) * 0.006;

              const dist = location
                ? getDistance(location.latitude, location.longitude, spotLat, spotLng)
                : 999;

              if (!resourceDistanceBypass && dist > RESOURCE_INTERACTION_DISTANCE) {
                appToast(t.alertTooFarBio);
                return;
              }

              if (bio >= MAX_BIO) {
                appToast(t.alertBioFull);
                return;
              }

              if (!consumeDigitalTraceEnergy()) return;

              addTrashInv('bio', BIO_PICKUP_AMOUNT);
              incrementDaily('collect_trash', 1);
              despawnResourceSpot(spot.id);
            }}
          >
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 21,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(84, 210, 184, 0.18)',
                borderWidth: 1,
                borderColor: 'rgba(115, 239, 216, 0.72)',
              }}
            >
              <Image
                source={require('../../assets/images/items/bio.png')}
                style={{ width: 27, height: 27, opacity: 0.86 }}
                resizeMode="contain"
              />
            </View>
          </Marker>
        );
      })}

      {showGameplayLayers &&
      tutorialMapHandlers?.showTutorialTrash &&
      tutorialMapHandlers.tutorialTrashCoordinate ? (
        <TutorialTrashMapMarker
          coordinate={tutorialMapHandlers.tutorialTrashCoordinate}
          onPress={() => tutorialMapHandlers.onTutorialTrashPress()}
        />
      ) : null}

      {showGameplayLayers &&
      tutorialMapHandlers?.showTutorialFeed &&
      tutorialMapHandlers.tutorialFeedCoordinate ? (
        <TutorialFeedMapMarker
          coordinate={tutorialMapHandlers.tutorialFeedCoordinate}
          onPress={() => {
            const coord = tutorialMapHandlers.tutorialFeedCoordinate!;
            const dist = location
              ? getDistance(location.latitude, location.longitude, coord.latitude, coord.longitude)
              : 999;

            if (!resourceDistanceBypass && dist > RESOURCE_INTERACTION_DISTANCE) {
              appToast(t.alertTooFarFeed);
              return;
            }

            if (feedCount >= MAX_FEED) {
              appToast(t.alertFeedFull);
              return;
            }

            if (!tutorialMapHandlers.onTutorialFeedPress) return;
            tutorialMapHandlers.onTutorialFeedPress();
          }}
        />
      ) : null}
    </>
  );
}
