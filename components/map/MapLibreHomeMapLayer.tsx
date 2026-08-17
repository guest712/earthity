import {
  GeoJSONSource,
  Layer,
  Marker,
} from '@maplibre/maplibre-react-native';
import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';

import { CLEANUP_SPOT_PLACE_MAX_DISTANCE_M } from '../../features/cleanupSpots/cleanupSpot.constants';
import { displayRewardMultiplier } from '../../features/cleanupSpots/cleanupReward';
import { footprintRadiusMeters } from '../../features/cleanupSpots/cleanupFootprint';
import { CREATURES } from '../../features/creatures/creature.constants';
import { E_PARTS_ITEM } from '../../features/items/questItems.constants';
import {
  BIO_PICKUP_AMOUNT,
  BIO_SPOTS,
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
import { appToast } from '../../lib/ui/appAlert';
import { getCreatureInteractionRadiusMeters } from '../../lib/shared/game-engine';
import { getDistance } from '../../lib/shared/game-utils';
import { mapLayerVisibilityForZoom } from '../../lib/map/mapCameraConstants';
import type { HomeMapLayerProps } from '../home/HomeMapLayer';
import { cleanupSpotMarkerEmoji } from '../home/CleanupSpotMapMarker';
import { getCleanupSpotMarkerStyle } from '../home/cleanupSpotMarkerStyle';

type Props = HomeMapLayerProps & {
  userAvatarSource: ImageSourcePropType;
  userAvatarId: string;
  hideUserMarker?: boolean;
  mapZoom?: number;
  /** Hidden behind a full-screen scene: keep marker animations stopped. */
  isObscured?: boolean;
};

type Coordinate = { latitude: number; longitude: number };

function safeId(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '_');
}

function circlePolygon(center: Coordinate, radiusMeters: number): GeoJSON.Feature<GeoJSON.Polygon> {
  const coordinates: [number, number][] = [];
  const latitudeRadians = (center.latitude * Math.PI) / 180;
  const latScale = 1 / 111_320;
  const lngScale = 1 / Math.max(1, 111_320 * Math.cos(latitudeRadians));
  for (let i = 0; i <= 40; i += 1) {
    const angle = (i / 40) * Math.PI * 2;
    coordinates.push([
      center.longitude + Math.cos(angle) * radiusMeters * lngScale,
      center.latitude + Math.sin(angle) * radiusMeters * latScale,
    ]);
  }
  return {
    type: 'Feature',
    properties: {},
    geometry: { type: 'Polygon', coordinates: [coordinates] },
  };
}

function MapCircle({
  id,
  center,
  radius,
  fillColor,
  strokeColor,
  strokeWidth = 2,
}: {
  id: string;
  center: Coordinate;
  radius: number;
  fillColor: string;
  strokeColor: string;
  strokeWidth?: number;
}) {
  const sourceId = `earthity-circle-${safeId(id)}`;
  const data = useMemo(() => circlePolygon(center, radius), [center, radius]);
  return (
    <GeoJSONSource data={data} id={sourceId}>
      <Layer
        id={`${sourceId}-fill`}
        paint={{ 'fill-color': fillColor }}
        type="fill"
      />
      <Layer
        id={`${sourceId}-line`}
        paint={{
          'line-color': strokeColor,
          'line-width': strokeWidth,
        }}
        type="line"
      />
    </GeoJSONSource>
  );
}

function PlayerMarker({
  coordinate,
  image,
  paused,
}: {
  coordinate: Coordinate;
  image: ImageSourcePropType;
  paused?: boolean;
}) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (paused) return;
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 2600,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [paused, pulse]);

  return (
    <Marker anchor="center" id="earthity-player" lngLat={[coordinate.longitude, coordinate.latitude]}>
      <View style={styles.playerWrap}>
        <Animated.View
          style={[
            styles.playerPulse,
            {
              opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.56, 0] }),
              transform: [
                { scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1.8] }) },
              ],
            },
          ]}
        />
        <View style={styles.playerAvatarFrame}>
          <Image source={image} style={styles.playerAvatar} resizeMode="cover" />
        </View>
      </View>
    </Marker>
  );
}

function ImageMarker({
  id,
  coordinate,
  image,
  onPress,
  dimmed = false,
  glow = false,
  size = 48,
  hitboxOnly = false,
}: {
  id: string;
  coordinate: Coordinate;
  image: ImageSourcePropType;
  onPress: () => void;
  dimmed?: boolean;
  glow?: boolean;
  size?: number;
  hitboxOnly?: boolean;
}) {
  return (
    <Marker
      anchor="center"
      id={safeId(id)}
      lngLat={[coordinate.longitude, coordinate.latitude]}
      onPress={onPress}
    >
      <View style={[styles.imageMarkerWrap, { width: size + 18, height: size + 18 }]}>
        {glow && !hitboxOnly ? <View style={styles.storyGlow} /> : null}
        <Image
          source={image}
          style={{ width: size, height: size, opacity: hitboxOnly ? 0 : dimmed ? 0.42 : 1 }}
          resizeMode="contain"
        />
      </View>
    </Marker>
  );
}

function BubbleMarker({
  id,
  coordinate,
  onPress,
  children,
  backgroundColor = 'rgba(20, 40, 30, 0.9)',
  borderColor = '#9fd4a8',
  borderWidth = 2,
  size = 44,
}: {
  id: string;
  coordinate: Coordinate;
  onPress?: () => void;
  children: React.ReactNode;
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  size?: number;
}) {
  return (
    <Marker
      anchor="center"
      id={safeId(id)}
      lngLat={[coordinate.longitude, coordinate.latitude]}
      onPress={onPress}
    >
      <View
        style={[
          styles.bubble,
          { width: size, height: size, borderRadius: size / 2, backgroundColor, borderColor, borderWidth },
        ]}
      >
        {children}
      </View>
    </Marker>
  );
}

function TrashElementalMarker({ coordinate, onPress }: { coordinate: Coordinate; onPress: () => void }) {
  return (
    <Marker anchor="center" id="earthity-trash-elemental" lngLat={[coordinate.longitude, coordinate.latitude]} onPress={onPress}>
      <View style={styles.elementalWrap}>
        <View style={styles.elementalAura} />
        <View style={styles.elementalBody}>
          <View style={styles.elementalEyes}><View style={styles.elementalEye} /><View style={styles.elementalEye} /></View>
        </View>
        <View style={styles.elementalShadow} />
      </View>
    </Marker>
  );
}

export default function MapLibreHomeMapLayer(props: Props) {
  const {
    t,
    location,
    mapZoom,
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
    tutorialMapHandlers = null,
    storyQuestLayer = null,
    userAvatarSource,
    hideUserMarker = false,
    arCreatureSpawnIds = [],
    isObscured = false,
  } = props;

  if (!location) return null;

  const blockExtra = tutorialMapHandlers?.shouldBlockNonTutorialMapInteractions ?? false;
  const allowFeedOnly = tutorialMapHandlers?.allowFeedSpotsOnly ?? false;
  const blockNonFeed = blockExtra && !allowFeedOnly;
  const showGameplay = mapRenderPhase >= 1;
  const showRich = mapRenderPhase >= 2;
  const visibility = mapLayerVisibilityForZoom(mapZoom);
  const showCreatures = showRich && (visibility.creatures || selectedSpawn != null || blockExtra);
  const showResources = showGameplay && ((visibility.resources && !cleanupPlacementMode) || allowFeedOnly);
  const dimOthers = selectedSpawn != null;

  const resourceCoordinate = (index: number, angle: number, radius: number) => ({
    latitude: location.latitude + Math.cos(index * angle) * radius,
    longitude: location.longitude + Math.sin(index * angle) * radius,
  });

  return (
    <>
      {!hideUserMarker ? (
        <PlayerMarker coordinate={location} image={userAvatarSource} paused={isObscured} />
      ) : null}

      {showGameplay && cleanupPlacementMode ? (
        <MapCircle
          id="cleanup-place-radius"
          center={location}
          radius={CLEANUP_SPOT_PLACE_MAX_DISTANCE_M}
          strokeColor="rgba(90, 200, 120, 0.85)"
          fillColor="rgba(90, 173, 106, 0.12)"
        />
      ) : null}

      {showGameplay
        ? cleanupFootprints.map((footprint) => {
            const ttl = footprint.expiresAt - Date.now();
            if (ttl <= 0) return null;
            const fade = Math.min(1, Math.max(0.18, ttl / (48 * 60 * 60 * 1000)));
            const tierColor = footprint.rewardTier === 'epic' ? [90, 220, 140] : [90, 173, 106];
            return (
              <MapCircle
                key={footprint.id}
                id={`footprint-${footprint.id}`}
                center={{ latitude: footprint.latitude, longitude: footprint.longitude }}
                radius={footprintRadiusMeters(footprint.rewardTier)}
                strokeColor={`rgba(${tierColor.join(',')},${0.52 * fade})`}
                fillColor={`rgba(${tierColor.join(',')},${0.14 * fade})`}
              />
            );
          })
        : null}

      {showGameplay && cleanupDraftCoordinate ? (
        <BubbleMarker
          id="cleanup-draft"
          coordinate={cleanupDraftCoordinate}
          backgroundColor="rgba(232,160,80,0.45)"
          borderColor="#e8a050"
        >
          <Text style={styles.emoji}>{cleanupSpotMarkerEmoji(cleanupDraftKind)}</Text>
        </BubbleMarker>
      ) : null}

      {showGameplay
        ? cleanupSpots.map((spot) => {
            if (blockNonFeed) return null;
            const selected = selectedCleanupSpotId === spot.id;
            const markerStyle = getCleanupSpotMarkerStyle(spot, selected);
            return (
              <BubbleMarker
                key={spot.id}
                id={`cleanup-${spot.id}`}
                coordinate={{ latitude: spot.latitude, longitude: spot.longitude }}
                backgroundColor={markerStyle.backgroundColor}
                borderColor={markerStyle.borderColor}
                borderWidth={markerStyle.borderWidth}
                onPress={() => {
                  if (!cleanupPlacementMode) onCleanupSpotPress(spot);
                }}
              >
                <Text style={styles.emoji}>{cleanupSpotMarkerEmoji(spot.kind)}</Text>
                {spot.rewardTier === 'epic' ? (
                  <Text style={styles.epicBadge}>×{displayRewardMultiplier(spot.rewardMultiplier)}</Text>
                ) : null}
              </BubbleMarker>
            );
          })
        : null}

      {showRich
        ? storyQuestLayer?.storyMarkers.map((marker) => {
            const creature = CREATURES.find((item) => item.id === marker.spawn.creatureId);
            return (
              <ImageMarker
                key={marker.spawn.spawnId}
                id={`story-${marker.spawn.spawnId}`}
                coordinate={{ latitude: marker.spawn.latitude, longitude: marker.spawn.longitude }}
                image={(creature?.markerImage ?? marker.image) as ImageSourcePropType}
                glow={marker.variant === 'white_fox_glow'}
                onPress={marker.onPress}
              />
            );
          })
        : null}

      {showRich
        ? storyQuestLayer?.partPickups.map((part) => (
            <ImageMarker
              key={part.partId}
              id={`part-${part.partId}`}
              coordinate={{ latitude: part.latitude, longitude: part.longitude }}
              image={E_PARTS_ITEM.image}
              glow
              onPress={() => storyQuestLayer.onStoryPartPress(part.partId)}
              size={42}
            />
          ))
        : null}

      {showRich && storyQuestLayer?.firstAnomaly ? (
        <TrashElementalMarker
          coordinate={{ latitude: storyQuestLayer.firstAnomaly.latitude, longitude: storyQuestLayer.firstAnomaly.longitude }}
          onPress={storyQuestLayer.firstAnomaly.onPress}
        />
      ) : null}

      {showCreatures
        ? activeSpawns.map((spawn) => {
            const creature = CREATURES.find((item) => item.id === spawn.creatureId);
            if (!creature) return null;
            const radius = getCreatureInteractionRadiusMeters(creature);
            const distance = getDistance(location.latitude, location.longitude, spawn.latitude, spawn.longitude);
            const close = creatureCareDistanceBypass || distance <= radius;
            const selected = selectedSpawn?.spawnId === spawn.spawnId;
            return (
              <React.Fragment key={spawn.spawnId}>
                {selected ? (
                  <MapCircle
                    id={`creature-radius-${spawn.spawnId}`}
                    center={{ latitude: spawn.latitude, longitude: spawn.longitude }}
                    radius={radius}
                    strokeColor={close ? 'rgba(90,200,120,0.9)' : 'rgba(90,173,106,0.5)'}
                    fillColor={close ? 'rgba(90,200,120,0.25)' : 'rgba(90,173,106,0.1)'}
                  />
                ) : null}
                <ImageMarker
                  id={`creature-${spawn.spawnId}`}
                  coordinate={{ latitude: spawn.latitude, longitude: spawn.longitude }}
                  image={(creature.markerImage ?? creature.image) as ImageSourcePropType}
                  dimmed={dimOthers && !selected}
                  hitboxOnly={arCreatureSpawnIds.includes(spawn.spawnId)}
                  onPress={() => onCreatureSpawnPress(creature, spawn)}
                />
              </React.Fragment>
            );
          })
        : null}

      {showResources
        ? WATER_SPOTS.map((spot, index) => {
            if (blockNonFeed || !isResourceSpotActive(spot.id)) return null;
            const coordinate = resourceCoordinate(index, 2.1, 0.005);
            return (
              <BubbleMarker key={spot.id} id={spot.id} coordinate={coordinate} onPress={() => {
                if (isActionCoolingDown('water')) return;
                if (!resourceDistanceBypass && getDistance(location.latitude, location.longitude, coordinate.latitude, coordinate.longitude) > RESOURCE_INTERACTION_DISTANCE) return appToast(t.alertTooFarWater);
                if (resourcesWater >= MAX_WATER) return appToast(t.alertWaterFull);
                refillWaterInv(); despawnResourceSpot(spot.id); appToast(t.alertWaterRefilled);
              }} backgroundColor="rgba(76,160,219,0.34)" borderColor="#9ad9ff">
                <Text style={styles.resourceEmoji}>💧</Text>
              </BubbleMarker>
            );
          })
        : null}

      {showResources
        ? FEED_SPOTS.map((spot, index) => {
            if (tutorialMapHandlers?.showTutorialFeed || blockNonFeed || !isResourceSpotActive(spot.id)) return null;
            const coordinate = resourceCoordinate(index, 1.7, 0.004);
            return (
              <BubbleMarker key={spot.id} id={spot.id} coordinate={coordinate} onPress={() => {
                if (isActionCoolingDown('feed')) return;
                if (!resourceDistanceBypass && getDistance(location.latitude, location.longitude, coordinate.latitude, coordinate.longitude) > RESOURCE_INTERACTION_DISTANCE) return appToast(t.alertTooFarFeed);
                if (feedCount >= MAX_FEED) return appToast(t.alertFeedFull);
                addFeedInv(FEED_PICKUP_AMOUNT); incrementDaily('collect_feed', FEED_PICKUP_AMOUNT); despawnResourceSpot(spot.id); appToast(t.alertFeedCollected);
              }}>
                <Image source={require('../../assets/images/items/feed.png')} style={styles.resourceImage} resizeMode="contain" />
              </BubbleMarker>
            );
          })
        : null}

      {showResources
        ? TRASH_SPOTS.map((spot, index) => {
            if (blockNonFeed || !isResourceSpotActive(spot.id)) return null;
            const coordinate = resourceCoordinate(index, 1.3, 0.004);
            const current = spot.type === 'plastic' ? plastic : spot.type === 'glass' ? glass : paper;
            const image = spot.type === 'plastic'
              ? require('../../assets/images/items/plastictrash.png')
              : spot.type === 'glass'
                ? require('../../assets/images/items/glasstrash.png')
                : require('../../assets/images/items/papertrash.png');
            return (
              <BubbleMarker key={spot.id} id={spot.id} coordinate={coordinate} onPress={() => {
                if (isActionCoolingDown('trash')) return;
                if (!resourceDistanceBypass && getDistance(location.latitude, location.longitude, coordinate.latitude, coordinate.longitude) > RESOURCE_INTERACTION_DISTANCE) return appToast(t.alertTooFarTrash);
                if (current >= MAX_TRASH_PER_TYPE) return appToast(t.alertTrashFull);
                if (!consumeDigitalTraceEnergy()) return;
                addTrashInv(spot.type as 'plastic' | 'glass' | 'paper', TRASH_PICKUP_AMOUNT); incrementDaily('collect_trash', 1); despawnResourceSpot(spot.id);
              }} backgroundColor="rgba(84,210,184,0.24)" borderColor="rgba(115,239,216,0.82)">
                <Image source={image} style={styles.resourceImage} resizeMode="contain" />
              </BubbleMarker>
            );
          })
        : null}

      {showResources
        ? BIO_SPOTS.map((spot, index) => {
            if (blockNonFeed || !isResourceSpotActive(spot.id)) return null;
            const coordinate = resourceCoordinate(index, 2.6, 0.006);
            return (
              <BubbleMarker key={spot.id} id={spot.id} coordinate={coordinate} onPress={() => {
                if (isActionCoolingDown('bio')) return;
                if (!resourceDistanceBypass && getDistance(location.latitude, location.longitude, coordinate.latitude, coordinate.longitude) > RESOURCE_INTERACTION_DISTANCE) return appToast(t.alertTooFarBio);
                if (bio >= MAX_BIO) return appToast(t.alertBioFull);
                if (!consumeDigitalTraceEnergy()) return;
                addTrashInv('bio', BIO_PICKUP_AMOUNT); incrementDaily('collect_trash', 1); despawnResourceSpot(spot.id);
              }} backgroundColor="rgba(84,210,184,0.24)" borderColor="rgba(115,239,216,0.82)">
                <Image source={require('../../assets/images/items/bio.png')} style={styles.resourceImage} resizeMode="contain" />
              </BubbleMarker>
            );
          })
        : null}

      {showGameplay && tutorialMapHandlers?.showTutorialTrash && tutorialMapHandlers.tutorialTrashCoordinate ? (
        <>
          <MapCircle id="tutorial-trash-radius" center={tutorialMapHandlers.tutorialTrashCoordinate} radius={28} strokeColor="rgba(159,212,168,0.95)" fillColor="rgba(159,212,168,0.28)" />
          <BubbleMarker id="tutorial-trash" coordinate={tutorialMapHandlers.tutorialTrashCoordinate} onPress={tutorialMapHandlers.onTutorialTrashPress} size={52}>
            <Text style={styles.emoji}>🗑️</Text>
          </BubbleMarker>
        </>
      ) : null}

      {showGameplay && tutorialMapHandlers?.showTutorialFeed && tutorialMapHandlers.tutorialFeedCoordinate ? (
        <>
          <MapCircle id="tutorial-feed-radius" center={tutorialMapHandlers.tutorialFeedCoordinate} radius={24} strokeColor="rgba(159,212,168,0.95)" fillColor="rgba(159,212,168,0.28)" />
          <BubbleMarker id="tutorial-feed" coordinate={tutorialMapHandlers.tutorialFeedCoordinate} onPress={() => {
            const coordinate = tutorialMapHandlers.tutorialFeedCoordinate!;
            if (!resourceDistanceBypass && getDistance(location.latitude, location.longitude, coordinate.latitude, coordinate.longitude) > RESOURCE_INTERACTION_DISTANCE) return appToast(t.alertTooFarFeed);
            if (feedCount >= MAX_FEED) return appToast(t.alertFeedFull);
            tutorialMapHandlers.onTutorialFeedPress?.();
          }} size={52}>
            <Image source={require('../../assets/images/items/feed.png')} style={styles.tutorialImage} resizeMode="contain" />
          </BubbleMarker>
        </>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  playerWrap: { width: 92, height: 92, alignItems: 'center', justifyContent: 'center' },
  playerPulse: { position: 'absolute', width: 70, height: 70, borderRadius: 35, borderWidth: 3, borderColor: 'rgba(150,235,105,0.92)', backgroundColor: 'rgba(113,210,92,0.16)' },
  playerAvatarFrame: { width: 50, height: 50, borderRadius: 25, overflow: 'hidden', borderWidth: 3, borderColor: '#eaffd8', backgroundColor: '#3f7a54' },
  playerAvatar: { width: '100%', height: '100%' },
  imageMarkerWrap: { alignItems: 'center', justifyContent: 'center' },
  storyGlow: { position: 'absolute', width: 62, height: 62, borderRadius: 31, borderWidth: 2, borderColor: 'rgba(220,244,255,0.9)', backgroundColor: 'rgba(180,220,255,0.25)' },
  bubble: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  emoji: { fontSize: 26, lineHeight: Platform.OS === 'android' ? 28 : 26, textAlign: 'center', ...(Platform.OS === 'android' ? { includeFontPadding: false } : null) },
  epicBadge: { position: 'absolute', right: 1, bottom: 0, color: '#ffe4a1', fontSize: 9, fontWeight: '900' },
  resourceEmoji: { fontSize: 27 },
  resourceImage: { width: 29, height: 29, opacity: 0.9 },
  tutorialImage: { width: 35, height: 35 },
  elementalWrap: { width: 68, height: 76, alignItems: 'center', justifyContent: 'center' },
  elementalAura: { position: 'absolute', width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(182,255,103,0.28)', borderWidth: 2, borderColor: '#d8ff99' },
  elementalBody: { width: 45, height: 48, borderRadius: 18, backgroundColor: '#263125', borderWidth: 2, borderColor: '#98d96f', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-4deg' }] },
  elementalEyes: { flexDirection: 'row', gap: 8 },
  elementalEye: { width: 7, height: 9, borderRadius: 4, backgroundColor: '#dfffaa' },
  elementalShadow: { width: 40, height: 7, marginTop: 3, borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.38)' },
});
